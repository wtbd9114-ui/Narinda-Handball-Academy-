const $ = id => document.getElementById(id);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export async function initExtras(db) {
  const [t, g] = await Promise.all([
    db.from("training_sessions").select("*").order("id"),
    db.from("gallery_items").select("*").order("id", { ascending: false })
  ]);
  $("trainingList").innerHTML = (t.data || []).length ? t.data.map(r => `<article class="card"><span class="badge">${esc(r.team === "boys" ? "Boys" : r.team === "girls" ? "Girls" : "All")}</span><div class="match-teams">${esc(r.day)} · ${esc(r.time)}</div><div class="match-meta">📍 ${esc(r.venue || "Venue TBA")}</div>${r.note ? `<div class="match-meta">${esc(r.note)}</div>` : ""}</article>`).join("") : '<p class="muted">Schedule coming soon.</p>';
  $("galleryList").innerHTML = (g.data || []).length ? g.data.map(r => `<figure class="card gallery-item">${r.kind === "video" ? `<video src="${esc(r.url)}" controls preload="metadata"></video>` : `<img src="${esc(r.url)}" alt="${esc(r.caption)}" loading="lazy">`}${r.caption ? `<figcaption class="muted">${esc(r.caption)}</figcaption>` : ""}</figure>`).join("") : '<p class="muted">Photos coming soon.</p>';
  $("joinForm").addEventListener("submit", async e => {
    e.preventDefault();
    const m = $("joinMsg"); m.textContent = "Sending…";
    const { error } = await db.from("join_requests").insert({ name: $("jName").value.trim(), age: Number($("jAge").value) || null, gender: $("jGender").value, guardian_phone: $("jPhone").value.trim(), message: $("jText").value.trim() });
    if (error) { m.textContent = "Could not send. Please try again."; return; }
    $("joinForm").reset(); m.textContent = "Request sent! The academy will contact you.";
  });
}
