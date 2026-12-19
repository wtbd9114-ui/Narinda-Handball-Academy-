import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY, STORAGE_BUCKET } from "./config.js";

const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const $ = id => document.getElementById(id);
const msg = (id, t, err = false) => { const el = $(id); if (!el) return; el.textContent = t; el.className = "msg " + (err ? "error" : ""); };
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let me = null, kind = null, row = null;
const table = k => k === "player" ? "players" : "coaches";

function render() {
  $("authPanel").hidden = true; $("profilePanel").hidden = false;
  const t = kind || $("pType").value; $("pType").value = t; $("pType").disabled = !!row;
  $("expWrap").style.display = t === "coach" ? "" : "none";
  $("teamWrap").style.display = t === "player" ? "" : "none"; $("pTeam").disabled = !!row;
  if (!row) { $("status").textContent = "Create your profile. It will appear on the website after admin approval."; return; }
  const live = kind === "player" ? row.is_active : row.is_approved;
  $("status").textContent = live ? "Approved — your profile is live on the website." : "Pending — waiting for admin approval.";
  $("pTeam").value = row.team || ""; $("pName").value = row.name || ""; $("pBio").value = row.bio || "";
  $("pRole").value = (kind === "player" ? row.position : row.role) || ""; $("pExp").value = row.experience || "";
}

async function loadScoreboard() {
  const body = $("scoreboardBody"); if (!body) return;
  const { data, error } = await db.from("penalty_scores")
    .select("display_name, role, goals, shots, updated_at")
    .order("goals", { ascending: false }).order("shots", { ascending: true });
  if (error) { body.innerHTML = `<tr><td colspan="5" class="muted">Run penalty-scores-setup.sql in Supabase first (${esc(error.message)})</td></tr>`; return; }
  if (!data || !data.length) { body.innerHTML = '<tr><td colspan="5" class="muted">No penalty scores recorded yet. Play on the Home page while logged in!</td></tr>'; return; }
  body.innerHTML = data.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.display_name)}</td><td style="text-transform:capitalize;">${esc(r.role)}</td><td><b>${r.goals}</b></td><td>${r.shots}</td></tr>`).join("");
}

async function route(user) {
  me = user;
  const a = await db.from("admin_users").select("user_id").maybeSingle();
  if (a.data) { location.href = "admin.html"; return; }
  const [p, c] = await Promise.all([
    db.from("players").select("*").eq("user_id", user.id).maybeSingle(),
    db.from("coaches").select("*").eq("user_id", user.id).maybeSingle()
  ]);
  if (p.data) { kind = "player"; row = p.data; } else if (c.data) { kind = "coach"; row = c.data; }
  render(); await loadScoreboard();
}

$("pType").addEventListener("change", render);
$("authForm").addEventListener("submit", async e => {
  e.preventDefault(); msg("authMessage", "Logging in…");
  const { data, error } = await db.auth.signInWithPassword({ email: $("email").value, password: $("password").value });
  if (error) { msg("authMessage", error.message, true); return; }
  await route(data.user);
});
$("signupBtn").addEventListener("click", async () => {
  const email = $("email").value.trim(), password = $("password").value;
  if (!email || password.length < 6) { msg("authMessage", "Enter a valid email and at least a 6-character password.", true); return; }
  msg("authMessage", "Creating account…");
  const { data, error } = await db.auth.signUp({ email, password });
  if (error) { msg("authMessage", error.message, true); return; }
  if (data.session) await route(data.user); else msg("authMessage", "Confirmation link sent to your email. Please confirm and log in.");
});
$("logoutBtn").addEventListener("click", async () => { await db.auth.signOut(); location.reload(); });
async function upload(file) {
  if (!file) return null;
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Only JPG, PNG, or WebP images are allowed.");
  if (file.size > 5 * 1024 * 1024) throw new Error("Keep image size under 5 MB.");
  const ext = (file.name.split(".").pop() || "jpg").replace(/[^a-zA-Z0-9]/g, "");
  const path = `members/${me.id}/${crypto.randomUUID()}.${ext}`;
  const { error } = await db.storage.from(STORAGE_BUCKET).upload(path, file, { contentType: file.type });
  if (error) throw error;
  return db.storage.from(STORAGE_BUCKET).getPublicUrl(path).data.publicUrl;
}
$("profileForm").addEventListener("submit", async e => {
  e.preventDefault();
  try {
    const t = $("pType").value, file = $("pPhoto").files[0];
    if (t === "player" && !row && !$("pTeam").value) throw new Error("Please select your Gender / Team.");
    const base = { name: $("pName").value.trim(), bio: $("pBio").value.trim(), photo_url: row?.photo_url || null };
    const body = t === "player" ? { ...base, position: $("pRole").value.trim(), ...(row ? {} : { team: $("pTeam").value }) } : { ...base, role: $("pRole").value.trim(), experience: $("pExp").value.trim() };
    const q = row ? db.from(table(t)).update(body).eq("id", row.id) : db.from(table(t)).insert(body);
    const { data, error } = await q.select().single(); if (error) throw error;
    kind = t; row = data;
    if (file) {
      try {
        const url = await upload(file);
        const r = await db.from(table(t)).update({ photo_url: url }).eq("id", row.id).select().single(); if (r.error) throw r.error;
        row = r.data;
      } catch (err) { render(); msg("profileMessage", "Profile saved, but photo upload failed: " + err.message, true); return; }
    }
    $("pPhoto").value = ""; render(); msg("profileMessage", "Profile saved.");
  } catch (err) { msg("profileMessage", err.message, true); }
});
db.auth.getSession().then(({ data: { session } }) => { if (session) route(session.user); });
