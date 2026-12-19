import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const ready = !SUPABASE_URL.includes("YOUR_PROJECT") && !SUPABASE_ANON_KEY.includes("YOUR_");
const db = ready ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
const $ = id => document.getElementById(id);
const safe = value => String(value ?? "").replace(/[&<>"']/g, c => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[c]));
const dateText = value => value
  ? new Date(value).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })
  : "Date TBA";

$("year").textContent = new Date().getFullYear();

// Sound effects removed (no-op kept so existing playSfx() calls don't break)
function playSfx() {}

// ========== 2) BANGLA / ENGLISH LANGUAGE TOGGLE ==========
const I18N = {
  en: {
    motto: "Train hard. Play fearless. Win as one.",
    tagline: "Building speed, grit, and champions",
    nav_arena: "3D Arena", nav_matches: "Matches", nav_squad: "Squad", nav_compare: "Compare", nav_coaches: "Coaches", nav_blood: "Blood Bank", nav_join: "Join Us", nav_login: "Login",
    blood_kicker: "Save a Life", blood_heading: "Blood Bank", blood_sub: "Volunteer blood donors from our academy family. Call a donor directly when you need blood.",
    hero_kicker: "Narinda Handball Academy · Dhaka",
    hero_desc: "Every session sharpens your focus, builds unstoppable stamina, and turns individual effort into championship pride. Aim inside the 3D goal and beat the keeper!",
    btn_explore: "View Matches", btn_squad: "Meet the Squad",
    p1_t: "Relentless Hustle", p1_d: "Every pass and shot counts",
    p2_t: "True Brotherhood", p2_d: "One squad, one standard",
    p3_t: "Winning Mentality", p3_d: "Prepared for every whistle",
    game_badge: "3D Penalty Arena", goals_label: "Goals",
    game_prompt: "Click/tap on the 3D goal or pick a shot corner above!",
    btn_reset: "Reset", btn_print: "Print Score",
    stage_kicker: "Animated 3D Showcase", stage_title: "3D Court & Player Inspection Stage",
    stage_sub: "Drag to orbit 360°, trigger Jump Shot / Keeper Dive, and switch custom 3D jerseys.",
    jersey_label: "Custom 3D Jersey:",
    matches_kicker: "Fixtures & Results", matches_heading: "Matches & Tournaments", matches_sub: "Step onto the court ready to compete.",
    players_kicker: "The Squad", players_heading: "Meet the Players",
    compare_kicker: "Head-to-Head", compare_title: "Player Comparison", compare_sub: "Compare two academy players side-by-side.",
    coaches_kicker: "Coaching Staff", coaches_heading: "Mentors & Coaches", coaches_sub: "Guiding every athlete toward peak performance.",
    join_kicker: "Step Up", join_sub: "Bring your dedication to training and earn your spot on the team.", btn_join: "Join or Login"
  },
  bn: {
    motto: "কঠোর অনুশীলন। নির্ভীক খেলা। একসাথে জয়।",
    tagline: "গতি, সাহস ও চ্যাম্পিয়ন তৈরির একাডেমি",
    nav_arena: "৩ডি অ্যারেনা", nav_matches: "ম্যাচসমূহ", nav_squad: "স্কোয়াড", nav_compare: "তুলনা", nav_coaches: "কোচবৃন্দ", nav_blood: "ব্লাড ব্যাংক", nav_join: "যোগ দিন", nav_login: "লগইন",
    blood_kicker: "জীবন বাঁচান", blood_heading: "ব্লাড ব্যাংক", blood_sub: "আমাদের একাডেমি পরিবারের স্বেচ্ছাসেবী রক্তদাতা। রক্তের প্রয়োজনে সরাসরি ফোন করুন।",
    hero_kicker: "নারিন্দা হ্যান্ডবল একাডেমি · ঢাকা",
    hero_desc: "প্রতিটি সেশন আপনার ফোকাস, স্ট্যামিনা আর টিম স্পিরিট বাড়ায়।",
    btn_explore: "ম্যাচ দেখুন", btn_squad: "স্কোয়াড দেখুন",
    p1_t: "অদম্য পরিশ্রম", p1_d: "প্রতিটি পাস ও শট গুরুত্বপূর্ণ",
    p2_t: "সত্যিকারের ভ্রাতৃত্ব", p2_d: "এক দল, এক মানদণ্ড",
    p3_t: "জয়ের মানসিকতা", p3_d: "প্রতিটি বাঁশির জন্য প্রস্তুত",
    game_badge: "৩ডি পেনাল্টি অ্যারেনা", goals_label: "গোল",
    game_prompt: "৩ডি গোলে ক্লিক করুন অথবা উপরের যেকোনো কর্নার বেছে নিন!",
    btn_reset: "রিসেট", btn_print: "স্কোর প্রিন্ট",
    stage_kicker: "অ্যানিমেটেড ৩ডি শোকেস", stage_title: "৩ডি কোর্ট ও প্লেয়ার ইন্সপেকশন স্টেজ",
    stage_sub: "৩৬০° ঘোরান, জাম্প শট / কিপার ডাইভ চালান এবং কাস্টম জার্সি পরিবর্তন করুন।",
    jersey_label: "কাস্টম ৩ডি জার্সি:",
    matches_kicker: "ফিক্সচার ও ফলাফল", matches_heading: "ম্যাচ ও টুর্নামেন্ট", matches_sub: "মাঠে নামুন জয়ের প্রস্তুতি নিয়ে।",
    players_kicker: "দলীয় তালিকা", players_heading: "প্লেয়ারদের সাথে পরিচিত হোন",
    compare_kicker: "মুখোমুখি তুলনা", compare_title: "প্লেয়ার কম্পেয়ারিজন", compare_sub: "দুইজন প্লেয়ারের রেটিং ও তথ্য পাশাপাশি দেখুন।",
    coaches_kicker: "কোচিং স্টাফ", coaches_heading: "মেন্টর ও কোচবৃন্দ", coaches_sub: "প্রতিটি অ্যাথলেটকে সেরা পারফরম্যান্সে পৌঁছে দেওয়া।",
    join_kicker: "এগিয়ে আসুন", join_sub: "নিয়মিত অনুশীলনে যোগ দিন এবং দলে নিজের জায়গা করে নিন।", btn_join: "যোগ দিন বা লগইন"
  }
};
let currentLang = "en";
$("langToggle")?.addEventListener("click", () => {
  currentLang = currentLang === "en" ? "bn" : "en";
  $("langToggle").textContent = currentLang === "en" ? "বাংলা" : "English";
  const dict = I18N[currentLang];
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.dataset.i18n;
    if (dict[key]) el.textContent = dict[key];
  });
  playSfx("click");
});

// ========== 3) STADIUM THEME SWITCHER ==========
document.querySelectorAll("[data-theme-set]").forEach(btn => {
  btn.addEventListener("click", () => {
    const theme = btn.dataset.themeSet;
    document.body.setAttribute("data-theme", theme);
    document.querySelectorAll("[data-theme-set]").forEach(b => b.classList.toggle("active", b === btn));
    playSfx("click");
  });
});

// ========== 4) SCROLL PROGRESS & REVEAL ==========
function initMotionUI() {
  const bar = $("scrollProgress");
  const updateProgress = () => {
    if (!bar) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = `${max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0}%`;
  };
  window.addEventListener("scroll", updateProgress, { passive: true });
  updateProgress();
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });
  document.querySelectorAll(".reveal-on-scroll").forEach(el => observer.observe(el));
}

// ========== 6) SQUAD FILTER & PLAYER COMPARISON ==========
let allPlayers = [
  { id: "demo-1", name: "Captain Striker", jersey_number: 7, position: "Right Wing", team: "boys", rating: 9.2, bio: "Explosive jump shots and fast-break finisher." },
  { id: "demo-2", name: "Wall Keeper", jersey_number: 1, position: "Goalkeeper", team: "boys", rating: 9.0, bio: "Sharp reflex saves on 7m penalties." },
  { id: "demo-3", name: "Playmaker Ace", jersey_number: 10, position: "Center Back", team: "girls", rating: 9.4, bio: "High-press court vision and pivot passing." }
];
let activeTeamFilter = "all";

function renderPlayersFiltered() {
  const q = ($("playerSearch")?.value || "").trim().toLowerCase();
  const filtered = allPlayers.filter(p => {
    const matchTeam = activeTeamFilter === "all" || p.team === activeTeamFilter;
    const matchQ = !q || (p.name || "").toLowerCase().includes(q) || (p.position || "").toLowerCase().includes(q);
    return matchTeam && matchQ;
  });

  const playerCard = p => `
    <article class="card person-card">
      ${p.photo_url ? `<img src="${safe(p.photo_url)}" alt="${safe(p.name)}">` : '<div class="person-avatar">NH</div>'}
      <div>
        <h3>${safe(p.name)}</h3>
        <div class="person-role">#${safe(p.jersey_number ?? "—")} · ${safe(p.position || "Player")}${p.rating != null ? ` · ★ ${safe(p.rating)}/10` : ""}</div>
        <p class="person-bio">${safe(p.bio || "")}</p>
      </div>
    </article>
  `;
  const listEl = $("playersList");
  if (!filtered.length) {
    listEl.innerHTML = '<p class="muted">No matching players found.</p>';
    return;
  }
  const boys = filtered.filter(p => p.team === "boys");
  const girls = filtered.filter(p => p.team === "girls");
  const others = filtered.filter(p => p.team !== "boys" && p.team !== "girls");
  let html = "";
  if (activeTeamFilter === "all" || activeTeamFilter === "boys") {
    if (boys.length) html += `<h3 class="group-heading">Boys Team</h3>` + boys.map(playerCard).join("");
  }
  if (activeTeamFilter === "all" || activeTeamFilter === "girls") {
    if (girls.length) html += `<h3 class="group-heading">Girls Team</h3>` + girls.map(playerCard).join("");
  }
  html += others.map(playerCard).join("");
  listEl.innerHTML = html;
}

function populateComparison() {
  const selA = $("cmpSelectA"), selB = $("cmpSelectB");
  if (!selA || !selB || !allPlayers.length) return;
  const opts = allPlayers.map((p, i) => `<option value="${i}">#${safe(p.jersey_number ?? "—")} ${safe(p.name)} (${safe(p.position || "Player")})</option>`).join("");
  selA.innerHTML = opts;
  selB.innerHTML = opts;
  if (allPlayers.length > 1) selB.selectedIndex = 1;
  renderComparison();
}

function renderComparison() {
  const box = $("compareResult");
  if (!box) return;
  const a = allPlayers[Number($("cmpSelectA")?.value || 0)] || allPlayers[0];
  const b = allPlayers[Number($("cmpSelectB")?.value || 1)] || allPlayers[0];
  const card = p => {
    const r = Number(p.rating ?? 8.0);
    const pct = Math.min(100, Math.max(10, Math.round(r * 10)));
    return `
      <div class="cmp-card">
        <h3>${safe(p.name)}</h3>
        <div class="cmp-meta">#${safe(p.jersey_number ?? "—")} · ${safe(p.position || "Player")} · ${(p.team || "Squad").toUpperCase()}</div>
        <div class="stat-label"><span>Overall Rating</span><b>${r.toFixed(1)} / 10</b></div>
        <div class="bar-track" style="margin-bottom:10px;"><div class="bar-fill" style="width:${pct}%"></div></div>
        <p class="person-bio">${safe(p.bio || "Disciplined academy athlete.")}</p>
      </div>
    `;
  };
  box.innerHTML = card(a) + card(b);
}

document.querySelectorAll(".filter-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    activeTeamFilter = btn.dataset.teamFilter;
    document.querySelectorAll(".filter-btn").forEach(b => b.classList.toggle("active", b === btn));
    renderPlayersFiltered();
    playSfx("click");
  });
});
$("playerSearch")?.addEventListener("input", renderPlayersFiltered);
$("cmpSelectA")?.addEventListener("change", () => { renderComparison(); playSfx("click"); });
$("cmpSelectB")?.addEventListener("change", () => { renderComparison(); playSfx("click"); });

// ========== 7) SUPABASE DATA LOADING ==========
function applySocialLinks(c) {
  if (!c) return;
  if (c.facebook_url && /^https?:\/\//i.test(c.facebook_url)) {
    $("fbLink").href = c.facebook_url; $("footerFb").href = c.facebook_url;
  }
  if (c.instagram_url && /^https?:\/\//i.test(c.instagram_url)) {
    $("igLink").href = c.instagram_url; $("footerIg").href = c.instagram_url;
  }
}

function applyContent(c) {
  if (!c) return;
  applySocialLinks(c);
  const showCmp = c.show_compare === true;
  document.querySelectorAll("#compare, a[href='#compare']").forEach(el => { el.style.display = showCmp ? "" : "none"; });
  document.querySelectorAll("[data-c]").forEach(el => {
    const v = c[el.dataset.c];
    if (v) el.textContent = v;
  });
  if (c.hero_line1 || c.hero_line2) {
    $("heroTitle").innerHTML = `${safe(c.hero_line1 || "Push your limits.")}<br><span>${safe(c.hero_line2 || "Own the court.")}</span>`;
  }
}

async function load() {
  populateComparison();
  renderPlayersFiltered();

  if (!db) return;
  loadDonors().catch(console.error);
  const [settings, players, coaches, matches] = await Promise.all([
    db.from("club_settings").select("*").eq("id", 1).maybeSingle(),
    db.from("players").select("*").eq("is_active", true).order("jersey_number"),
    db.from("coaches").select("*").eq("is_approved", true).order("created_at"),
    db.from("matches").select("*").order("match_date")
  ]);

  const s = settings.data;
  if (s) {
    if (s.club_name) { $("clubName").textContent = s.club_name; $("footerName").textContent = s.club_name; }
    if (s.tagline) $("clubTagline").textContent = s.tagline;
    if (s.announcement) $("announcement").textContent = s.announcement;
    if (s.logo_url) $("clubLogo").src = s.logo_url;
  }
  applyContent(s?.content);

  const ms = matches.data || [];
  $("matchesList").innerHTML = ms.length
    ? ms.map(m => `
      <article class="card">
        <span class="badge">${safe(m.status)}</span>
        <div class="match-meta">${safe(m.tournament_name)}</div>
        <div class="match-teams">Our Team vs ${safe(m.opponent)}</div>
        <div class="match-meta">${safe(dateText(m.match_date))}</div>
        <div class="match-meta">${safe(m.venue || "Venue TBA")}</div>
        ${m.status === "Completed" || m.status === "Live" ? `<div class="match-score">${safe(m.score_home ?? 0)} - ${safe(m.score_away ?? 0)}</div>` : ""}
      </article>
    `).join("")
    : '<p class="muted">No matches scheduled yet.</p>';

  if (players.data && players.data.length) {
    allPlayers = players.data;
    renderPlayersFiltered();
    populateComparison();
  }

  const cs = coaches.data || [];
  $("coachesList").innerHTML = cs.length
    ? cs.map(c => `
      <article class="card person-card">
        ${c.photo_url ? `<img src="${safe(c.photo_url)}" alt="${safe(c.name)}">` : '<div class="person-avatar">NH</div>'}
        <div>
          <h3>${safe(c.name)}</h3>
          <div class="person-role">${safe(c.role || "Coach")}${c.experience ? ` · ${safe(c.experience)}` : ""}</div>
          <p class="person-bio">${safe(c.bio || "")}</p>
        </div>
      </article>
    `).join("")
    : '<p class="muted">Coaching staff profiles coming soon.</p>';
}

// ========== 8) BLOOD BANK ==========
let allDonors = [];
function renderDonors() {
  const box = $("donorList"); if (!box) return;
  const g = $("bloodFilter")?.value || "all", q = ($("bloodSearch")?.value || "").trim().toLowerCase();
  const list = allDonors.filter(d => (g === "all" || d.blood_group === g) && (!q || (d.location || "").toLowerCase().includes(q) || (d.name || "").toLowerCase().includes(q)));
  box.innerHTML = list.length ? list.map(d => `
    <article class="card donor-card">
      <div class="blood-badge">${safe(d.blood_group)}</div>
      <div>
        <h3>${safe(d.name)}</h3>
        <div class="person-role">📍 ${safe(d.location)}</div>
        <a class="donor-call" href="tel:${safe(String(d.phone).replace(/[^\d+]/g, ""))}">📞 ${safe(d.phone)}</a>
      </div>
    </article>`).join("") : '<p class="muted">No donors found yet for this search.</p>';
}
async function loadDonors() {
  const { data, error } = await db.from("public_blood_donors").select("*").order("name");
  if (error) { $("donorList").innerHTML = '<p class="muted">Blood Bank is being set up. Please check back soon.</p>'; return; }
  allDonors = data || []; renderDonors();
}
$("bloodFilter")?.addEventListener("change", renderDonors);
$("bloodSearch")?.addEventListener("input", renderDonors);

initMotionUI();
load().catch(err => console.error(err));
arison(); playSfx("click"); });
$("cmpSelectB")?.addEventListener("change", () => { renderComparison(); playSfx("click"); });

// ========== 7) SUPABASE DATA LOADING ==========
function applySocialLinks(c) {
  if (!c) return;
  if (c.facebook_url && /^https?:\/\//i.test(c.facebook_url)) {
    $("fbLink").href = c.facebook_url; $("footerFb").href = c.facebook_url;
  }
  if (c.instagram_url && /^https?:\/\//i.test(c.instagram_url)) {
    $("igLink").href = c.instagram_url; $("footerIg").href = c.instagram_url;
  }
}

function applyContent(c) {
  if (!c) return;
  applySocialLinks(c);
  const showCmp = c.show_compare === true;
  document.querySelectorAll("#compare, a[href='#compare']").forEach(el => { el.style.display = showCmp ? "" : "none"; });
  document.querySelectorAll("[data-c]").forEach(el => {
    const v = c[el.dataset.c];
    if (v) el.textContent = v;
  });
  if (c.hero_line1 || c.hero_line2) {
    $("heroTitle").innerHTML = `${safe(c.hero_line1 || "Push your limits.")}<br><span>${safe(c.hero_line2 || "Own the court.")}</span>`;
  }
}

async function load() {
  populateComparison();
  renderPlayersFiltered();

  if (!db) return;
  const [settings, players, coaches, matches] = await Promise.all([
    db.from("club_settings").select("*").eq("id", 1).maybeSingle(),
    db.from("players").select("*").eq("is_active", true).order("jersey_number"),
    db.from("coaches").select("*").eq("is_approved", true).order("created_at"),
    db.from("matches").select("*").order("match_date")
  ]);

  const s = settings.data;
  if (s) {
    if (s.club_name) { $("clubName").textContent = s.club_name; $("footerName").textContent = s.club_name; }
    if (s.tagline) $("clubTagline").textContent = s.tagline;
    if (s.announcement) $("announcement").textContent = s.announcement;
    if (s.logo_url) $("clubLogo").src = s.logo_url;
  }
  applyContent(s?.content);

  const ms = matches.data || [];
  $("matchesList").innerHTML = ms.length
    ? ms.map(m => `
      <article class="card">
        <span class="badge">${safe(m.status)}</span>
        <div class="match-meta">${safe(m.tournament_name)}</div>
        <div class="match-teams">Our Team vs ${safe(m.opponent)}</div>
        <div class="match-meta">${safe(dateText(m.match_date))}</div>
        <div class="match-meta">${safe(m.venue || "Venue TBA")}</div>
        ${m.status === "Completed" || m.status === "Live" ? `<div class="match-score">${safe(m.score_home ?? 0)} - ${safe(m.score_away ?? 0)}</div>` : ""}
      </article>
    `).join("")
    : '<p class="muted">No matches scheduled yet.</p>';

  if (players.data && players.data.length) {
    allPlayers = players.data;
    renderPlayersFiltered();
    populateComparison();
  }

  const cs = coaches.data || [];
  $("coachesList").innerHTML = cs.length
    ? cs.map(c => `
      <article class="card person-card">
        ${c.photo_url ? `<img src="${safe(c.photo_url)}" alt="${safe(c.name)}">` : '<div class="person-avatar">NH</div>'}
        <div>
          <h3>${safe(c.name)}</h3>
          <div class="person-role">${safe(c.role || "Coach")}${c.experience ? ` · ${safe(c.experience)}` : ""}</div>
          <p class="person-bio">${safe(c.bio || "")}</p>
        </div>
      </article>
    `).join("")
    : '<p class="muted">Coaching staff profiles coming soon.</p>';
}

initMotionUI();
load().catch(err => console.error(err));
