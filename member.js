import "./logos.js";
import { initChat } from "./chat.js";
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY, STORAGE_BUCKET } from "./config.js";

const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const $ = id => document.getElementById(id);
const msg = (id, t, err = false) => { const el = $(id); if (!el) return; el.textContent = t; el.className = "msg " + (err ? "error" : ""); };
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let me = null, kind = null, row = null, donor = null, donorFilled = false, contact = null, chatOn = false;
const ageOf = d => { if (!d) return null; const b = new Date(d), n = new Date(); let a = n.getFullYear() - b.getFullYear(); const m = n.getMonth() - b.getMonth(); if (m < 0 || (m === 0 && n.getDate() < b.getDate())) a--; return a; };
function syncDonorUI() {
  const age = ageOf($("pDob").value), minor = age !== null && age < 18, sel = $("pDonate");
  if (minor) sel.value = "no";
  sel.disabled = minor;
  $("donorHint").textContent = minor ? "Blood donation is open to members aged 18 or older. Your blood group is still saved privately." : "";
  $("donorExtra").style.display = sel.value === "yes" ? "" : "none";
}
function fillDonor() {
  if (donorFilled || !donor) return; donorFilled = true;
  $("pDob").value = donor.date_of_birth || ""; $("pBlood").value = donor.blood_group || "";
  $("pDonate").value = donor.will_donate ? "yes" : "no"; $("pPhone").value = donor.phone || "";
  $("pLocation").value = donor.location || ""; $("pConsent").checked = !!donor.consent_public;
}
function donorBody() {
  const dob = $("pDob").value, bg = $("pBlood").value, yes = $("pDonate").value === "yes";
  if (!dob) throw new Error("Please enter your date of birth.");
  const age = ageOf(dob); if (age < 3 || age > 100) throw new Error("Please enter a valid date of birth.");
  if (!bg) throw new Error("Please select your blood group (choose \"Don't know\" if unsure).");
  const phone = $("pPhone").value.replace(/[\s-]/g, ""), loc = $("pLocation").value.trim();
  if (yes) {
    if (bg === "Unknown") throw new Error("Please select your actual blood group to be listed as a donor.");
    if (!/^(\+?88)?01[3-9]\d{8}$/.test(phone)) throw new Error("Enter a valid Bangladeshi mobile number (01XXXXXXXXX).");
    if (!loc) throw new Error("Please enter your location.");
    if (!$("pConsent").checked) throw new Error("Please tick the consent box to be listed in the Blood Bank.");
  }
  return { user_id: me.id, date_of_birth: dob, blood_group: bg, will_donate: yes, phone: yes ? phone : null, location: yes ? loc : null, consent_public: yes && $("pConsent").checked, updated_at: new Date().toISOString() };
}
const table = k => k === "player" ? "players" : "coaches";

function render() {
  $("authPanel").hidden = true; $("profilePanel").hidden = false;
  const t = kind || $("pType").value; $("pType").value = t; $("pType").disabled = !!row;
  $("expWrap").style.display = t === "coach" ? "" : "none";
  $("teamWrap").style.display = t === "player" ? "" : "none"; $("pTeam").disabled = !!row;
  $("donorWrap").style.display = t === "player" ? "" : "none"; fillDonor(); syncDonorUI();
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
  const [p, c, d, ct] = await Promise.all([
    db.from("players").select("*").eq("user_id", user.id).maybeSingle(),
    db.from("coaches").select("*").eq("user_id", user.id).maybeSingle(),
    db.from("donor_profiles").select("*").eq("user_id", user.id).maybeSingle(),
    db.from("member_contacts").select("*").eq("user_id", user.id).maybeSingle()
  ]);
  contact = ct.data || null;
  donor = d.data || null;
  if (p.data) { kind = "player"; row = p.data; } else if (c.data) { kind = "coach"; row = c.data; }
  render(); await loadScoreboard();
  if (contact && !$("pContact").value) $("pContact").value = contact.phone || "";
  if (row && (kind === "player" ? row.is_active : row.is_approved)) {
    $("meetPanel").hidden = false; $("chatPanel").hidden = false;
    if (!chatOn) { chatOn = true; initChat(db, me, row.name); }
    const mr = await db.from("meeting_room").select("room").eq("id", 1).maybeSingle();
    if (mr.data?.room) $("meetLink").href = "https://meet.jit.si/" + encodeURIComponent(mr.data.room); else { $("meetLink").hidden = true; $("meetNote").textContent = "Meeting room is not set up yet."; }
  }
}

$("pType").addEventListener("change", render);
$("pDob").addEventListener("change", syncDonorUI);
$("pDonate").addEventListener("change", syncDonorUI);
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
    const donorData = t === "player" ? donorBody() : null;
    const cph = $("pContact").value.replace(/[\s-]/g, "");
    if (!/^(\+?88)?01[3-9]\d{8}$/.test(cph)) throw new Error("Enter a valid mobile number (01XXXXXXXXX).");
    const base = { name: $("pName").value.trim(), bio: $("pBio").value.trim(), photo_url: row?.photo_url || null };
    const body = t === "player" ? { ...base, position: $("pRole").value.trim(), ...(row ? {} : { team: $("pTeam").value }) } : { ...base, role: $("pRole").value.trim(), experience: $("pExp").value.trim() };
    const q = row ? db.from(table(t)).update(body).eq("id", row.id) : db.from(table(t)).insert(body);
    const { data, error } = await q.select().single(); if (error) throw error;
    kind = t; row = data;
    { const cr = await db.from("member_contacts").upsert({ user_id: me.id, email: me.email, phone: cph, updated_at: new Date().toISOString() }, { onConflict: "user_id" }); if (cr.error) throw cr.error; }
    if (donorData) {
      const dr = await db.from("donor_profiles").upsert({ ...donorData, full_name: row.name }, { onConflict: "user_id" }).select().single();
      if (dr.error) throw dr.error;
      donor = dr.data;
    }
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
