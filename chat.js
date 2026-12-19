const $ = id => document.getElementById(id);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export async function initChat(db, me, name) {
  const log = $("chatLog"), seen = new Set();
  const add = m => {
    if (seen.has(m.id)) return; seen.add(m.id);
    const t = new Date(m.created_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    log.insertAdjacentHTML("beforeend", `<div class="chat-msg ${m.user_id === me.id ? "mine" : ""}"><small>${esc(m.sender_name)} · ${t}</small>${esc(m.body)}</div>`);
    log.scrollTop = log.scrollHeight;
  };
  const { data, error } = await db.from("chat_messages").select("*").order("id", { ascending: false }).limit(100);
  if (error) { log.innerHTML = '<p class="muted">Chat is not set up yet.</p>'; return; }
  (data || []).reverse().forEach(add);
  db.channel("team-chat").on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages" }, p => add(p.new)).subscribe();
  $("chatForm").addEventListener("submit", async e => {
    e.preventDefault();
    const body = $("chatInput").value.trim(); if (!body) return;
    $("chatInput").value = "";
    const r = await db.from("chat_messages").insert({ sender_name: name, body }).select().single();
    if (r.error) $("chatMsg").textContent = "Message not sent: " + r.error.message; else add(r.data);
  });
}
