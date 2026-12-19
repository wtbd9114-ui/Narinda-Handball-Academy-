import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY, STORAGE_BUCKET } from "./config.js";
import { SECTIONS, isOn } from "./sections.js";
const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const $ = id => document.getElementById(id), P = k => $("tab-" + k);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const row = (t, s, b = "") => `<div class="admin-row"><div><strong>${t}</strong><small>${s}</small></div><div class="row-actions">${b}</div></div>`;
const delBtn = (tb, id) => `<button class="btn-danger" data-del="${tb}" data-id="${id}">Delete</button>`;
const H = (t, p = "") => `<h2 style="font-size:1.15rem;">${t}</h2>${p ? `<p class="muted">${p}</p>` : ""}`;
const age = d => Math.floor((Date.now() - new Date(d)) / 31557600000);
let cur = "";
const L = {
  async sections() {
    const { data } = await db.from("club_settings").select("content").eq("id", 1).maybeSingle(); const c = data?.content || {};
    P("sections").innerHTML = H("Show / hide website sections", "Turn a section ON when you have something to show (match, tournament, photos…). Changes save instantly.") + SECTIONS.map(([k, l, d]) => `<label class="check-row" style="margin:8px 0;"><input type="checkbox" data-sec="${k}" ${isOn(c, k, d) ? "checked" : ""}> ${l}</label>`).join("") + '<p id="secMsg" class="msg"></p>';
  },
  async members() {
    const [p, c, m] = await Promise.all([db.from("players").select("user_id,name"), db.from("coaches").select("user_id,name,role"), db.from("member_contacts").select("*")]);
    const mc = Object.fromEntries((m.data || []).map(x => [x.user_id, x]));
    const l = [...(p.data || []).map(x => ({ ...x, r: "Player" })), ...(c.data || []).map(x => ({ ...x, r: x.role || "Coach" }))].filter(x => x.user_id);
    P("members").innerHTML = H("Members & Contacts", "Email and phone saved by members when they save their profile. Keep this private.") + (l.map(x => row(`${esc(x.name)} · ${esc(x.r)}`, `✉ ${esc(mc[x.user_id]?.email || "—")} · 📞 ${esc(mc[x.user_id]?.phone || "—")}`)).join("") || '<p class="muted">No members yet.</p>');
  },
  async requests() {
    const { data, error } = await db.from("join_requests").select("*").order("id", { ascending: false });
    P("requests").innerHTML = H("Join Requests") + (error ? `<p class="msg error">${esc(error.message)}</p>` : (data || []).map(r => row(`${esc(r.name)} · ${esc(r.age)} · ${esc(r.gender)}`, `📞 ${esc(r.guardian_phone)} — ${esc(r.message)}`, delBtn("join_requests", r.id))).join("") || '<p class="muted">No requests yet.</p>');
  },
  async donors() {
    const { data, error } = await db.from("donor_profiles").select("*").order("full_name");
    P("donors").innerHTML = H("Blood Donors", "Block hides a donor from the public Blood Bank.") + (error ? `<p class="msg error">${esc(error.message)}</p>` : (data || []).map(r => row(`${esc(r.full_name)} · ${esc(r.blood_group)}${r.is_blocked ? " · Blocked" : ""}`, `Age ${age(r.date_of_birth)} · ${r.will_donate ? "Donor" : "Not donor"} · 📞 ${esc(r.phone || "—")} · 📍 ${esc(r.location || "—")}`, `<button class="btn-secondary" data-block="${r.user_id}" data-to="${!r.is_blocked}">${r.is_blocked ? "Unblock" : "Block"}</button>`)).join("") || '<p class="muted">No donors yet.</p>');
  },
  async training() {
    const { data } = await db.from("training_sessions").select("*").order("id");
    P("training").innerHTML = H("Training Schedule") + `<form id="trForm" class="form-grid"><label>Team<select id="trTeam"><option value="all">All</option><option value="boys">Boys</option><option value="girls">Girls</option></select></label><label>Day<input id="trDay" required placeholder="Saturday"></label><label>Time<input id="trTime" required placeholder="4:00 PM – 6:00 PM"></label><label>Venue<input id="trVenue"></label><label class="wide">Note<input id="trNote"></label><div><button class="btn-primary" type="submit">Add Session</button></div></form><p id="trMsg" class="msg"></p>` + (data || []).map(r => row(`${esc(r.team)} · ${esc(r.day)} ${esc(r.time)}`, esc(r.venue), delBtn("training_sessions", r.id))).join("");
  },
  async chat() {
    const { data, error } = await db.from("chat_messages").select("*").order("id", { ascending: false }).limit(100);
    P("chat").innerHTML = H("Team Chat Moderation", "Latest 100 messages from players and coaches. Delete anything rude or unsafe.") + (error ? `<p class="msg error">${esc(error.message)}</p>` : (data || []).map(r => row(`${esc(r.sender_name)} · ${new Date(r.created_at).toLocaleString()}`, esc(r.body), delBtn("chat_messages", r.id))).join("") || '<p class="muted">No messages yet.</p>');
  },
  async gallery() {
    const { data } = await db.from("gallery_items").select("*").order("id", { ascending: false });
    P("gallery").innerHTML = H("Photo / Video Gallery", "Photos: JPG/PNG/WebP. Videos: MP4, keep small.") + `<form id="gForm" class="form-grid"><label>File<input id="gFile" type="file" accept="image/jpeg,image/png,image/webp,video/mp4" required></label><label>Caption<input id="gCap"></label><div><button class="btn-primary" type="submit">Upload</button></div></form><p id="gMsg" class="msg"></p>` + (data || []).map(r => row(esc(r.caption || r.kind), esc(r.url), delBtn("gallery_items", r.id))).join("");
  }
};
document.querySelectorAll(".tab").forEach(b => b.addEventListener("click", () => { cur = b.dataset.tab; L[cur]?.(); }));
document.addEventListener("click", async e => {
  const d = e.target.closest("[data-del]"), k = e.target.closest("[data-block]");
  if (d && confirm("Delete this?")) { await db.from(d.dataset.del).delete().eq("id", d.dataset.id); L[cur]?.(); }
  if (k) { await db.from("donor_profiles").update({ is_blocked: k.dataset.to === "true" }).eq("user_id", k.dataset.block); L.donors(); }
});
document.addEventListener("change", async e => {
  const s = e.target.dataset?.sec; if (!s) return;
  const cu = await db.from("club_settings").select("content").eq("id", 1).maybeSingle();
  const c = { ...(cu.data?.content || {}), ["show_" + s]: e.target.checked };
  const { error } = await db.from("club_settings").update({ content: c }).eq("id", 1);
  $("secMsg").textContent = error ? error.message : "Saved."; $("secMsg").className = "msg " + (error ? "error" : "");
});
document.addEventListener("submit", async e => {
  if (e.target.id === "trForm") {
    e.preventDefault();
    const { error } = await db.from("training_sessions").insert({ team: $("trTeam").value, day: $("trDay").value.trim(), time: $("trTime").value.trim(), venue: $("trVenue").value.trim(), note: $("trNote").value.trim() });
    if (error) { $("trMsg").textContent = error.message; return; } L.training();
  }
  if (e.target.id === "gForm") {
    e.preventDefault();
    try {
      const f = $("gFile").files[0]; if (!f) return;
      if (f.size > 25 * 1024 * 1024) throw new Error("File must be under 25 MB.");
      const path = `gallery/${crypto.randomUUID()}.${(f.name.split(".").pop() || "jpg").replace(/[^a-z0-9]/gi, "")}`;
      const up = await db.storage.from(STORAGE_BUCKET).upload(path, f, { contentType: f.type }); if (up.error) throw up.error;
      const url = db.storage.from(STORAGE_BUCKET).getPublicUrl(path).data.publicUrl;
      const { error } = await db.from("gallery_items").insert({ url, kind: f.type.startsWith("video") ? "video" : "image", caption: $("gCap").value.trim() }); if (error) throw error;
      L.gallery();
    } catch (err) { $("gMsg").textContent = err.message; $("gMsg").className = "msg error"; }
  }
});
