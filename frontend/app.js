// Cloud Fun Facts — capsule machine logic (v2).
// Talks to the Lambda API (see config.js). If no API is configured or a
// request fails, it falls back to built-in demo facts so the page always
// works. Capsules come in three rarities: common, aurora (rare), golden.

const DEMO_FACTS = [
  "S3 was one of the very first AWS services, launched in March 2006 — before the first iPhone existed.",
  "A Lambda function can run for a maximum of 15 minutes. Plenty of time to change the world, or at least send an email.",
  "DynamoDB can handle more than 10 trillion requests in a single day at peak. That is a lot of button clicks.",
  "Serverless does not mean there are no servers. It means you never have to think about them.",
  "Your S3 bucket name is one of a kind — bucket names are globally unique across all of AWS.",
  "Lambda bills in milliseconds — a tiny function can cost less than the electricity used to read this fact.",
  "S3 stores data with 99.999999999% durability — eleven nines. You would need spectacularly bad luck to lose an object.",
  "The first thing many engineers deploy is a Hello World Lambda. The second is the same Lambda, but with logging."
];

const RARE_FACTS = [
  "🌀 Aurora fact: Lambda's execution environments are reused between invocations — that's why keeping code outside the handler makes your function feel faster. It's called a warm start.",
  "🌀 Aurora fact: S3 didn't always read your latest write instantly. Strong read-after-write consistency only arrived in December 2020 — before that, uploads could briefly play hide and seek.",
  "🌀 Aurora fact: DynamoDB's original 2012 design paper roots trace back to Amazon's shopping cart — the store that could never go down inspired a database that almost never does."
];

const GOLDEN_FACTS = [
  "✨ Golden fact: 'The cloud' got its name from network diagrams, where engineers drew the internet as a fluffy cloud shape. Decades later, the fluff runs most of the internet.",
  "✨ Golden fact: some AWS data centers are so large that walking every aisle inside would take longer than running a marathon.",
  "✨ Golden fact: the first thing ever stored on S3 was a screenshot of the team's whiteboard. Even cloud history starts with a photo of a plan."
];

const TOTAL_FACTS = 24;

const MODE_META = {
  basic: { tag: "🎈 Classic", label: "Lambda + API Gateway" },
  db: { tag: "🗄️ From the Vault", label: "DynamoDB + Lambda" },
  witty: { tag: "🤖 Witty AI", label: "Bedrock remix" }
};

const CAPSULE_COLORS = ["#ff6b6b", "#38bdf8", "#4ade80", "#ffd23f", "#ff6b9d", "#a78bfa", "#ff7847", "#2dd4bf"];

const store = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }
};

let mode = "basic";
let spinning = false;
let pendingFact = null;
let collection = store.get("cff-collection", []); // [{text, rarity, color, tag, source}]

const machine = document.getElementById("machine");
const dome = document.getElementById("dome");
const knobRing = document.getElementById("knobRing");
const spinBtn = document.getElementById("spinBtn");
const capsule = document.getElementById("capsule");
const trayHint = document.getElementById("trayHint");
const factCard = document.getElementById("factCard");
const factTag = document.getElementById("factTag");
const factText = document.getElementById("factText");
const factSource = document.getElementById("factSource");
const copyBtn = document.getElementById("copyBtn");
const toast = document.getElementById("toast");
const shelf = document.getElementById("shelf");

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2800);
}

function rollRarity() {
  const r = Math.random();
  if (r < 0.06) return "golden";
  if (r < 0.20) return "rare";
  return "common";
}

async function fetchApiFact() {
  const api = (window.FUN_FACTS_API || "").replace(/\/$/, "");
  if (api) {
    try {
      const res = await fetch(`${api}/fact?mode=${mode}`);
      if (res.ok) {
        const data = await res.json();
        return { text: data.fact, source: `${MODE_META[mode].label} · served by ${data.source}${data.fallback ? " (fallback)" : ""}` };
      }
    } catch { /* fall through to demo mode */ }
  }
  const text = DEMO_FACTS[Math.floor(Math.random() * DEMO_FACTS.length)];
  return { text, source: `${MODE_META[mode].label} · demo mode (set your API URL in config.js)` };
}

async function buildFact(rarity) {
  const color = CAPSULE_COLORS[Math.floor(Math.random() * CAPSULE_COLORS.length)];
  if (rarity === "golden") {
    return { text: GOLDEN_FACTS[Math.floor(Math.random() * GOLDEN_FACTS.length)], source: "A rare golden capsule. You lucky builder.", rarity, color, tag: "🌟 Golden capsule" };
  }
  if (rarity === "rare") {
    const useLocalRare = !(window.FUN_FACTS_API || "") || Math.random() < 0.5;
    if (useLocalRare) {
      return { text: RARE_FACTS[Math.floor(Math.random() * RARE_FACTS.length)], source: `${MODE_META[mode].label} · aurora drop — a deeper cut`, rarity, color, tag: "🌀 Aurora capsule" };
    }
    const f = await fetchApiFact();
    return { ...f, rarity, color, tag: "🌀 Aurora capsule" };
  }
  const f = await fetchApiFact();
  return { ...f, rarity, color, tag: MODE_META[mode].tag };
}

async function spin() {
  if (spinning) return;
  spinning = true;
  capsule.hidden = true;
  capsule.classList.remove("open", "drop", "rare", "golden");
  trayHint.textContent = "The machine is thinking…";

  spinBtn.classList.add("spinning");
  knobRing.classList.add("lit");
  machine.classList.add("shake");
  dome.classList.add("bounce");

  pendingFact = await buildFact(rollRarity());

  setTimeout(() => {
    spinBtn.classList.remove("spinning");
    knobRing.classList.remove("lit");
    machine.classList.remove("shake");
    dome.classList.remove("bounce");
    capsule.style.setProperty("--capsule-color", pendingFact.color);
    if (pendingFact.rarity !== "common") capsule.classList.add(pendingFact.rarity);
    capsule.hidden = false;
    capsule.classList.add("drop");
    trayHint.textContent =
      pendingFact.rarity === "golden" ? "Wait… is that GOLD? Tap it!" :
      pendingFact.rarity === "rare" ? "An aurora capsule! Tap to crack it open." :
      "Tap the capsule to crack it open!";
    spinning = false;
  }, 700);
}

function sparkleBurst() {
  const box = document.getElementById("sparkles");
  box.innerHTML = "";
  const glyphs = ["✦", "✧", "★", "✦"];
  for (let i = 0; i < 12; i++) {
    const s = document.createElement("span");
    s.className = "spark";
    s.textContent = glyphs[i % glyphs.length];
    s.style.left = "50%";
    s.style.top = "45%";
    s.style.setProperty("--dx", `${(Math.random() - 0.5) * 190}px`);
    s.style.setProperty("--dy", `${(Math.random() - 0.75) * 150}px`);
    s.style.color = pendingFact && pendingFact.rarity === "golden" ? "#f5a623" : "#38bdf8";
    box.appendChild(s);
    setTimeout(() => s.remove(), 900);
  }
}

function showFact(fact) {
  factTag.textContent = fact.tag;
  factText.textContent = fact.text;
  factSource.textContent = fact.source;
  factCard.classList.remove("placeholder", "rare", "golden", "pop");
  if (fact.rarity !== "common") factCard.classList.add(fact.rarity);
  void factCard.offsetWidth;
  factCard.classList.add("pop");
  copyBtn.hidden = false;
  copyBtn.dataset.fact = fact.text;
}

function renderCollection() {
  document.getElementById("seenCount").textContent = collection.length;
  document.getElementById("progressFill").style.width = `${Math.min(100, (collection.length / TOTAL_FACTS) * 100)}%`;
  shelf.querySelectorAll(".mini-cap").forEach((el) => el.remove());
  const empty = document.getElementById("shelfEmpty");
  empty.style.display = collection.length ? "none" : "block";
  collection.forEach((item) => {
    const b = document.createElement("button");
    b.className = `mini-cap ${item.rarity !== "common" ? item.rarity : ""}`;
    b.style.background = item.color;
    b.title = item.text;
    b.setAttribute("aria-label", `Re-read fact: ${item.text.slice(0, 60)}…`);
    b.addEventListener("click", () => showFact(item));
    shelf.appendChild(b);
  });
}

function openCapsule() {
  if (!pendingFact || capsule.classList.contains("open")) return;
  capsule.classList.add("open");
  sparkleBurst();

  const fact = pendingFact;
  setTimeout(() => {
    showFact(fact);
    trayHint.textContent = "Collected! Spin again whenever you're ready.";

    if (!collection.some((c) => c.text === fact.text)) {
      collection.push(fact);
      store.set("cff-collection", collection);
      renderCollection();
      if (fact.rarity === "golden") showToast("🌟 Golden capsule collected! The rarest drop in the dome.");
      else if (fact.rarity === "rare") showToast("🌀 Aurora capsule collected — a deeper cut joins your shelf.");
      if (collection.length === TOTAL_FACTS) showToast("🏆 Collection complete — every fact discovered!");
    }
    pendingFact = null;
  }, 400);
}

document.querySelectorAll(".mode-card").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".mode-card").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    mode = btn.dataset.mode;
    showToast(`${MODE_META[mode].tag} — ${MODE_META[mode].label}`);
  });
});

spinBtn.addEventListener("click", spin);
document.getElementById("againBtn").addEventListener("click", spin);
capsule.addEventListener("click", openCapsule);

copyBtn.addEventListener("click", async () => {
  const text = copyBtn.dataset.fact || "";
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    showToast("📋 Fact copied — go share it.");
  } catch {
    showToast("Couldn't copy automatically — long-press the fact instead.");
  }
});

/* ---------------- secrets ---------------- */

dome.addEventListener("dblclick", () => {
  dome.classList.remove("bounce");
  void dome.offsetWidth;
  dome.classList.add("bounce");
  showToast("🫧 The capsules are excited too.");
});

document.getElementById("sun").addEventListener("click", () => {
  document.body.classList.toggle("sunset");
  showToast(document.body.classList.contains("sunset") ? "🌇 Sunset mode. Golden hour in the cloud." : "🌤️ Back to daytime.");
});

let typed = "";
window.addEventListener("keydown", (event) => {
  if (event.key === " " && !spinning && capsule.hidden) { spin(); return; }
  typed = (typed + event.key.toLowerCase()).slice(-5);
  if (typed === "cloud") {
    capsuleRain();
    typed = "";
  }
});

function capsuleRain() {
  const rain = document.getElementById("rain");
  for (let i = 0; i < 26; i++) {
    const drop = document.createElement("span");
    drop.className = "drop-cap";
    drop.style.left = `${Math.random() * 96}vw`;
    drop.style.background = CAPSULE_COLORS[i % CAPSULE_COLORS.length];
    drop.style.animationDuration = `${1.4 + Math.random() * 1.6}s`;
    drop.style.animationDelay = `${Math.random() * 0.7}s`;
    rain.appendChild(drop);
    setTimeout(() => drop.remove(), 4200);
  }
  showToast("☁️ You typed the magic word: capsule rain!");
}

renderCollection();
