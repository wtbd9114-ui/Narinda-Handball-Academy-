import "./logos.js";
import "./admin-extra.js";
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY, STORAGE_BUCKET } from "./config.js";
const configured = !SUPABASE_URL.includes("YOUR_PROJECT") && !SUPABASE_ANON_KEY.includes("YOUR_");
const db = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
const $ = id => document.getElementById(id);
const msg = (id, text, isError = false) => { $(id).textContent = text; $(id).className = "msg " + (isError ? "error" : ""); };
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let data = { players: [], coaches: [], matches: [] };
function showDashboard(user) { $("loginPanel").hidden = true; $("dashboard").hidden = false; $("adminEmail").textContent = user.email || ""; refresh(); }
async function refresh() { await Promise.all([loadSettings(), loadContent(), loadPlayers(), loadCoaches(), loadMatches()]); }
async function checkSession() {
  if (!db) { msg("loginMessage", "Set Supabase URL and anon key in config.js.", true); return; }
  const { data: { session } } = await db.auth.getSession();
  if (session) showDashboard(session.user);
}
$("loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  if (!db) { msg("loginMessage", "Supabase config not set.", true); return; }
  msg("loginMessage", "Logging in…");
  const { data, error } = await db.auth.signInWithPassword({ email: $("email").value, password: $("password").value });
  if (error) { msg("loginMessage", error.message, true); return; }
  showDashboard(data.user);
});
$("logoutBtn").addEventListener("click", async () => { await db.auth.signOut(); $("dashboard").hidden = true; $("loginPanel").hidden = false; });
document.querySelectorAll(".tab").forEach(b => b.addEventListener("click", () => {
  document.querySelectorAll(".tab").forEach(x => x.classList.toggle("active", x === b));
  document.querySelectorAll(".tab-panel").forEach(x => x.hidden = x.id !== "tab-" + b.dataset.tab);
}));
async function upload(file, folder) {
  if (!file) return null;
  if (!file.type.startsWith("image/")) throw new Error("Only image files are allowed.");
  if (file.size > 5 * 1024 * 1024) throw new Error("Keep image size under 5 MB.");
  const ext = (file.name.split(".").pop() || "jpg").replace(/[^a-zA-Z0-9]/g, "");
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await db.storage.from(STORAGE_BUCKET).upload(path, file, { upsert: false, contentType: file.type });
  if (error) throw error;
  return db.storage.from(STORAGE_BUCKET).getPublicUrl(path).data.publicUrl;
}
async function loadSettings() {
  const { data: d, error } = await db.from("club_settings").select("*").eq("id", 1).maybeSingle();
  if (error) { msg("settingsMessage", error.message, true); return; }
  $("settingName").value = d?.club_name || ""; $("settingTagline").value = d?.tagline || ""; $("settingAnnouncement").value = d?.announcement || "";
}
$("settingsForm").addEventListener("submit", async e => {
  e.preventDefault();
  try {
    const old = await db.from("club_settings").select("logo_url").eq("id", 1).maybeSingle();
    const logo = await upload($("settingLogo").files[0], "logos");
    const payload = { id: 1, club_name: $("settingName").value.trim(), tagline: $("settingTagline").value.trim(), announcement: $("settingAnnouncement").value.trim(), logo_url: logo || old.data?.logo_url || null };
    const { error } = await db.from("club_settings").upsert(payload);
    if (error) throw error;
    msg("settingsMessage", "Saved.");
  } catch (e) { msg("settingsMessage", e.message, true); }
});
async function loadPlayers() { const { data: d, error } = await db.from("players").select("*").order("created_at", { ascending: false }); if (error) { msg("playersMessage", error.message, true); return; } data.players = d || []; renderList("playersAdminList", data.players, "player"); }
async function loadCoaches() { const { data: d, error } = await db.from("coaches").select("*").order("created_at", { ascending: false }); if (error) { msg("coachesMessage", error.message, true); return; } data.coaches = d || []; renderList("coachesAdminList", data.coaches, "coach"); }
async function loadMatches() { const { data: d, error } = await db.from("matches").select("*").order("match_date", { ascending: false }); if (error) { msg("matchesMessage", error.message, true); return; } data.matches = d || []; renderList("matchesAdminList", data.matches, "match"); }
function renderList(id, rows, type) {
  $(id).innerHTML = rows.length ? rows.map(r => {
    const pend = r.user_id && (type === "player" ? !r.is_active : r.is_approved === false);
    return `<div class="admin-row"><div><strong>${esc(r.name || r.opponent || r.tournament_name)}${pend ? " · Pending" : ""}</strong><small>${esc(type === "player" ? `#${r.jersey_number ?? "—"} · ${r.position || ""}${r.team ? " · " + r.team : ""}${r.rating != null ? " · ★" + r.rating : ""}` : type === "coach" ? (r.role || "") : `${r.status} · ${r.match_date ? new Date(r.match_date).toLocaleString() : ""}`)}</small></div><div class="row-actions">${pend ? `<button class="btn-primary approve-btn" data-type="${type}" data-id="${r.id}">Approve</button>` : ""}<button class="btn-secondary edit-btn" data-type="${type}" data-id="${r.id}">Edit</button><button class="btn-danger delete-btn" data-type="${type}" data-id="${r.id}">Delete</button></div></div>`;
  }).join("") : '<p class="muted">No records yet.</p>';
}
document.addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.classList.contains("approve-btn")) {
    const pl = b.dataset.type === "player";
    const { error } = await db.from(pl ? "players" : "coaches").update(pl ? { is_active: true } : { is_approved: true }).eq("id", b.dataset.id);
    if (error) alert(error.message); else await (pl ? loadPlayers : loadCoaches)(); return;
  }
  if (b.classList.contains("edit-btn")) {
    const r = data[b.dataset.type === "player" ? "players" : b.dataset.type === "coach" ? "coaches" : "matches"].find(x => String(x.id) === b.dataset.id);
    if (r) fillForm(b.dataset.type, r);
  }
  if (b.classList.contains("delete-btn")) {
    if (!confirm("Delete this record?")) return;
    const table = { player: "players", coach: "coaches", match: "matches" }[b.dataset.type];
    const { error } = await db.from(table).delete().eq("id", b.dataset.id);
    if (error) alert(error.message); else await ({ player: loadPlayers, coach: loadCoaches, match: loadMatches })[b.dataset.type]();
  }
});
function fillForm(type, r) {
  const map = type === "player" ? { playerId: "id", playerName: "name", playerJersey: "jersey_number", playerPosition: "position", playerBio: "bio", playerActive: "is_active", playerTeam: "team", playerRating: "rating" }
    : type === "coach" ? { coachId: "id", coachName: "name", coachRole: "role", coachExperience: "experience", coachBio: "bio" }
    : { matchId: "id", matchTournament: "tournament_name", matchOpponent: "opponent", matchVenue: "venue", matchStatus: "status", scoreHome: "score_home", scoreAway: "score_away" };
  Object.entries(map).forEach(([id, key]) => { if ($(id).type === "checkbox") $(id).checked = !!r[key]; else $(id).value = r[key] ?? ""; });
  if (type === "match" && r.match_date) $("matchDate").value = new Date(new Date(r.match_date).getTime() - new Date(r.match_date).getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  document.querySelector(`.tab[data-tab="${type === "player" ? "players" : type === "coach" ? "coaches" : "matches"}"]`).click();
}
function resetForm(id) { $(id).reset(); const hidden = { playerForm: "playerId", coachForm: "coachId", matchForm: "matchId" }[id]; $(hidden).value = ""; if (id === "playerForm") $("playerActive").checked = true; }
$("playerCancel").onclick = () => resetForm("playerForm"); $("coachCancel").onclick = () => resetForm("coachForm"); $("matchCancel").onclick = () => resetForm("matchForm");
$("playerForm").addEventListener("submit", async e => {
  e.preventDefault();
  try {
    const id = $("playerId").value; const old = data.players.find(x => String(x.id) === id);
    const photo = await upload($("playerPhoto").files[0], "players");
    const p = { name: $("playerName").value.trim(), jersey_number: $("playerJersey").value ? Number($("playerJersey").value) : null, position: $("playerPosition").value.trim(), bio: $("playerBio").value.trim(), is_active: $("playerActive").checked, team: $("playerTeam").value || null, rating: $("playerRating").value === "" ? null : Number($("playerRating").value), photo_url: photo || old?.photo_url || null };
    const q = id ? db.from("players").update(p).eq("id", id) : db.from("players").insert(p);
    const { error } = await q; if (error) throw error;
    resetForm("playerForm"); msg("playersMessage", "Player saved."); await loadPlayers();
  } catch (e) { msg("playersMessage", e.message, true); }
});
$("coachForm").addEventListener("submit", async e => {
  e.preventDefault();
  try {
    const id = $("coachId").value; const old = data.coaches.find(x => String(x.id) === id);
    const photo = await upload($("coachPhoto").files[0], "coaches");
    const p = { name: $("coachName").value.trim(), role: $("coachRole").value.trim(), experience: $("coachExperience").value.trim(), bio: $("coachBio").value.trim(), photo_url: photo || old?.photo_url || null };
    const q = id ? db.from("coaches").update(p).eq("id", id) : db.from("coaches").insert(p);
    const { error } = await q; if (error) throw error;
    resetForm("coachForm"); msg("coachesMessage", "Coach saved."); await loadCoaches();
  } catch (e) { msg("coachesMessage", e.message, true); }
});
$("matchForm").addEventListener("submit", async e => {
  e.preventDefault();
  try {
    const id = $("matchId").value;
    const p = { tournament_name: $("matchTournament").value.trim(), opponent: $("matchOpponent").value.trim(), match_date: new Date($("matchDate").value).toISOString(), venue: $("matchVenue").value.trim(), status: $("matchStatus").value, score_home: $("scoreHome").value === "" ? null : Number($("scoreHome").value), score_away: $("scoreAway").value === "" ? null : Number($("scoreAway").value) };
    const q = id ? db.from("matches").update(p).eq("id", id) : db.from("matches").insert(p);
    const { error } = await q; if (error) throw error;
    resetForm("matchForm"); msg("matchesMessage", "Match saved."); await loadMatches();
  } catch (e) { msg("matchesMessage", e.message, true); }
});
const CF = [
  ["hero_line1", "Hero Line 1", "Push your limits."],
  ["hero_line2", "Hero Line 2", "Own the court."],
  ["matches_heading", "Matches Heading", "Matches & Tournaments"],
  ["players_heading", "Players Heading", "Meet the Players"],
  ["coaches_heading", "Coaches Heading", "Mentors & Coaches"],
  ["affiliation_heading", "School Connection Heading", "Rooted in tradition, built for tomorrow."],
  ["affiliation_text", "School Connection Text", "Associated with Narinda Govt. High School, Dhaka."],
  ["join_line1", "Join Banner Line 1", "Rise to the challenge."],
  ["join_line2", "Join Banner Line 2", "Play with heart."],
  ["footer_text", "Footer Text", "Associated with Narinda Govt. High School, Dhaka"],
  ["facebook_url", "Facebook Page URL", "https://www.facebook.com/share/1A3KHvmnSV/"],
  ["instagram_url", "Instagram URL", "https://www.instagram.com/handballnarinda?bqrl=MWx4Z21mZjA0MW4yYg=="]
];
$("contentForm").insertAdjacentHTML("afterbegin", CF.map(([k, l]) => `<label class="wide">${l}<input data-k="${k}"></label>`).join(""));
const cField = k => document.querySelector(`#contentForm [data-k="${k}"]`);
async function loadContent() {
  const { data: d, error } = await db.from("club_settings").select("content").eq("id", 1).maybeSingle();
  if (error) { msg("contentMessage", error.message, true); return; }
  const c = d?.content || {};
  CF.forEach(([k, , def]) => { cField(k).value = c[k] ?? def; });
  $("contentColor").value = c.color_red || "#e11d48";
  $("contentCompare").checked = c.show_compare === true;
  $("contentMatches").checked = c.show_matches === true;
}
$("contentForm").addEventListener("submit", async e => {
  e.preventDefault();
  try {
    const cur = await db.from("club_settings").select("content").eq("id", 1).maybeSingle();
    const c = { ...(cur.data?.content || {}) };
    CF.forEach(([k]) => { c[k] = cField(k).value.trim(); });
    c.color_red = $("contentColor").value;
    c.show_compare = $("contentCompare").checked;
    c.show_matches = $("contentMatches").checked;
    const img = await upload($("contentHero").files[0], "site"); if (img) c.hero_image_url = img;
    const { error } = await db.from("club_settings").update({ content: c }).eq("id", 1); if (error) throw error;
    $("contentHero").value = ""; msg("contentMessage", "Saved.");
  } catch (e) { msg("contentMessage", e.message, true); }
});
checkSession();
