const $ = (sel) => document.querySelector(sel);

const income1El = $("#income1");
const income2El = $("#income2");

const calcBtn = $("#calcBtn");
const swapBtn = $("#swapBtn");
const resetBtn = $("#resetBtn");

const errEl = $("#error");
const p1PayEl = $("#p1Pay");
const p2PayEl = $("#p2Pay");
const p1ShareEl = $("#p1Share");
const p2ShareEl = $("#p2Share");

const p1PersonalLineEl = $("#p1Personal");
const p2PersonalLineEl = $("#p2Personal");
const p1TotalAllEl = $("#p1TotalAll");
const p2TotalAllEl = $("#p2TotalAll");

const sharedForm = $("#sharedForm");
const sharedNameEl = $("#sharedName");
const sharedCostEl = $("#sharedCost");
const sharedListEl = $("#sharedList");
const sharedTotalEl = $("#sharedTotal");
const clearSharedBtn = $("#clearSharedBtn");

const personalForm = $("#personalForm");
const personalNameEl = $("#personalName");
const personalCostEl = $("#personalCost");
const personalOwnerEl = $("#personalOwner");
const personalListEl = $("#personalList");
const p1PersonalTotalEl = $("#p1PersonalTotal");
const p2PersonalTotalEl = $("#p2PersonalTotal");
const clearPersonalBtn = $("#clearPersonalBtn");

const saveSnapshotBtn = $("#saveSnapshotBtn");
const historyListEl = $("#historyList");
const clearHistoryBtn = $("#clearHistoryBtn");

const installHintEl = $("#installHint");

const LS = {
  incomes: "split:incomes",
  shared: "split:shared",
  personal: "split:personal",
  history: "split:history"
};

function parseMoney(input) {
  const cleaned = String(input ?? "")
    .trim()
    .replace(/\s/g, "")
    .replace(",", ".");
  const v = Number(cleaned);
  return Number.isFinite(v) ? v : NaN;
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

function id() {
  if (crypto?.randomUUID) return crypto.randomUUID();
  return `id_${Math.random().toString(16).slice(2)}_${Date.now()}`;
}

function escapeHTML(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// Data getters/setters
function getShared() { return loadJSON(LS.shared, []); }
function setShared(items) { saveJSON(LS.shared, items); }

function getPersonal() { return loadJSON(LS.personal, []); }
function setPersonal(items) { saveJSON(LS.personal, items); }

function getHistory() { return loadJSON(LS.history, []); }
function setHistory(items) { saveJSON(LS.history, items); }

// Totals
function sharedTotal() {
  return getShared().reduce((sum, x) => sum + (Number(x.cost) || 0), 0);
}

function personalTotals() {
  const items = getPersonal();
  const p1 = items.filter(x => x.owner === "p1").reduce((s, x) => s + (Number(x.cost) || 0), 0);
  const p2 = items.filter(x => x.owner === "p2").reduce((s, x) => s + (Number(x.cost) || 0), 0);
  return { p1, p2 };
}

function readIncomes() {
  const income1 = parseMoney(income1El.value);
  const income2 = parseMoney(income2El.value);
  return { income1, income2 };
}

function validateIncomes({ income1, income2 }) {
  if (!Number.isFinite(income1) || !Number.isFinite(income2)) {
    setError("Fyll i båda lönerna med giltiga siffror.");
    return false;
  }
  if (income1 <= 0 || income2 <= 0) {
    setError("Löner måste vara större än 0.");
    return false;
  }
  return true;
}

function calcShares(income1, income2) {
  const total = income1 + income2;
  return { p1Share: income1 / total, p2Share: income2 / total };
}

// Render
function renderShared() {
  const items = getShared();
  sharedListEl.innerHTML = "";

  if (items.length === 0) {
    const li = document.createElement("li");
    li.className = "listItem";
    li.innerHTML = `<span class="muted">Inga gemensamma kostnader</span><span class="muted right">—</span>`;
    sharedListEl.appendChild(li);
  } else {
    for (const x of items) {
      const li = document.createElement("li");
      li.className = "listItem";

      const left = document.createElement("div");
      left.innerHTML = `<div>${escapeHTML(x.name)}</div><div class="pill">Gemensamt</div>`;

      const cost = document.createElement("div");
      cost.className = "right";
      cost.textContent = formatSEK(x.cost);

      const del = document.createElement("button");
      del.type = "button";
      del.className = "iconBtn";
      del.textContent = "Ta bort";
      del.addEventListener("click", () => {
        setShared(getShared().filter(i => i.id !== x.id));
        calculateAll();
      });

      li.appendChild(left);
      li.appendChild(cost);
      li.appendChild(del);
      sharedListEl.appendChild(li);
    }
  }

  sharedTotalEl.textContent = formatSEK(sharedTotal());
}

function renderPersonal() {
  const items = getPersonal();
  personalListEl.innerHTML = "";

  if (items.length === 0) {
    const li = document.createElement("li");
    li.className = "listItem";
    li.innerHTML = `<span class="muted">Inga personliga tjänster</span><span class="muted right">—</span>`;
    personalListEl.appendChild(li);
  } else {
    for (const x of items) {
      const li = document.createElement("li");
      li.className = "listItem";

      const who = x.owner === "p1" ? "Wilma" : "Robin";
      const left = document.createElement("div");
      left.innerHTML = `<div>${escapeHTML(x.name)}</div><div class="pill">${escapeHTML(who)}</div>`;

      const cost = document.createElement("div");
      cost.className = "right";
      cost.textContent = formatSEK(x.cost);

      const del = document.createElement("button");
      del.type = "button";
      del.className = "iconBtn";
      del.textContent = "Ta bort";
      del.addEventListener("click", () => {
        setPersonal(getPersonal().filter(i => i.id !== x.id));
        calculateAll();
      });

      li.appendChild(left);
      li.appendChild(cost);
      li.appendChild(del);
      personalListEl.appendChild(li);
    }
  }

  const { p1, p2 } = personalTotals();
  p1PersonalTotalEl.textContent = formatSEK(p1);
  p2PersonalTotalEl.textContent = formatSEK(p2);
}

function renderHistory() {
  const items = getHistory();
  historyListEl.innerHTML = "";

  if (items.length === 0) {
    const li = document.createElement("li");
    li.className = "listItem";
    li.innerHTML = `<span class="muted">Ingen historik sparad</span><span class="muted right">—</span>`;
    historyListEl.appendChild(li);
    return;
  }

  for (const h of items) {
    const li = document.createElement("li");
    li.className = "listItem";

    const left = document.createElement("div");
    left.innerHTML = `<div>${escapeHTML(h.label)}</div><div class="pill">${escapeHTML(h.date)}</div>`;

    const mid = document.createElement("div");
    mid.className = "right";
    mid.innerHTML = `
      <div>${formatSEK(h.sharedTotal)}</div>
      <div class="pill">P1: ${formatSEK(h.p1Pay)} • P2: ${formatSEK(h.p2Pay)}</div>
    `;

    const del = document.createElement("button");
    del.type = "button";
    del.className = "iconBtn";
    del.textContent = "Ta bort";
    del.addEventListener("click", () => {
      setHistory(getHistory().filter(x => x.id !== h.id));
      renderHistory();
    });

    li.appendChild(left);
    li.appendChild(mid);
    li.appendChild(del);
    historyListEl.appendChild(li);
  }
}

function renderSplit() {
  setError("");

  const incomes = readIncomes();
  if (!validateIncomes(incomes)) {
    // Visa ändå personliga totals i resultatrutor
    const { p1, p2 } = personalTotals();
    p1PersonalLineEl.textContent = `Personliga tjänster: ${formatSEK(p1)}`;
    p2PersonalLineEl.textContent = `Personliga tjänster: ${formatSEK(p2)}`;
    p1TotalAllEl.textContent = `Totalt inkl. personligt: —`;
    p2TotalAllEl.textContent = `Totalt inkl. personligt: —`;
    return;
  }

  const { income1, income2 } = incomes;
  saveJSON(LS.incomes, { income1, income2 });

  const { p1Share, p2Share } = calcShares(income1, income2);
  const shared = sharedTotal();

  // Split gäller ENDAST gemensamt
  const p1Pay = shared * p1Share;
  const p2Pay = shared * p2Share;

  p1PayEl.textContent = formatSEK(p1Pay);
  p2PayEl.textContent = formatSEK(p2Pay);
  p1ShareEl.textContent = `Andel: ${formatPercent(p1Share)}`;
  p2ShareEl.textContent = `Andel: ${formatPercent(p2Share)}`;

  const { p1, p2 } = personalTotals();
  p1PersonalLineEl.textContent = `Personliga tjänster: ${formatSEK(p1)}`;
  p2PersonalLineEl.textContent = `Personliga tjänster: ${formatSEK(p2)}`;
  p1TotalAllEl.textContent = `Totalt inkl. personligt: ${formatSEK(p1Pay + p1)}`;
  p2TotalAllEl.textContent = `Totalt inkl. personligt: ${formatSEK(p2Pay + p2)}`;
}

function calculateAll() {
  renderShared();
  renderPersonal();
  renderSplit();
}

// Actions
function swapPeople() {
  const a = income1El.value;
  income1El.value = income2El.value;
  income2El.value = a;
  calculateAll();
}

function resetAll() {
  income1El.value = "";
  income2El.value = "";
  p1PayEl.textContent = "—";
  p2PayEl.textContent = "—";
  p1ShareEl.textContent = "—";
  p2ShareEl.textContent = "—";
  p1PersonalLineEl.textContent = "Personliga tjänster: —";
  p2PersonalLineEl.textContent = "Personliga tjänster: —";
  p1TotalAllEl.textContent = "Totalt inkl. personligt: —";
  p2TotalAllEl.textContent = "Totalt inkl. personligt: —";
  setError("");

  localStorage.removeItem(LS.incomes);
  calculateAll();
}

function saveSnapshot() {
  setError("");

  const incomes = readIncomes();
  if (!validateIncomes(incomes)) return;

  const shared = sharedTotal();
  const { income1, income2 } = incomes;
  const { p1Share, p2Share } = calcShares(income1, income2);

  const entry = {
    id: id(),
    date: new Date().toLocaleString("sv-SE"),
    label: "Gemensamt (snapshot)",
    sharedTotal: shared,
    p1Pay: shared * p1Share,
    p2Pay: shared * p2Share
  };

  const items = getHistory();
  items.unshift(entry);
  setHistory(items);
  renderHistory();
}

// Events
calcBtn.addEventListener("click", calculateAll);
swapBtn.addEventListener("click", swapPeople);
resetBtn.addEventListener("click", resetAll);

[income1El, income2El].forEach((el) => {
  el.addEventListener("input", () => {
    // mild auto-update
    renderSplit();
  });
});

sharedForm.addEventListener("submit", (e) => {
  e.preventDefault();
  setError("");

  const name = sharedNameEl.value.trim();
  const cost = parseMoney(sharedCostEl.value);

  if (!name) return setError("Ange namn på gemensam kostnad.");
  if (!Number.isFinite(cost) || cost <= 0) return setError("Ange en giltig kostnad (> 0).");

  const items = getShared();
  items.push({ id: id(), name, cost });
  setShared(items);

  sharedNameEl.value = "";
  sharedCostEl.value = "";
  sharedNameEl.focus();

  calculateAll();
});

personalForm.addEventListener("submit", (e) => {
  e.preventDefault();
  setError("");

  const name = personalNameEl.value.trim();
  const cost = parseMoney(personalCostEl.value);
  const owner = personalOwnerEl.value;

  if (!name) return setError("Ange namn på tjänsten.");
  if (!Number.isFinite(cost) || cost <= 0) return setError("Ange en giltig kostnad (> 0).");
  if (owner !== "p1" && owner !== "p2") return setError("Välj vem som betalar.");

  const items = getPersonal();
  items.push({ id: id(), name, cost, owner });
  setPersonal(items);

  personalNameEl.value = "";
  personalCostEl.value = "";
  personalOwnerEl.value = "p1";
  personalNameEl.focus();

  calculateAll();
});

clearSharedBtn.addEventListener("click", () => {
  setShared([]);
  calculateAll();
});

clearPersonalBtn.addEventListener("click", () => {
  setPersonal([]);
  calculateAll();
});

saveSnapshotBtn.addEventListener("click", saveSnapshot);

clearHistoryBtn.addEventListener("click", () => {
  setHistory([]);
  renderHistory();
});

// PWA
function showUpdateBanner(onUpdate) {
  const bar = document.createElement("div");
  bar.style.position = "fixed";
  bar.style.left = "12px";
  bar.style.right = "12px";
  bar.style.bottom = "12px";
  bar.style.padding = "12px";
  bar.style.borderRadius = "12px";
  bar.style.border = "1px solid #232327";
  bar.style.background = "#121214";
  bar.style.color = "#f2f2f2";
  bar.style.display = "flex";
  bar.style.gap = "10px";
  bar.style.alignItems = "center";
  bar.style.justifyContent = "space-between";
  bar.style.zIndex = "9999";

  const text = document.createElement("div");
  text.textContent = "Ny version tillgänglig.";

  const btn = document.createElement("button");
  btn.textContent = "Uppdatera";
  btn.style.border = "1px solid #232327";
  btn.style.background = "#4f8cff";
  btn.style.color = "#0b0b0c";
  btn.style.padding = "10px 12px";
  btn.style.borderRadius = "12px";
  btn.style.fontWeight = "650";
  btn.style.cursor = "pointer";

  btn.addEventListener("click", onUpdate);

  bar.appendChild(text);
  bar.appendChild(btn);
  document.body.appendChild(bar);
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    try {
      const reg = await navigator.serviceWorker.register("./sw.js");

      // Om en ny SW finns i "waiting" direkt
      if (reg.waiting) {
        showUpdateBanner(() => {
          reg.waiting.postMessage({ type: "SKIP_WAITING" });
        });
      }

      // Om en ny SW installeras senare
      reg.addEventListener("updatefound", () => {
        const newWorker = reg.installing;
        if (!newWorker) return;

        newWorker.addEventListener("statechange", () => {
          if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
            showUpdateBanner(() => {
              newWorker.postMessage({ type: "SKIP_WAITING" });
            });
          }
        });
      });

      // När SW tar över: ladda om så nya filer används direkt
      let refreshing = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (refreshing) return;
        refreshing = true;
        window.location.reload();
      });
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
(function init() {
  const incomes = loadJSON(LS.incomes, null);
  if (incomes) {
    income1El.value = String(incomes.income1 ?? "");
    income2El.value = String(incomes.income2 ?? "");
  }

  renderShared();
  renderPersonal();
  renderHistory();
  renderSplit();
})();