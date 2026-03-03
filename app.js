const $ = (sel) => document.querySelector(sel);

const income1El = $("#income1");
const income2El = $("#income2");
const expenseEl = $("#expense");

const calcBtn = $("#calcBtn");
const swapBtn = $("#swapBtn");
const resetBtn = $("#resetBtn");

const errEl = $("#error");
const p1PayEl = $("#p1Pay");
const p2PayEl = $("#p2Pay");
const p1ShareEl = $("#p1Share");
const p2ShareEl = $("#p2Share");

const servicesListEl = $("#servicesList");
const servicesTotalEl = $("#servicesTotal");
const grandTotalEl = $("#grandTotal");

const serviceForm = $("#serviceForm");
const serviceNameEl = $("#serviceName");
const serviceCostEl = $("#serviceCost");

const saveSnapshotBtn = $("#saveSnapshotBtn");
const clearServicesBtn = $("#clearServicesBtn");
const historyListEl = $("#historyList");
const clearHistoryBtn = $("#clearHistoryBtn");

const installHintEl = $("#installHint");

const LS_KEYS = {
  last: "split:last",
  services: "split:services",
  history: "split:history"
};

function parseMoney(input) {
  const cleaned = String(input ?? "")
    .trim()
    .replace(/\s/g, "")
    .replace(",", ".");
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : NaN;
}

function formatSEK(n) {
  return new Intl.NumberFormat("sv-SE", {
    style: "currency",
    currency: "SEK",
    maximumFractionDigits: 0
  }).format(n);
}

function formatPercent(n) {
  return new Intl.NumberFormat("sv-SE", {
    style: "percent",
    maximumFractionDigits: 1
  }).format(n);
}

function setError(msg) {
  errEl.textContent = msg || "";
}

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function saveJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getServices() {
  return loadJSON(LS_KEYS.services, []);
}

function setServices(services) {
  saveJSON(LS_KEYS.services, services);
}

function getHistory() {
  return loadJSON(LS_KEYS.history, []);
}

function setHistory(history) {
  saveJSON(LS_KEYS.history, history);
}

function getInputs() {
  const income1 = parseMoney(income1El.value);
  const income2 = parseMoney(income2El.value);
  const expenseRaw = expenseEl.value.trim();
  const expense = expenseRaw ? parseMoney(expenseRaw) : 0;

  return { income1, income2, expense };
}

function validateForSplit({ income1, income2, expense }) {
  if (!Number.isFinite(income1) || !Number.isFinite(income2)) {
    setError("Fyll i båda lönerna med giltiga siffror.");
    return false;
  }
  if (income1 <= 0 || income2 <= 0) {
    setError("Löner måste vara större än 0.");
    return false;
  }
  if (!Number.isFinite(expense) || expense < 0) {
    setError("Engångsutgift måste vara en giltig siffra (0 eller mer).");
    return false;
  }
  return true;
}

function calcShares(income1, income2) {
  const totalIncome = income1 + income2;
  return {
    p1Share: income1 / totalIncome,
    p2Share: income2 / totalIncome
  };
}

function calcTotals() {
  const services = getServices();
  const servicesTotal = services.reduce((sum, s) => sum + (Number(s.cost) || 0), 0);

  const { income1, income2, expense } = getInputs();
  const valid = validateForSplit({ income1, income2, expense });

  const grandTotal = servicesTotal + (Number(expense) || 0);

  return {
    valid,
    income1,
    income2,
    expense,
    services,
    servicesTotal,
    grandTotal
  };
}

function renderServices() {
  const { servicesTotal, grandTotal, services } = calcTotals();

  servicesTotalEl.textContent = formatSEK(servicesTotal);
  grandTotalEl.textContent = formatSEK(grandTotal);

  servicesListEl.innerHTML = "";

  if (services.length === 0) {
    const li = document.createElement("li");
    li.className = "listItem";
    li.innerHTML = `<span class="muted">Inga tjänster ännu</span><span class="muted right">—</span>`;
    servicesListEl.appendChild(li);
    return;
  }

  for (const s of services) {
    const li = document.createElement("li");
    li.className = "listItem";

    const left = document.createElement("div");
    left.innerHTML = `<div>${escapeHTML(s.name)}</div><div class="pill">Månad</div>`;

    const cost = document.createElement("div");
    cost.className = "right";
    cost.textContent = formatSEK(s.cost);

    const del = document.createElement("button");
    del.type = "button";
    del.className = "iconBtn";
    del.textContent = "Ta bort";
    del.addEventListener("click", () => removeService(s.id));

    li.appendChild(left);
    li.appendChild(cost);
    li.appendChild(del);

    servicesListEl.appendChild(li);
  }
}

function renderHistory() {
  const history = getHistory();
  historyListEl.innerHTML = "";

  if (history.length === 0) {
    const li = document.createElement("li");
    li.className = "listItem";
    li.innerHTML = `<span class="muted">Ingen historik sparad</span><span class="muted right">—</span>`;
    historyListEl.appendChild(li);
    return;
  }

  for (const h of history) {
    const li = document.createElement("li");
    li.className = "listItem";

    const left = document.createElement("div");
    left.innerHTML = `<div>${escapeHTML(h.label)}</div><div class="pill">${escapeHTML(h.date)}</div>`;

    const mid = document.createElement("div");
    mid.className = "right";
    mid.innerHTML = `
      <div>${formatSEK(h.total)}</div>
      <div class="pill">P1: ${formatSEK(h.p1Pay)} • P2: ${formatSEK(h.p2Pay)}</div>
    `;

    const del = document.createElement("button");
    del.type = "button";
    del.className = "iconBtn";
    del.textContent = "Ta bort";
    del.addEventListener("click", () => removeHistory(h.id));

    li.appendChild(left);
    li.appendChild(mid);
    li.appendChild(del);

    historyListEl.appendChild(li);
  }
}

function renderSplit() {
  setError("");

  const { valid, income1, income2, grandTotal } = calcTotals();
  if (!valid) return;

  const { p1Share, p2Share } = calcShares(income1, income2);

  const p1Pay = grandTotal * p1Share;
  const p2Pay = grandTotal * p2Share;

  p1PayEl.textContent = formatSEK(p1Pay);
  p2PayEl.textContent = formatSEK(p2Pay);
  p1ShareEl.textContent = `Andel: ${formatPercent(p1Share)}`;
  p2ShareEl.textContent = `Andel: ${formatPercent(p2Share)}`;

  saveJSON(LS_KEYS.last, { income1, income2, expense: parseMoney(expenseEl.value) || 0 });
}

function calculateAll() {
  renderServices();
  renderSplit();
}

function addService(name, cost) {
  const services = getServices();
  services.push({
    id: cryptoId(),
    name,
    cost
  });
  setServices(services);
  calculateAll();
}

function removeService(id) {
  const services = getServices().filter((s) => s.id !== id);
  setServices(services);
  calculateAll();
}

function clearServices() {
  setServices([]);
  calculateAll();
}

function saveSnapshot() {
  setError("");

  const { valid, income1, income2, grandTotal, servicesTotal, expense } = calcTotals();
  if (!valid) return;

  const { p1Share, p2Share } = calcShares(income1, income2);

  const entry = {
    id: cryptoId(),
    date: new Date().toLocaleString("sv-SE"),
    label: `Snapshot (tjänster: ${formatSEK(servicesTotal)} + engång: ${formatSEK(expense)})`,
    total: round2(grandTotal),
    p1Pay: round2(grandTotal * p1Share),
    p2Pay: round2(grandTotal * p2Share)
  };

  const history = getHistory();
  history.unshift(entry);
  setHistory(history);
  renderHistory();
}

function removeHistory(id) {
  const history = getHistory().filter((h) => h.id !== id);
  setHistory(history);
  renderHistory();
}

function clearHistory() {
  setHistory([]);
  renderHistory();
}

function swapPeople() {
  const a = income1El.value;
  income1El.value = income2El.value;
  income2El.value = a;
  calculateAll();
}

function resetAll() {
  income1El.value = "";
  income2El.value = "";
  expenseEl.value = "";
  p1PayEl.textContent = "—";
  p2PayEl.textContent = "—";
  p1ShareEl.textContent = "—";
  p2ShareEl.textContent = "—";
  setError("");

  localStorage.removeItem(LS_KEYS.last);
  calculateAll();
}

function loadLast() {
  const last = loadJSON(LS_KEYS.last, null);
  if (!last) return;

  income1El.value = String(last.income1 ?? "");
  income2El.value = String(last.income2 ?? "");
  expenseEl.value = String(last.expense ?? "");
}

function escapeHTML(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function cryptoId() {
  if (crypto?.randomUUID) return crypto.randomUUID();
  return `id_${Math.random().toString(16).slice(2)}_${Date.now()}`;
}

// Events
calcBtn.addEventListener("click", calculateAll);
swapBtn.addEventListener("click", swapPeople);
resetBtn.addEventListener("click", resetAll);

[income1El, income2El, expenseEl].forEach((el) => {
  el.addEventListener("keydown", (e) => {
    if (e.key === "Enter") calculateAll();
  });
});

serviceForm.addEventListener("submit", (e) => {
  e.preventDefault();
  setError("");

  const name = serviceNameEl.value.trim();
  const cost = parseMoney(serviceCostEl.value);

  if (!name) {
    setError("Ange namn på tjänsten.");
    return;
  }
  if (!Number.isFinite(cost) || cost <= 0) {
    setError("Ange en giltig kostnad (större än 0).");
    return;
  }

  addService(name, cost);
  serviceNameEl.value = "";
  serviceCostEl.value = "";
  serviceNameEl.focus();
});

saveSnapshotBtn.addEventListener("click", saveSnapshot);
clearServicesBtn.addEventListener("click", clearServices);
clearHistoryBtn.addEventListener("click", clearHistory);

// PWA
if ("serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    try {
      await navigator.serviceWorker.register("./sw.js");
    } catch {
      // ignore
    }
  });
}

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installHintEl.textContent = "Tips: Du kan installera appen från webbläsarens meny.";
});

// Init
loadLast();
renderServices();
renderHistory();
renderSplit();