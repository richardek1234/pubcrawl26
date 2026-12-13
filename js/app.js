/*
 * Pubcrawl – logika stránky
 *
 * Tok:  heslo → načítanie dát teamu → (ak team ešte nemá názov) zadanie názvu → potvrdenie → hlavný panel
 * Kým niekto názov nepotvrdí, nič sa neukladá – nikto teda nemôže "zablokovať" ostatných.
 * Keď ho potvrdí jeden, všetci ostatní na kroku s názvom idú rovno do hlavného panela.
 *
 * Dáta teamu (postup aj názov) sa ukladajú cez js/store.js (Firebase alebo localStorage).
 */
(function () {
"use strict";

const CONFIG = window.PUBCRAWL;
const SESSION_KEY = `pubcrawl.${CONFIG.eventId}.session`;
const TAB_KEY = `pubcrawl.${CONFIG.eventId}.tab`;
const NAME_MAX = 40;

const $ = (sel) => document.querySelector(sel);

const state = {
  team: null,        // team z configu (podľa hesla)
  key: null,         // kľúč dokumentu (z hesla)
  store: null,
  loaded: false,
  counts: {},
  teamName: "",
  filter: "all",
  justDone: null,    // id úlohy, ktorá sa práve odškrtla (animácia)
  pendingName: "",   // názov čakajúci na potvrdenie (prvé zadanie)
  savingName: false,
  published: "",         // naposledy zverejnené "meno|body" (aby sa nezapisovalo zbytočne)
  rolls: {},             // posledný hod kockou pri úlohe (len v tomto zariadení)
  resetToken: undefined, // aktuálny reset kód zo servera (undefined = ešte nevieme)
};

// ---------- Session (prihlásenie zapamätané v zariadení) ----------
function readSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}

// session je neplatná, ak bol medzitým spravený reset eventu
const sessionOutdated = (s) => state.resetToken != null && s.resetToken !== state.resetToken;

// počkáme na reset kód zo servera (najviac 4 s, potom ideme ďalej bez neho)
let resolveResetReady;
const resetReady = Promise.race([
  new Promise((res) => (resolveResetReady = res)),
  new Promise((res) => setTimeout(res, 4000)),
]);

function onResetToken(token) {
  const first = state.resetToken === undefined;
  state.resetToken = token;
  resolveResetReady();
  if (first || token == null) return;
  const s = readSession();
  if (s && sessionOutdated(s)) {
    logout();
    toast("Event bol resetnutý. Prihlás sa znova.");
  }
}

// ---------- Pomocné ----------
function escapeHtml(str) {
  return String(str ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

function pointsWord(n) {
  if (n === 1) return "bod";
  if (n >= 2 && n <= 4) return "body";
  return "bodov";
}

function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove("show"), 2600);
}

function shake(el) {
  el.classList.remove("shake");
  void el.offsetWidth;
  el.classList.add("shake");
}

const cleanName = (s) => String(s).replace(/\s+/g, " ").trim();

function validateName(raw) {
  const name = cleanName(raw);
  if (!name) return { error: "Zadaj meno teamu." };
  if (name.length > NAME_MAX) return { error: `Najviac ${NAME_MAX} znakov.` };
  return { name };
}

// ---------- Dáta ----------
function tasksForTeam(team) {
  if (!Array.isArray(team.tasks)) return CONFIG.tasks;
  return CONFIG.tasks.filter((t) => team.tasks.includes(t.id));
}

function cappedCount(task) {
  const c = Math.max(0, state.counts[task.id] || 0);
  if (task.type === "once") return Math.min(c, 1);
  return task.max ? Math.min(c, task.max) : c;
}

// bonus k úlohe (napr. "+1 b. ak to bol Andrii") – ukladá sa pod kľúčom "<id>-bonus"
const bonusKey = (task) => `${task.id}-bonus`;
function bonusCount(task) {
  if (!task.bonus) return 0;
  const c = Math.max(0, state.counts[bonusKey(task)] || 0);
  const max = task.bonus.max === undefined ? 1 : task.bonus.max; // null = bez limitu
  return max === null ? c : Math.min(c, max);
}
const isPenalty = (task) => task.points < 0;
const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : "0");

const taskScore = (task) => cappedCount(task) * task.points + bonusCount(task) * (task.bonus ? task.bonus.points : 0);
const tasks = () => tasksForTeam(state.team);
// skóre nejde pod nulu (tresty ho môžu stiahnuť najviac na 0)
const totalScore = () => Math.max(0, tasks().reduce((sum, t) => sum + taskScore(t), 0));

function isDone(task) {
  const c = cappedCount(task);
  if (task.type === "repeat") return task.max ? c >= task.max : false;
  return c > 0;
}

// sekcie v poradí, v akom sú v configu
function groupBySection(list) {
  const groups = [];
  for (const t of list) {
    const name = t.section || "";
    let g = groups.find((x) => x.name === name);
    if (!g) groups.push((g = { name, tasks: [] }));
    g.tasks.push(t);
  }
  return groups;
}


// ---------- Obrazovky ----------
function currentLoginStep() {
  const el = document.querySelector("[data-login-step]:not([hidden])");
  return el ? el.dataset.loginStep : null;
}

function showLoginStep(step) {
  $("#team-view").hidden = true;
  $("#login-view").hidden = false;
  document.querySelectorAll("[data-login-step]").forEach((el) => (el.hidden = el.dataset.loginStep !== step));
  document.querySelectorAll("#login-view .error").forEach((el) => (el.textContent = ""));
  if (step === "password") $("#password").focus();
  if (step === "name") $("#first-name-input").focus();
}

function showApp() {
  $("#login-view").hidden = true;
  $("#team-view").hidden = false;
  render();
  startScores();
  // pri prvom vstupe Mapa, potom posledná otvorená sekcia
  showTab(localStorage.getItem(TAB_KEY) || "map");
}

function showTab(tab) {
  localStorage.setItem(TAB_KEY, tab);
  document.querySelectorAll(".tab").forEach((b) => {
    const active = b.dataset.tab === tab;
    b.classList.toggle("active", active);
    b.setAttribute("aria-selected", active);
  });
  $("#tab-map").hidden = tab !== "map";
  $("#tab-tasks").hidden = tab !== "tasks";
  if (tab === "map") window.TeamMap.show(state.team);
}

// ---------- Prihlásenie ----------
async function login(password) {
  const [hash, key] = await Promise.all([window.hashPassword(password), window.progressKey(password)]);
  const team = CONFIG.teams.find((t) => t.passwordHash === hash);
  return team ? { team, key } : null;
}

async function enterTeam(team, key) {
  Object.assign(state, { team, key, loaded: false, counts: {}, teamName: "" });
  localStorage.setItem(SESSION_KEY, JSON.stringify({ teamId: team.id, key, resetToken: state.resetToken ?? null }));
  showLoginStep("loading");

  try {
    state.store = await window.openStore({ eventId: CONFIG.eventId, teamId: team.id, key, onChange: onRemoteChange });
  } catch (err) {
    console.error(err);
    showLoginStep("password");
    $("#login-error").textContent = "Nepodarilo sa pripojiť k serveru. Skús to znova.";
  }
}

function logout() {
  state.store?.close();
  Object.assign(state, { store: null, team: null, key: null, loaded: false });
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(TAB_KEY);
  window.TeamMap.reset();
  stopScores();
  state.published = "";
  if ($("#name-dialog").open) $("#name-dialog").close();
  $("#password").value = "";
  $("#first-name-input").value = "";
  showLoginStep("password");
}

function onRemoteChange(data, meta = {}) {
  if (meta.error) {
    if (state.loaded) setStatus("Chyba spojenia so serverom", true);
    else {
      showLoginStep("password");
      $("#login-error").textContent = "Nepodarilo sa pripojiť k serveru. Skús to znova.";
    }
    return;
  }

  const prevName = state.teamName;
  state.counts = data.counts;
  state.teamName = data.teamName;
  state.loaded = true;

  if (!state.teamName) {
    // team ešte nemá názov (alebo bol event resetnutý) → krok s názvom
    if (!["name", "confirm"].includes(currentLoginStep()) || !$("#team-view").hidden) {
      if ($("#name-dialog").open) $("#name-dialog").close();
      showLoginStep("name");
    }
  } else if ($("#team-view").hidden) {
    // názov existuje → do hlavného panela
    const wasNaming = ["name", "confirm"].includes(currentLoginStep());
    showApp();
    if (wasNaming && !state.savingName) toast(`Váš team už má názov: „${state.teamName}“`);
  } else {
    if (prevName && prevName !== state.teamName && !state.savingName) {
      toast(`Názov teamu zmenený na „${state.teamName}“`);
    }
    render();
  }

  publishScore();

  if (meta.mode === "local") setStatus("Uložené len v tomto zariadení");
  else if (meta.pending) setStatus("Ukladám…");
  else if (meta.offline) setStatus("Offline – uloží sa po pripojení");
  else setStatus("Synchronizované");
}

function setStatus(text, isError = false) {
  const el = $("#sync-status");
  el.textContent = text;
  el.classList.toggle("error", isError);
}

// ---------- Prvé zadanie názvu ----------
async function confirmFirstName() {
  const btn = $("#first-confirm-ok");
  btn.disabled = true;
  state.savingName = true;
  try {
    const res = await state.store.setTeamName(state.pendingName, { ifEmpty: true });
    if (!res.ok) toast(`Váš team už má názov: „${res.existing}“`);
    showApp();
  } catch (err) {
    console.error(err);
    $("#first-confirm-error").textContent = "Nepodarilo sa uložiť. Skontroluj pripojenie a skús znova.";
  } finally {
    state.savingName = false;
    btn.disabled = false;
  }
}

// ---------- Zmena názvu (dialóg v hlavnom paneli, jeden krok) ----------
function openEditDialog() {
  $("#name-input").value = state.teamName;
  $("#name-error").textContent = "";
  $("#name-dialog").showModal();
  $("#name-input").focus();
}

async function saveEditName(name) {
  const btn = $("#name-save");
  btn.disabled = true;
  state.savingName = true;
  try {
    await state.store.setTeamName(name);
    $("#name-dialog").close();
    toast("Meno teamu zmenené");
  } catch (err) {
    console.error(err);
    $("#name-error").textContent = "Nepodarilo sa uložiť. Skontroluj pripojenie a skús znova.";
  } finally {
    state.savingName = false;
    btn.disabled = false;
    render();
  }
}

// ---------- Body ostatných teamov ----------
const SCORES_REFRESH_MS = 60 * 1000;
let scoresTimer = null;

function publishScore() {
  if (!state.store || !state.teamName) return;
  const score = totalScore();
  const sig = `${state.teamName}|${score}`;
  if (sig === state.published) return;
  state.published = sig;
  state.store.publishScore(state.teamName, score);
}

async function refreshScores() {
  if (!state.team) return;
  try {
    const all = await window.fetchScores(CONFIG.eventId);
    const others = all
      .filter((t) => t.teamId !== state.team.id && t.name)
      .sort((a, b) => b.score - a.score);
    $("#others").innerHTML = others
      .map((t) => `<div class="other"><span class="other-name">${escapeHtml(t.name)}</span><b>${t.score}</b></div>`)
      .join("");
  } catch (err) {
    console.warn("Body ostatných teamov:", err);
  }
}

function startScores() {
  stopScores();
  refreshScores();
  scoresTimer = setInterval(refreshScores, SCORES_REFRESH_MS);
}

function stopScores() {
  clearInterval(scoresTimer);
  scoresTimer = null;
  $("#others").innerHTML = "";
}

// ---------- Vykreslenie ----------
const CHECK_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;

function bonusHtml(task) {
  const b = task.bonus;
  if (!b) return "";
  const c = bonusCount(task);
  const max = b.max === undefined ? 1 : b.max;
  const label = `${escapeHtml(b.label)} <b>${signed(b.points)}</b>`;
  if (max === 1) {
    const disabled = task.type === "once" && cappedCount(task) === 0;
    return `<button class="bonus ${c ? "on" : ""}" data-action="bonus-toggle" aria-pressed="${!!c}" ${disabled ? "disabled" : ""}>Bonus: ${label}</button>`;
  }
  return `
    <div class="bonus bonus-repeat ${c ? "on" : ""}">
      <span>Bonus: ${label}${max ? ` (max ${max}×)` : ""}</span>
      <span class="mini-stepper">
        <button data-action="bonus-dec" aria-label="Odobrať bonus" ${c === 0 ? "disabled" : ""}>−</button>
        <span class="count">${c}</span>
        <button data-action="bonus-inc" aria-label="Pridať bonus" ${max && c >= max ? "disabled" : ""}>+</button>
      </span>
    </div>`;
}

function diceHtml(task) {
  if (!task.dice) return "";
  const r = state.rolls[task.id];
  return `
    <div class="dice">
      <button class="dice-btn" data-action="roll">Roll</button>
      <span class="dice-result ${r ? "show" : ""}" aria-live="polite">${r || ""}</span>
    </div>`;
}

function taskHtml(task) {
  const count = cappedCount(task);
  const done = isDone(task);
  const id = escapeHtml(task.id);
  const just = state.justDone === task.id ? "just" : "";
  const penalty = isPenalty(task) ? "penalty" : "";
  const desc = task.description ? `<div class="task-desc">${escapeHtml(task.description)}</div>` : "";
  const extras = bonusHtml(task) + diceHtml(task);

  if (task.type === "repeat") {
    const meta = [
      `${signed(task.points)} b. za každé`,
      task.max && `max ${task.max}×`,
      taskScore(task) !== 0 && `spolu <b>${signed(taskScore(task))} b.</b>`,
    ].filter(Boolean).join(" · ");
    return `
      <li class="task repeat ${penalty} ${done ? "done" : ""} ${count > 0 ? "started" : ""}" data-id="${id}">
        <span class="repeat-icon" aria-hidden="true">${penalty ? "!" : "↻"}</span>
        <div class="task-body">
          <div class="task-title">${escapeHtml(task.title)}</div>
          ${desc}
          <div class="task-meta">${meta}</div>
          ${extras}
        </div>
        <div class="stepper">
          <button class="minus" data-action="dec" aria-label="Odobrať" ${count === 0 ? "disabled" : ""}>−</button>
          <span class="count">${count}</span>
          <button class="plus" data-action="inc" aria-label="Pridať" ${done ? "disabled" : ""}>+</button>
        </div>
      </li>`;
  }

  return `
    <li class="task once ${penalty} ${done ? "done" : ""} ${just}" data-id="${id}">
      <button class="check" data-action="toggle" aria-pressed="${done}" aria-label="Splnené">${CHECK_SVG}</button>
      <div class="task-body">
        <div class="task-title">${escapeHtml(task.title)}</div>
        ${desc}
        ${extras}
      </div>
      <div class="pts">${signed(task.points)}</div>
    </li>`;
}

function render() {
  if (!state.team || $("#team-view").hidden) return;

  $("#team-name").textContent = state.teamName;

  const score = totalScore();
  $("#score").textContent = score;
  $("#score-unit").textContent = pointsWord(score);
  const all = tasks();

  const list = all.filter((t) =>
    state.filter === "done" ? cappedCount(t) > 0 || bonusCount(t) > 0
      : state.filter === "todo" ? !isDone(t) && !isPenalty(t)
      : true
  );
  $("#task-list").innerHTML = list.length
    ? groupBySection(list)
        .map((g) => (g.name ? `<li class="section-head">${escapeHtml(g.name)}</li>` : "") + g.tasks.map(taskHtml).join(""))
        .join("")
    : `<li class="empty">${state.filter === "done" ? "Zatiaľ nič hotové." : "Všetko hotové. Na zdravie! 🍻"}</li>`;
  state.justDone = null;
}

function changeTask(task, action) {
  if (!state.store || !state.teamName) return;
  const count = cappedCount(task);
  if (action === "roll") {
    state.rolls[task.id] = 1 + Math.floor(Math.random() * task.dice);
    render();
    return;
  }
  if (action === "bonus-toggle") {
    state.store.set(bonusKey(task), bonusCount(task) > 0 ? 0 : 1);
  } else if (action === "bonus-inc") {
    const max = task.bonus.max === undefined ? 1 : task.bonus.max;
    if (!(max && bonusCount(task) >= max)) state.store.add(bonusKey(task), 1);
  } else if (action === "bonus-dec") {
    if (bonusCount(task) > 0) state.store.add(bonusKey(task), -1);
  } else if (action === "toggle") {
    if (count === 0) state.justDone = task.id;
    state.store.set(task.id, count > 0 ? 0 : 1);
    // odškrtnutie úlohy zruší aj jej bonus
    if (count > 0 && bonusCount(task) > 0) state.store.set(bonusKey(task), 0);
  } else if (action === "inc") {
    if (!(task.max && count >= task.max)) state.store.add(task.id, 1);
  } else if (action === "dec") {
    if (count > 0) state.store.add(task.id, -1);
  }
  if (navigator.vibrate) navigator.vibrate(15);
}

// ---------- Udalosti ----------
function bindEvents() {
  // krok 1: heslo
  $("#login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = $("#password");
    $("#login-error").textContent = "";
    const result = await login(input.value);
    if (result) {
      await resetReady;
      enterTeam(result.team, result.key);
    } else {
      $("#login-error").textContent = "Nesprávne heslo.";
      shake($("#login-form"));
      input.select();
    }
  });

  // krok 2: meno teamu
  $("#first-name-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const { name, error } = validateName($("#first-name-input").value);
    if (error) {
      $("#first-name-error").textContent = error;
      return;
    }
    state.pendingName = name;
    $("#first-confirm-name").textContent = name;
    showLoginStep("confirm");
  });

  // krok 3: potvrdenie
  $("#first-confirm-back").addEventListener("click", () => showLoginStep("name"));
  $("#first-confirm-ok").addEventListener("click", confirmFirstName);

  // hlavný panel
  $("#logout").addEventListener("click", logout);
  $("#edit-name").addEventListener("click", openEditDialog);

  // dialóg na zmenu názvu
  $("#name-cancel").addEventListener("click", () => $("#name-dialog").close());
  $("#name-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const { name, error } = validateName($("#name-input").value);
    if (error) {
      $("#name-error").textContent = error;
      return;
    }
    if (name === state.teamName) $("#name-dialog").close();
    else saveEditName(name);
  });

  // menu sekcií
  document.querySelector(".tabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".tab");
    if (btn) showTab(btn.dataset.tab);
  });

  document.querySelector(".segmented").addEventListener("click", (e) => {
    const btn = e.target.closest(".seg");
    if (!btn) return;
    document.querySelectorAll(".seg").forEach((b) => b.classList.toggle("active", b === btn));
    state.filter = btn.dataset.filter;
    render();
  });

  $("#task-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const task = tasks().find((t) => t.id === btn.closest(".task").dataset.id);
    if (task) changeTask(task, btn.dataset.action);
  });
}

// ---------- Štart ----------
async function init() {
  document.querySelectorAll('[data-bind="eventName"]').forEach((el) => (el.textContent = CONFIG.eventName));
  $("#rules-list").innerHTML = (CONFIG.rules || []).map((r) => `<li>${escapeHtml(r)}</li>`).join("");
  document.title = CONFIG.eventName;

  bindEvents();
  window.watchReset(onResetToken);

  const saved = readSession();
  const team = saved && CONFIG.teams.find((t) => t.id === saved.teamId);
  if (!team || !saved.key) {
    showLoginStep("password");
    return;
  }
  showLoginStep("loading");
  await resetReady;
  if (sessionOutdated(saved)) {
    localStorage.removeItem(SESSION_KEY);
    showLoginStep("password");
    return;
  }
  enterTeam(team, saved.key);
}

init();
})();
