"use strict";
/* My Life Dashboard. Plain JavaScript, no build step. */

// ---------- helpers ----------
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = n => String(n).padStart(2, "0");
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayStr = () => iso(new Date());
const parse = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const niceDate = s => s ? parse(s).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }) : "";
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const money = n => (n < 0 ? "-" : "") + "$" + Math.abs(n).toLocaleString(undefined, { maximumFractionDigits: 2 });
const num = v => (v === "" || v == null || isNaN(+v)) ? null : +v;
const mondayOf = s => { const d = parse(s); const k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return iso(d); };

// ---------- schemas ----------
const MOODS = ["😞", "😕", "😐", "🙂", "😄"];
const SCHEMAS = {
  health: { title: "Health", icon: "🌿", sort: "date", desc: true, add: "Log health",
    fields: [
      { k: "date", l: "Date", t: "date", def: todayStr },
      { k: "sleep", l: "Sleep (hours)", t: "number" },
      { k: "water", l: "Water (glasses)", t: "number" },
      { k: "workout", l: "Workout", t: "select", o: ["None", "Walk", "Gym", "Run", "Yoga", "Sport", "Other"] },
      { k: "minutes", l: "Workout minutes", t: "number" },
      { k: "mood", l: "Mood (1 to 5)", t: "number" },
      { k: "energy", l: "Energy (1 to 5)", t: "number" },
      { k: "weight", l: "Weight", t: "number" },
      { k: "notes", l: "Notes", t: "textarea" }],
    ttl: r => niceDate(r.date) || "Health entry",
    sub: r => [r.sleep != null && `${r.sleep}h sleep`, r.water != null && `${r.water} water`, r.workout && r.workout !== "None" && `${r.workout}${r.minutes ? " " + r.minutes + "min" : ""}`, r.mood && MOODS[r.mood - 1]].filter(Boolean).join(" · ") },
  school: { title: "School", icon: "📚", sort: "due", add: "Add assignment",
    fields: [
      { k: "title", l: "Assignment", t: "text", req: 1 },
      { k: "class", l: "Class", t: "text" },
      { k: "type", l: "Type", t: "select", o: ["Homework", "Essay", "Quiz", "Exam", "Project"] },
      { k: "due", l: "Due date", t: "date" },
      { k: "status", l: "Status", t: "select", o: ["Not started", "In progress", "Done"], def: "Not started" },
      { k: "grade", l: "Grade (%)", t: "number" },
      { k: "weight", l: "Weight (%)", t: "number" }],
    ttl: r => r.title, done: r => r.status === "Done",
    sub: r => [r.class, r.type, r.due && "due " + niceDate(r.due), r.grade != null && r.grade + "%"].filter(Boolean).join(" · ") },
  career: { title: "Career", icon: "💼", sort: "nextDate", add: "Add job",
    fields: [
      { k: "title", l: "Company and role", t: "text", req: 1 },
      { k: "stage", l: "Stage", t: "select", o: ["Wishlist", "Applied", "Interview", "Offer", "Rejected"], def: "Wishlist" },
      { k: "site", l: "Found on", t: "select", o: ["Seek", "LinkedIn", "Company site", "Referral", "Other"] },
      { k: "link", l: "Job link", t: "url" },
      { k: "pay", l: "Pay", t: "text" },
      { k: "applied", l: "Date applied", t: "date" },
      { k: "closing", l: "Closing date", t: "date" },
      { k: "next", l: "Next step", t: "text" },
      { k: "nextDate", l: "Next step date", t: "date" },
      { k: "contact", l: "Contact person", t: "text" },
      { k: "resume", l: "Resume version", t: "text" },
      { k: "notes", l: "Notes", t: "textarea" }],
    ttl: r => r.title,
    sub: r => [r.site, r.pay, r.next && "next: " + r.next, r.nextDate && niceDate(r.nextDate)].filter(Boolean).join(" · ") },
  money: { title: "Money", icon: "💰", sort: "date", desc: true, add: "Add entry",
    fields: [
      { k: "item", l: "What", t: "text", req: 1 },
      { k: "date", l: "Date", t: "date", def: todayStr },
      { k: "amount", l: "Amount", t: "number", req: 1 },
      { k: "type", l: "Type", t: "select", o: ["Expense", "Income", "Savings"], def: "Expense" },
      { k: "category", l: "Category", t: "select", o: ["Rent", "Food", "Transport", "Subscriptions", "Fun", "School", "Other"] },
      { k: "notes", l: "Notes", t: "text" }],
    ttl: r => r.item,
    sub: r => [niceDate(r.date), r.category, r.type].filter(Boolean).join(" · "),
    right: r => `<b style="color:${r.type === "Income" ? "var(--good)" : "inherit"}">${r.type === "Income" ? "+" : ""}${money(r.amount || 0)}</b>` },
  goals: { title: "Goals", icon: "🎯", sort: "target", add: "Add goal",
    fields: [
      { k: "title", l: "Goal", t: "text", req: 1 },
      { k: "area", l: "Area", t: "select", o: ["Health", "School", "Career", "Money", "Personal", "People"] },
      { k: "timeframe", l: "Timeframe", t: "select", o: ["This quarter", "This year", "Long term"] },
      { k: "target", l: "Target date", t: "date" },
      { k: "progress", l: "Progress (0 to 100)", t: "number" },
      { k: "status", l: "Status", t: "select", o: ["Not started", "In progress", "Done"], def: "Not started" },
      { k: "next", l: "Next small step", t: "text" }],
    ttl: r => r.title, done: r => r.status === "Done",
    sub: r => [r.area, r.timeframe, r.next && "next: " + r.next].filter(Boolean).join(" · "),
    bar: r => r.progress || 0 },
  journal: { title: "Journal", icon: "📓", sort: "date", desc: true, add: "New entry",
    fields: [
      { k: "date", l: "Date", t: "date", def: todayStr },
      { k: "mood", l: "Mood", t: "select", o: ["Great", "Good", "Okay", "Low", "Rough"] },
      { k: "tags", l: "Tags (win, grateful, lesson, stress)", t: "text" },
      { k: "entry", l: "What's on your mind?", t: "textarea", req: 1 }],
    ttl: r => niceDate(r.date) + (r.mood ? " · " + r.mood : ""),
    sub: r => (r.entry || "").slice(0, 110) },
  people: { title: "People", icon: "🤝", sort: "name", add: "Add person",
    fields: [
      { k: "name", l: "Name", t: "text", req: 1 },
      { k: "rel", l: "Relationship", t: "select", o: ["Family", "Friend", "Mentor", "Colleague"] },
      { k: "birthday", l: "Birthday", t: "date" },
      { k: "last", l: "Last contact", t: "date" },
      { k: "plan", l: "Next plan", t: "text" }],
    ttl: r => r.name,
    sub: r => [r.rel, r.birthday && "birthday " + niceDate(r.birthday), r.last && "last talked " + niceDate(r.last), r.plan && "plan: " + r.plan].filter(Boolean).join(" · ") }
};
const EVENT_SCHEMA = { title: "Event", fields: [
  { k: "title", l: "What", t: "text", req: 1 },
  { k: "date", l: "Date", t: "date", def: todayStr },
  { k: "category", l: "Category", t: "select", o: ["Work", "Personal", "Health", "Social", "Finance", "School"] },
  { k: "priority", l: "Priority", t: "select", o: ["High", "Medium", "Low"], def: "Medium" }] };
const HABIT_SCHEMA = { title: "Habit", fields: [
  { k: "name", l: "Habit name", t: "text", req: 1 },
  { k: "goal", l: "Days per week", t: "number", def: 5 }] };
const SECTIONS = ["today", "calendar", "habits", "health", "school", "career", "money", "goals", "journal", "people", "settings"];
const NAV = { today: ["🏡", "Today"], calendar: ["🗓️", "Calendar"], habits: ["✅", "Habits"], health: ["🌿", "Health"], school: ["📚", "School"], career: ["💼", "Career"], money: ["💰", "Money"], goals: ["🎯", "Goals"], journal: ["📓", "Journal"], people: ["🤝", "People"], settings: ["⚙️", "Settings"] };

const QUOTES = ["Small progress is still progress.", "You only have to do the next small thing.", "Done is better than perfect.", "Be kind to yourself today.", "One thing at a time is plenty.", "Rest counts as progress too."];
const DEFAULT_HABITS = [["morning", "Morning routine", 7], ["workout", "Workout", 4], ["meditate", "Meditation", 5], ["read", "Read", 5], ["water", "Drink water", 7], ["eat", "Healthy eating", 6]];

// ---------- store (works offline, syncs when signed in) ----------
const Store = {
  items: {}, subs: [],
  load() { try { this.items = JSON.parse(localStorage.getItem("life.items") || "{}"); } catch { this.items = {}; } },
  save() { localStorage.setItem("life.items", JSON.stringify(this.items)); },
  emit() { this.subs.forEach(f => f()); },
  list(col) { return Object.values(this.items).filter(r => r.col === col && !r.deleted); },
  get(id) { const r = this.items[id]; return r && !r.deleted ? r : null; },
  put(col, data, id) {
    id = id || uid();
    const rec = { id, col, data: JSON.parse(JSON.stringify(data)), updated: Date.now(), deleted: false };
    this.items[id] = rec; this.save(); this.emit(); Sync.push(rec); return id;
  },
  del(id) {
    const r = this.items[id]; if (!r) return;
    r.deleted = true; r.updated = Date.now(); r.data = {}; this.save(); this.emit(); Sync.push(r);
  },
  applyRemote(rec) {
    const cur = this.items[rec.id];
    if (!cur || cur.updated < rec.updated) { this.items[rec.id] = rec; this.save(); this.emit(); }
  }
};
const settings = () => Object.assign({ name: "", theme: "cocoa", size: "normal", font: "lexend", hidden: [], quote: "Your whole life can change in 1 year. Make this the one.", banner: "", focus: "", reading: "", readingPct: 0 }, (Store.get("setting_ui") || {}).data || {});
const saveSettings = patch => Store.put("setting", Object.assign(settings(), patch), "setting_ui");

// ---------- sync (Firebase, optional) ----------
const Sync = {
  status: "local", user: null, db: null, auth: null, coll: null, unsub: null, remote: {}, ready: false,
  async init() {
    const cfg = window.FIREBASE_CONFIG;
    if (!cfg) { this.status = "local"; return; }
    this.status = "signedout";
    try {
      const base = "https://www.gstatic.com/firebasejs/10.12.2/";
      for (const f of ["firebase-app-compat.js", "firebase-auth-compat.js", "firebase-firestore-compat.js"]) await loadScript(base + f);
      firebase.initializeApp(cfg);
      this.auth = firebase.auth(); this.db = firebase.firestore();
      try { await this.db.enablePersistence({ synchronizeTabs: true }); } catch (e) { /* ok */ }
      this.auth.onAuthStateChanged(u => { u ? this.start(u) : this.stop(); });
    } catch (e) { this.status = navigator.onLine ? "error" : "offline"; render(); }
  },
  start(user) {
    this.user = user; this.status = "syncing"; this.ready = false; this.remote = {};
    this.coll = this.db.collection("users").doc(user.uid).collection("items");
    this.unsub = this.coll.onSnapshot(snap => {
      snap.docChanges().forEach(c => { const d = c.doc.data(); this.remote[d.id] = d.updated; Store.applyRemote(d); });
      if (!this.ready) { this.ready = true; Object.values(Store.items).forEach(r => { if (!(r.id in this.remote) || this.remote[r.id] < r.updated) this.write(r); }); }
      this.status = snap.metadata.fromCache && !navigator.onLine ? "offline" : "synced"; render();
    }, () => { this.status = "error"; render(); });
    render();
  },
  stop() { if (this.unsub) this.unsub(); this.unsub = null; this.user = null; this.status = "signedout"; render(); },
  write(r) { if (this.coll) this.coll.doc(r.id).set(r).catch(() => { }); },
  push(r) { if (this.coll && this.ready) this.write(r); }
};
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
window.addEventListener("online", () => { if (Sync.user) { Sync.status = "synced"; render(); } });
window.addEventListener("offline", () => { if (Sync.user) { Sync.status = "offline"; render(); } });

// ---------- calendar feed (everything with a date) ----------
function calendarItems() {
  const out = [];
  Store.list("event").forEach(r => r.data.date && out.push({ date: r.data.date, text: r.data.title, kind: "event", id: r.id, col: "event" }));
  Store.list("school").forEach(r => r.data.due && r.data.status !== "Done" && out.push({ date: r.data.due, text: "📚 " + r.data.title, kind: "school", id: r.id, col: "school" }));
  Store.list("career").forEach(r => {
    if (r.data.nextDate && !["Rejected", "Offer"].includes(r.data.stage)) out.push({ date: r.data.nextDate, text: "💼 " + (r.data.next || r.data.title), kind: "career", id: r.id, col: "career" });
    if (r.data.closing && r.data.stage === "Wishlist") out.push({ date: r.data.closing, text: "💼 Closes: " + r.data.title, kind: "career", id: r.id, col: "career" });
  });
  Store.list("goals").forEach(r => r.data.target && r.data.status !== "Done" && out.push({ date: r.data.target, text: "🎯 " + r.data.title, kind: "goals", id: r.id, col: "goals" }));
  const y = new Date().getFullYear();
  Store.list("people").forEach(r => { if (r.data.birthday) [y, y + 1].forEach(yy => out.push({ date: yy + r.data.birthday.slice(4), text: "🎂 " + r.data.name, kind: "people", id: r.id, col: "people" })); });
  return out;
}

// ---------- UI state ----------
let page = (location.hash || "#today").slice(1);
if (!SECTIONS.includes(page)) page = "today";
let calMonth = todayStr().slice(0, 7), calSel = todayStr(), careerView = "board", moneyMonth = todayStr().slice(0, 7);

function go(p) { page = p; location.hash = p; render(); window.scrollTo(0, 0); }
window.addEventListener("hashchange", () => { const p = location.hash.slice(1); if (SECTIONS.includes(p) && p !== page) { page = p; render(); } });
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.remove("hidden"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.add("hidden"), 2200); }

// ---------- generic form modal ----------
function openForm(schemaKey, id, preset) {
  const schema = schemaKey === "event" ? EVENT_SCHEMA : schemaKey === "habit" ? HABIT_SCHEMA : SCHEMAS[schemaKey];
  const cur = id ? (Store.get(id) || {}).data || {} : {};
  const html = schema.fields.map(f => {
    let v = cur[f.k]; if (v == null) { v = (preset && preset[f.k]) ?? (typeof f.def === "function" ? f.def() : f.def) ?? ""; }
    const name = `f_${f.k}`;
    if (f.t === "select") return `<div class="field"><label for="${name}">${f.l}</label><select id="${name}"><option value=""></option>${f.o.map(o => `<option ${o === v ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></div>`;
    if (f.t === "textarea") return `<div class="field"><label for="${name}">${f.l}</label><textarea id="${name}">${esc(v)}</textarea></div>`;
    return `<div class="field"><label for="${name}">${f.l}</label><input id="${name}" type="${f.t === "url" ? "url" : f.t}" ${f.t === "number" ? 'step="any" inputmode="decimal"' : ""} value="${esc(v)}"></div>`;
  }).join("");
  const m = $("#modal");
  m.innerHTML = `<form class="sheet"><h2 style="margin-bottom:14px">${id ? "Edit" : "Add"} ${esc(schema.title.toLowerCase())}</h2>${html}
    <div class="row between"><div class="row"><button class="btn" type="submit">Save</button><button class="btn ghost" type="button" id="cancel">Cancel</button></div>${id ? '<button class="btn danger small" type="button" id="del">Delete</button>' : ""}</div></form>`;
  m.classList.remove("hidden");
  const close = () => m.classList.add("hidden");
  $("#cancel").onclick = close;
  m.onclick = e => { if (e.target === m) close(); };
  const first = m.querySelector("input,select,textarea"); if (first && !id) first.focus();
  if (id) $("#del").onclick = () => { if (confirm("Delete this?")) { close(); Store.del(id); toast("Deleted"); } };
  $(".sheet").onsubmit = e => {
    e.preventDefault();
    const data = {};
    for (const f of schema.fields) {
      let v = $("#f_" + f.k).value;
      if (f.t === "number") v = num(v);
      if (f.req && (v === "" || v == null)) { toast(`Please fill in "${f.l}"`); return; }
      data[f.k] = v;
    }
    close();
    Store.put(schemaKey, Object.assign({}, cur, data), id);
    toast("Saved");
  };
}

// ---------- pages ----------
function greeting() { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; }

function pageToday() {
  const s = settings(), t = todayStr(), wk = mondayOf(t);
  const quote = QUOTES[parse(t).getDate() % QUOTES.length];
  const tasks = Store.list("task").filter(r => r.data.date === t).sort((a, b) => a.updated - b.updated);
  const hrec = Store.get("health_" + t); const h = hrec ? hrec.data : {};
  const habits = Store.list("habit").sort((a, b) => a.data.name.localeCompare(b.data.name));
  const logs = new Set(Store.list("hlog").map(r => r.data.h + "|" + r.data.d));
  const doneToday = habits.filter(x => logs.has(x.id + "|" + t)).length;
  const upcoming = calendarItems().filter(x => x.date >= t && x.date <= addDays(t, 7)).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 8);
  const scale = (k, cur) => `<div class="scale" data-k="${k}">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-v="${n}" class="${cur === n ? "on" : ""}" aria-label="${k} ${n}">${k === "mood" ? MOODS[n - 1] : n}</button>`).join("")}</div>`;
  return `
  <div class="card soft"><h1>${greeting()}${s.name ? ", " + esc(s.name) : ""} 🤍</h1>
    <p class="muted">${niceDate(t)} · <i>${esc(quote)}</i></p>
    <div class="field" style="margin:10px 0 0"><label for="focus">Focus of the day</label><input id="focus" value="${esc(s.focus)}" placeholder="What matters most today?"></div></div>
  <div class="cols two"><div class="main">
    <div class="card"><h2>Top 3 for today</h2>
      <div class="list">${tasks.map(r => `<div class="item ${r.data.done ? "done" : ""}"><button class="check ${r.data.done ? "on" : ""}" data-task="${r.id}" aria-label="Toggle"></button><div class="grow t" data-edit-task="${r.id}">${esc(r.data.text)}</div><button class="btn ghost small" data-del-task="${r.id}" aria-label="Remove">✕</button></div>`).join("") || '<div class="empty">Nothing yet. Add one small thing.</div>'}</div>
      <form class="inline-add" id="taskform" style="margin-top:10px"><input id="taskin" placeholder="Add a task" autocomplete="off"><button class="btn" type="submit">Add</button></form></div>
    <div class="card"><h2>Quick check-in</h2>
      <p class="muted small" style="margin:0">Mood</p>${scale("mood", h.mood)}
      <p class="muted small" style="margin:10px 0 0">Energy</p>${scale("energy", h.energy)}
      <div class="field" style="margin-top:12px"><label for="sleep">Hours slept</label><input id="sleep" type="number" step="0.5" inputmode="decimal" value="${h.sleep ?? ""}" style="max-width:160px"></div></div>
    <div class="card"><h2>Habits today <span class="pill">${doneToday}/${habits.length}</span></h2>
      <div class="list">${habits.map(x => { const on = logs.has(x.id + "|" + t); let n = 0; for (let i = 0; i < 7; i++) if (logs.has(x.id + "|" + addDays(wk, i))) n++; return `<div class="item ${on ? "done" : ""}"><button class="check ${on ? "on" : ""}" data-habit="${x.id}" data-date="${t}" aria-label="Toggle ${esc(x.data.name)}"></button><div class="grow t">${esc(x.data.name)}</div><span class="pill ${n >= x.data.goal ? "green" : ""}">${n}/${x.data.goal || 7} this week</span></div>`; }).join("")}</div></div>
  </div><div class="main">
    <div class="card"><h2>Coming up (7 days)</h2><div class="list">${upcoming.map(x => `<button class="item" data-open="${x.col}|${x.id}"><div class="grow"><div class="t">${esc(x.text)}</div><div class="muted small">${niceDate(x.date)}</div></div></button>`).join("") || '<div class="empty">A clear week.</div>'}</div>
      <div class="row" style="margin-top:10px"><button class="btn ghost small" data-add="event">+ Event</button><button class="btn ghost small" data-go="calendar">Open calendar</button></div></div>
    <div class="card"><h2>📖 Currently reading</h2>
      <div class="field"><input id="reading" value="${esc(s.reading)}" placeholder="Book title" aria-label="Book title"></div>
      <div class="bar green"><i style="width:${s.readingPct || 0}%"></i></div>
      <div class="field" style="margin-top:10px"><label for="readingPct">Progress (0 to 100)</label><input id="readingPct" type="number" min="0" max="100" value="${s.readingPct || 0}" style="max-width:120px"></div></div>
    <div class="card"><h2>Quick add</h2><div class="row">
      <button class="btn ghost small" data-add="health">🌿 Health</button><button class="btn ghost small" data-add="school">📚 Assignment</button><button class="btn ghost small" data-add="money">💰 Spending</button><button class="btn ghost small" data-add="journal">📓 Journal</button><button class="btn ghost small" data-add="goals">🎯 Goal</button></div></div>
  </div></div>`;
}

function listBody(key) {
  const S = SCHEMAS[key]; let rows = Store.list(key).map(r => Object.assign({ _id: r.id }, r.data));
  const cmp = (a, b) => { const x = a[S.sort] ?? "", y = b[S.sort] ?? ""; const r = x === "" ? 1 : y === "" ? -1 : String(x).localeCompare(String(y)); return S.desc ? -r : r; };
  rows.sort(cmp);
  if (S.done) { rows = rows.filter(r => !S.done(r)).concat(rows.filter(r => S.done(r))); }
  if (!rows.length) return `<div class="empty">Nothing here yet. Tap "${S.add}" to start.</div>`;
  return `<div class="list">${rows.map(r => `<button class="item ${S.done && S.done(r) ? "done" : ""}" data-edit="${key}|${r._id}"><div class="grow"><div class="t">${esc(S.ttl(r))}</div><div class="muted small">${esc(S.sub(r))}</div>${S.bar ? `<div class="bar" style="margin-top:6px"><i style="width:${Math.min(100, S.bar(r))}%"></i></div>` : ""}</div>${S.right ? S.right(r) : ""}</button>`).join("")}</div>`;
}

function pageSection(key) {
  const S = SCHEMAS[key]; let extra = "";
  const rows = Store.list(key).map(r => r.data), t = todayStr();
  if (key === "health") {
    const days = [...Array(7)].map((_, i) => addDays(t, i - 6));
    const bars = days.map(d => { const r = Store.get("health_" + d) || Store.list("health").find(x => x.data.date === d); const v = r ? r.data.sleep : null; return `<div><span>${v ?? ""}</span><i style="height:${v ? Math.min(100, v / 10 * 100) : 0}%"></i><span>${parse(d).toLocaleDateString(undefined, { weekday: "narrow" })}</span></div>`; }).join("");
    const avg = a => a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : "-";
    const last = rows.slice(-14);
    extra = `<div class="card"><h2>Sleep, last 7 days</h2><div class="bars">${bars}</div></div><div class="stats"><div class="stat"><b>${avg(last.map(r => r.sleep).filter(x => x != null))}</b>avg sleep</div><div class="stat"><b>${avg(last.map(r => r.mood).filter(x => x != null))}</b>avg mood</div><div class="stat"><b>${rows.filter(r => r.workout && r.workout !== "None" && r.date >= addDays(t, -6)).length}</b>workouts this week</div></div>`;
  }
  if (key === "school") {
    const g = rows.filter(r => r.grade != null).map(r => r.grade);
    extra = `<div class="stats"><div class="stat"><b>${rows.filter(r => r.status !== "Done").length}</b>to do</div><div class="stat"><b>${rows.filter(r => r.status !== "Done" && r.due && r.due >= t && r.due <= addDays(t, 7)).length}</b>due this week</div><div class="stat"><b>${g.length ? (g.reduce((a, b) => a + b, 0) / g.length).toFixed(0) + "%" : "-"}</b>average grade</div></div>`;
  }
  if (key === "goals") {
    extra = `<div class="stats"><div class="stat"><b>${rows.filter(r => r.status === "In progress").length}</b>in progress</div><div class="stat"><b>${rows.filter(r => r.status === "Done").length}</b>done</div></div>`;
  }
  if (key === "money") {
    const m = rows.filter(r => (r.date || "").startsWith(moneyMonth));
    const sum = ty => m.filter(r => r.type === ty).reduce((a, r) => a + (r.amount || 0), 0);
    const cats = {}; m.filter(r => r.type === "Expense").forEach(r => { cats[r.category || "Other"] = (cats[r.category || "Other"] || 0) + (r.amount || 0); });
    const max = Math.max(1, ...Object.values(cats));
    extra = `<div class="row"><button class="btn ghost small" data-money="-1">◀</button><b>${parse(moneyMonth + "-01").toLocaleDateString(undefined, { month: "long", year: "numeric" })}</b><button class="btn ghost small" data-money="1">▶</button></div>
    <div class="stats"><div class="stat"><b>${money(sum("Income"))}</b>income</div><div class="stat"><b>${money(sum("Expense"))}</b>spent</div><div class="stat"><b>${money(sum("Savings"))}</b>saved</div><div class="stat"><b>${money(sum("Income") - sum("Expense") - sum("Savings"))}</b>left over</div></div>
    <div class="card"><h2>Spending by category</h2>${Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([c, v]) => `<div style="margin-bottom:10px"><div class="row between"><span>${esc(c)}</span><b>${money(v)}</b></div><div class="bar"><i style="width:${v / max * 100}%"></i></div></div>`).join("") || '<div class="empty">No spending this month.</div>'}</div>`;
  }
  let body;
  if (key === "career") {
    const stages = ["Wishlist", "Applied", "Interview", "Offer", "Rejected"];
    const all = Store.list("career");
    extra = `<div class="stats">${stages.map(s => `<div class="stat"><b>${all.filter(r => r.data.stage === s).length}</b>${s}</div>`).join("")}</div>
      <div class="row"><button class="btn ${careerView === "board" ? "" : "ghost"} small" data-cview="board">Board</button><button class="btn ${careerView === "list" ? "" : "ghost"} small" data-cview="list">List</button></div>`;
    const due = all.filter(r => r.data.nextDate && r.data.nextDate <= addDays(t, 3) && !["Rejected", "Offer"].includes(r.data.stage));
    if (due.length) extra += `<div class="card soft"><h2>Follow up soon</h2><div class="list">${due.map(r => `<button class="item" data-edit="career|${r.id}"><div class="grow t">${esc(r.data.title)}</div><span class="pill red">${esc(r.data.next || "next step")} · ${niceDate(r.data.nextDate)}</span></button>`).join("")}</div></div>`;
    body = careerView === "board" ? `<div class="board">${stages.map(s => `<div class="col"><h3>${s} <span class="pill">${all.filter(r => r.data.stage === s).length}</span></h3>${all.filter(r => r.data.stage === s).map(r => `<button class="item" data-edit="career|${r.id}"><div class="grow"><div class="t">${esc(r.data.title)}</div><div class="muted small">${esc([r.data.site, r.data.pay, r.data.nextDate && niceDate(r.data.nextDate)].filter(Boolean).join(" · "))}</div></div></button>`).join("")}</div>`).join("")}</div>` : listBody(key);
  } else body = listBody(key);
  return `<div class="head"><h1>${S.icon} ${S.title}</h1><button class="btn" data-add="${key}">+ ${S.add}</button></div>${extra}${body}`;
}

function pageHabits() {
  const t = todayStr(), wk = mondayOf(t), days = [...Array(7)].map((_, i) => addDays(wk, i));
  const habits = Store.list("habit").sort((a, b) => a.data.name.localeCompare(b.data.name));
  const logs = new Set(Store.list("hlog").map(r => r.data.h + "|" + r.data.d));
  return `<div class="head"><h1>✅ Habits</h1><button class="btn" data-add="habit">+ New habit</button></div>
  <div class="card"><div class="week"><div></div>${days.map(d => `<div class="dh">${parse(d).toLocaleDateString(undefined, { weekday: "short" })}<br>${parse(d).getDate()}</div>`).join("")}
  ${habits.map(h => { let n = 0; days.forEach(d => logs.has(h.id + "|" + d) && n++); const pct = Math.min(100, Math.round(n / (h.data.goal || 7) * 100)); return `<div><button class="item" style="min-height:44px;padding:6px 10px" data-edit="habit|${h.id}"><div class="grow"><div class="t">${esc(h.data.name)}</div><div class="bar" style="margin-top:4px"><i style="width:${pct}%"></i></div></div></button></div>${days.map(d => `<button class="check ${logs.has(h.id + "|" + d) ? "on" : ""}" data-habit="${h.id}" data-date="${d}" aria-label="${esc(h.data.name)} ${d}"></button>`).join("")}`; }).join("")}</div>
  ${habits.length ? "" : '<div class="empty">No habits yet.</div>'}</div>`;
}

function pageCalendar() {
  const first = calMonth + "-01", start = mondayOf(first), items = calendarItems();
  const cells = [...Array(42)].map((_, i) => addDays(start, i));
  const by = {}; items.forEach(x => (by[x.date] = by[x.date] || []).push(x));
  const t = todayStr();
  const sel = (by[calSel] || []);
  return `<div class="head"><h1>🗓️ Calendar</h1><button class="btn" data-add="event" data-date="${calSel}">+ Event</button></div>
  <div class="card"><div class="row between" style="margin-bottom:10px"><button class="btn ghost small" data-cal="-1">◀</button><h2>${parse(first).toLocaleDateString(undefined, { month: "long", year: "numeric" })}</h2><button class="btn ghost small" data-cal="1">▶</button></div>
  <div class="cal">${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(d => `<div class="dow">${d}</div>`).join("")}
  ${cells.map(d => `<button class="day ${d.slice(0, 7) !== calMonth ? "other" : ""} ${d === t ? "today" : ""} ${d === calSel ? "sel" : ""}" data-day="${d}"><b>${parse(d).getDate()}</b>${(by[d] || []).slice(0, 3).map(x => `<span class="ev">${esc(x.text)}</span>`).join("")}${(by[d] || []).length ? '<span class="dot"></span>' : ""}</button>`).join("")}</div></div>
  <div class="card"><h2>${niceDate(calSel)}</h2><div class="list">${sel.map(x => `<button class="item" data-open="${x.col}|${x.id}"><div class="grow t">${esc(x.text)}</div></button>`).join("") || '<div class="empty">Nothing planned.</div>'}</div></div>`;
}

function pageSettings() {
  const s = settings(), user = Sync.user, cfg = !!window.FIREBASE_CONFIG;
  let syncHtml;
  if (!cfg) syncHtml = `<p>Sync is not switched on yet. Your entries are saved on this device only. Follow SETUP-GUIDE.md to turn on sync across your phone, tablet and PC.</p>`;
  else if (user) syncHtml = `<p>Signed in as <b>${esc(user.email)}</b>. Everything you log syncs to your other devices.</p><button class="btn ghost" id="signout">Sign out</button>`;
  else syncHtml = `<form id="authform"><div class="field"><label for="em">Email</label><input id="em" type="email" autocomplete="email" required></div><div class="field"><label for="pw">Password (6+ characters)</label><input id="pw" type="password" autocomplete="current-password" required minlength="6"></div><div class="row"><button class="btn" type="submit" data-mode="in">Sign in</button><button class="btn ghost" type="submit" data-mode="up">Create account</button></div><p class="muted small" id="autherr"></p></form>`;
  const hide = k => (s.hidden || []).includes(k);
  return `<div class="head"><h1>⚙️ Settings</h1></div>
  <div class="card"><h2>About you</h2><div class="field"><label for="sname">Your name</label><input id="sname" value="${esc(s.name)}"></div>
    <div class="field"><label for="squote">Banner message</label><input id="squote" value="${esc(s.quote)}"></div>
    <div class="field"><label>Banner photo (optional)</label><input id="sphoto" type="file" accept="image/*"></div>${s.banner ? '<button class="btn ghost small" id="rmphoto">Remove photo</button>' : ""}</div>
  <div class="card"><h2>Look</h2>
    <div class="field"><label for="stheme">Colours</label><select id="stheme"><option value="cocoa" ${s.theme === "cocoa" ? "selected" : ""}>Cocoa and cream</option><option value="burgundy" ${s.theme === "burgundy" ? "selected" : ""}>Burgundy and blush</option><option value="sand" ${s.theme === "sand" ? "selected" : ""}>Warm sand</option></select></div>
    <div class="field"><label for="ssize">Text size</label><select id="ssize"><option value="normal" ${s.size === "normal" ? "selected" : ""}>Normal</option><option value="large" ${s.size === "large" ? "selected" : ""}>Large</option></select></div>
    <div class="field"><label for="sfont">Font</label><select id="sfont"><option value="lexend" ${s.font === "lexend" ? "selected" : ""}>Lexend (easy to read)</option><option value="system" ${s.font === "system" ? "selected" : ""}>Device default</option></select></div></div>
  <div class="card"><h2>Sections to show</h2><div class="list">${SECTIONS.filter(k => !["today", "settings"].includes(k)).map(k => `<label class="item" style="cursor:pointer"><input type="checkbox" data-sec="${k}" ${hide(k) ? "" : "checked"} style="width:26px;height:26px"><span class="grow">${NAV[k][0]} ${NAV[k][1]}</span></label>`).join("")}</div></div>
  <div class="card"><h2>Sync</h2>${syncHtml}</div>
  <div class="card"><h2>Back up your data</h2><p class="muted">Download a copy of everything, or load one back in.</p><div class="row"><button class="btn ghost" id="export">Download backup</button><label class="btn ghost" for="import">Load backup</label><input id="import" type="file" accept="application/json" class="hidden"></div></div>`;
}

// ---------- shell + render ----------
function syncChip() {
  const m = { local: ["💾", "Saved on this device"], signedout: ["🔒", "Sign in to sync"], syncing: ["🔄", "Syncing"], synced: ["☁️", "Synced"], offline: ["📴", "Offline, will sync"], error: ["⚠️", "Sync problem"] }[Sync.status] || ["", ""];
  return `<button class="pill sync" data-go="settings">${m[0]} ${m[1]}</button>`;
}
function render() {
  const s = settings();
  document.body.dataset.theme = s.theme; document.body.dataset.size = s.size; document.body.dataset.font = s.font;
  const vis = SECTIONS.filter(k => !(s.hidden || []).includes(k));
  let content;
  if (page === "today") content = pageToday();
  else if (page === "calendar") content = pageCalendar();
  else if (page === "habits") content = pageHabits();
  else if (page === "settings") content = pageSettings();
  else content = pageSection(page);
  const active = document.activeElement && document.activeElement.id;
  const val = active && document.activeElement.value, selS = active && document.activeElement.selectionStart;
  $("#app").innerHTML = `<div class="shell">
    <div class="banner ${s.banner ? "photo" : ""}" ${s.banner ? `style="background-image:url('${s.banner}')"` : ""}><div class="quote"><div>${esc(s.quote)}<em>Be intentional. Be consistent. Be you.</em></div></div></div>
    <aside class="sidebar"><nav class="nav" aria-label="Sections">${vis.map(k => `<button data-go="${k}" class="${page === k ? "active" : ""}">${NAV[k][0]} ${NAV[k][1]}</button>`).join("")}<div style="padding:8px 6px">${syncChip()}</div></nav></aside>
    <main class="main">${content}</main>
    <nav class="tabbar" aria-label="Sections">${vis.map(k => `<button data-go="${k}" class="${page === k ? "active" : ""}"><span class="ico">${NAV[k][0]}</span>${NAV[k][1]}</button>`).join("")}</nav></div>`;
  bind();
  if (active) { const el = document.getElementById(active); if (el && el.tagName === "INPUT" && el.type !== "file") { el.focus(); try { el.setSelectionRange(selS, selS); } catch { } } }
}
Store.subs.push(() => { if ($("#modal").classList.contains("hidden")) render(); });

function bind() {
  const app = $("#app");
  app.querySelectorAll("[data-go]").forEach(b => b.onclick = () => go(b.dataset.go));
  app.querySelectorAll("[data-add]").forEach(b => b.onclick = () => openForm(b.dataset.add, null, b.dataset.date ? { date: b.dataset.date } : null));
  app.querySelectorAll("[data-edit]").forEach(b => b.onclick = () => { const [k, id] = b.dataset.edit.split("|"); openForm(k, id); });
  app.querySelectorAll("[data-open]").forEach(b => b.onclick = () => { const [k, id] = b.dataset.open.split("|"); openForm(k, id); });
  app.querySelectorAll("[data-habit]").forEach(b => b.onclick = () => {
    const id = `hlog_${b.dataset.habit}_${b.dataset.date}`;
    Store.get(id) ? Store.del(id) : Store.put("hlog", { h: b.dataset.habit, d: b.dataset.date }, id);
  });
  app.querySelectorAll("[data-cview]").forEach(b => b.onclick = () => { careerView = b.dataset.cview; render(); });
  app.querySelectorAll("[data-money]").forEach(b => b.onclick = () => { const d = parse(moneyMonth + "-01"); d.setMonth(d.getMonth() + +b.dataset.money); moneyMonth = iso(d).slice(0, 7); render(); });
  app.querySelectorAll("[data-cal]").forEach(b => b.onclick = () => { const d = parse(calMonth + "-01"); d.setMonth(d.getMonth() + +b.dataset.cal); calMonth = iso(d).slice(0, 7); render(); });
  app.querySelectorAll("[data-day]").forEach(b => b.onclick = () => { calSel = b.dataset.day; render(); });
  if (page === "school" || page === "goals") { /* tap row to edit; status is changed inside the form */ }
  if (page === "today") {
    const t = todayStr();
    $("#focus").onchange = e => saveSettings({ focus: e.target.value });
    $("#reading").onchange = e => saveSettings({ reading: e.target.value });
    $("#readingPct").onchange = e => saveSettings({ readingPct: Math.max(0, Math.min(100, +e.target.value || 0)) });
    $("#taskform").onsubmit = e => { e.preventDefault(); const v = $("#taskin").value.trim(); if (v) { Store.put("task", { text: v, date: t, done: false }); } };
    app.querySelectorAll("[data-task]").forEach(b => b.onclick = () => { const r = Store.get(b.dataset.task); Store.put("task", Object.assign({}, r.data, { done: !r.data.done }), r.id); if (!r.data.done) toast("Nice one 🤍"); });
    app.querySelectorAll("[data-del-task]").forEach(b => b.onclick = () => Store.del(b.dataset.delTask));
    const upsertHealth = patch => { const id = "health_" + t, r = Store.get(id); Store.put("health", Object.assign({ date: t }, r ? r.data : {}, patch), id); };
    app.querySelectorAll(".scale").forEach(sc => sc.querySelectorAll("button").forEach(b => b.onclick = () => upsertHealth({ [sc.dataset.k]: +b.dataset.v })));
    $("#sleep").onchange = e => upsertHealth({ sleep: num(e.target.value) });
  }
  if (page === "settings") {
    const bindVal = (id, key) => { $("#" + id).onchange = e => saveSettings({ [key]: e.target.value }); };
    bindVal("sname", "name"); bindVal("squote", "quote"); bindVal("stheme", "theme"); bindVal("ssize", "size"); bindVal("sfont", "font");
    app.querySelectorAll("[data-sec]").forEach(c => c.onchange = () => { const h = new Set(settings().hidden || []); c.checked ? h.delete(c.dataset.sec) : h.add(c.dataset.sec); saveSettings({ hidden: [...h] }); });
    $("#sphoto").onchange = e => { const f = e.target.files[0]; if (!f) return; const img = new Image(); img.onload = () => { const c = document.createElement("canvas"), sc = Math.min(1, 1000 / img.width); c.width = img.width * sc; c.height = img.height * sc; c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); saveSettings({ banner: c.toDataURL("image/jpeg", .7) }); toast("Photo added"); }; img.src = URL.createObjectURL(f); };
    if ($("#rmphoto")) $("#rmphoto").onclick = () => saveSettings({ banner: "" });
    if ($("#signout")) $("#signout").onclick = () => Sync.auth.signOut();
    if ($("#authform")) {
      let mode = "in"; app.querySelectorAll("#authform button[type=submit]").forEach(b => b.onclick = () => { mode = b.dataset.mode; });
      $("#authform").onsubmit = async e => { e.preventDefault(); const em = $("#em").value, pw = $("#pw").value; try { mode === "up" ? await Sync.auth.createUserWithEmailAndPassword(em, pw) : await Sync.auth.signInWithEmailAndPassword(em, pw); toast("Signed in"); } catch (err) { $("#autherr").textContent = err.message.replace("Firebase: ", ""); } };
    }
    $("#export").onclick = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(Store.items)], { type: "application/json" })); a.download = "life-dashboard-backup-" + todayStr() + ".json"; a.click(); };
    $("#import").onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(tx => { try { const o = JSON.parse(tx); Object.values(o).forEach(r => r && r.id && Store.applyRemote(r)); Object.values(o).forEach(r => r && r.id && Sync.push(Store.items[r.id])); toast("Backup loaded"); } catch { toast("That file didn't work"); } }); };
  }
}

// ---------- start ----------
Store.load();
// starter habits use fixed ids so two devices never create duplicates
if (!localStorage.getItem("life.seeded")) {
  DEFAULT_HABITS.forEach(([k, name, goal]) => { if (!Store.items["habit_" + k]) Store.items["habit_" + k] = { id: "habit_" + k, col: "habit", data: { name, goal }, updated: 1, deleted: false }; });
  Store.save(); localStorage.setItem("life.seeded", "1");
}
render();
Sync.init().then(render);
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => { });
