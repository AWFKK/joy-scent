const LANG_KEY = "joyscent-lang";

const FINDER_COPY = {
  tr: {
    title: "Koku bulucu",
    intro: "Üç kısa soruyu yanıtlayın. Mekânınıza ve istediğiniz atmosfere en uygun kokuları, notalarıyla birlikte görün.",
    how: "Yanıtlarınız, kütüphanedeki 46 kokunun aileleri ve nota yapısıyla karşılaştırılır. Sonuç bir başlangıç noktasıdır; mekâna özel koku için ekibimizle konuşabilirsiniz.",
    step: "Soru",
    of: "/",
    placeQ: "Kokuyu nerede kullanacaksınız?",
    moodQ: "Mekânda nasıl bir his istiyorsunuz?",
    noteQ: "Hangi notalar size daha yakın?",
    noteHint: "Size daha yakın gelen notayı seçin.",
    back: "Geri",
    next: "Devam",
    see: "Sonuçları gör",
    any: "Fark etmez",
    resultsKicker: "Sonuçlarınız",
    resultsTitle: "Size en uygun kokular",
    restart: "Yeniden başla",
    noNotes: "Nota tercihi yok",
    rank: "öneri",
    top: "Üst",
    heart: "Orta",
    base: "Alt",
    open: "Piramidi aç",
    ask: "Bu kokular için görüşme isteyin",
    library: "Tüm kokuları inceleyin",
    places: {
      ofis: "Ofis",
      magaza: "Mağaza",
      "otel-spa": "Otel ve spa",
      restoran: "Restoran ve kafe",
      klinik: "Klinik",
      spor: "Spor salonu",
      ev: "Ev ve rezidans",
      arac: "Araç",
    },
    moods: {
      ferah: { name: "Ferah ve temiz", hint: "Narenciye, deniz ve yeşil notalar" },
      sicak: { name: "Sıcak ve samimi", hint: "Vanilya, amber ve odunsu notalar" },
      luks: { name: "Lüks ve etkileyici", hint: "Odunsu, pudralı ve oryantal notalar" },
      huzurlu: { name: "Huzurlu ve rahatlatıcı", hint: "Çiçeksi notalar, misk ve lavanta" },
      enerjik: { name: "Enerjik ve canlı", hint: "Narenciye ve meyveli notalar" },
    },
    families: {
      ciceksi: "Çiçeksi",
      narenciye: "Narenciye",
      odunsu: "Odunsu",
      meyveli: "Meyveli",
      tatli: "Tatlı ve gurme",
      "misk pudrali": "Misk ve pudralı",
      "deniz yesil": "Deniz ve yeşil",
      aromatik: "Aromatik ve bitkisel",
      oryantal: "Baharatlı ve oryantal",
    },
    familyNames: {
      ciceksi: "Çiçeksi",
      narenciye: "Narenciye",
      odunsu: "Odunsu",
      meyveli: "Meyveli",
      tatli: "Tatlı",
      misk: "Misk",
      pudrali: "Pudralı",
      deniz: "Deniz",
      yesil: "Yeşil",
      aromatik: "Aromatik",
      oryantal: "Oryantal",
    },
  },
  en: {
    title: "Scent finder",
    intro: "Answer three short questions. See the scents that best fit your space and the atmosphere you want, with their notes.",
    how: "Your answers are compared with the families and note structure of the 46 scents in the library. The result is a starting point; speak with our team for a scent made for the space.",
    step: "Question",
    of: "/",
    placeQ: "Where will the scent be used?",
    moodQ: "What feeling do you want in the space?",
    noteQ: "Which notes feel closer to you?",
    noteHint: "Choose the notes that feel closer to you.",
    back: "Back",
    next: "Continue",
    see: "See results",
    any: "It does not matter",
    resultsKicker: "Your results",
    resultsTitle: "The scents that fit you best",
    restart: "Start again",
    noNotes: "No note preference",
    rank: "match",
    top: "Top",
    heart: "Heart",
    base: "Base",
    open: "Open the pyramid",
    ask: "Request a conversation about these scents",
    library: "See every scent",
    places: {
      ofis: "Office",
      magaza: "Store",
      "otel-spa": "Hotel and spa",
      restoran: "Restaurant and cafe",
      klinik: "Clinic",
      spor: "Gym",
      ev: "Home and residence",
      arac: "Vehicle",
    },
    moods: {
      ferah: { name: "Fresh and clean", hint: "Citrus, marine, and green notes" },
      sicak: { name: "Warm and intimate", hint: "Vanilla, amber, and woody notes" },
      luks: { name: "Luxurious and striking", hint: "Woody, powdery, and oriental notes" },
      huzurlu: { name: "Calm and restful", hint: "Floral notes, musk, and lavender" },
      enerjik: { name: "Energetic and vivid", hint: "Citrus and fruity notes" },
    },
    families: {
      ciceksi: "Floral",
      narenciye: "Citrus",
      odunsu: "Woody",
      meyveli: "Fruity",
      tatli: "Sweet and gourmand",
      "misk pudrali": "Musk and powder",
      "deniz yesil": "Marine and green",
      aromatik: "Aromatic and herbal",
      oryantal: "Spicy and oriental",
    },
    familyNames: {
      ciceksi: "Floral",
      narenciye: "Citrus",
      odunsu: "Woody",
      meyveli: "Fruity",
      tatli: "Sweet",
      misk: "Musk",
      pudrali: "Powdery",
      deniz: "Marine",
      yesil: "Green",
      aromatik: "Aromatic",
      oryantal: "Oriental",
    },
  },
};

const PLACE_ORDER = ["ofis", "magaza", "otel-spa", "restoran", "klinik", "spor", "ev", "arac"];
const MOOD_ORDER = ["ferah", "sicak", "luks", "huzurlu", "enerjik"];
const FAMILY_ORDER = ["ciceksi", "narenciye", "odunsu", "meyveli", "tatli", "misk pudrali", "deniz yesil", "aromatik", "oryantal"];

const MOOD_FAMILIES = {
  ferah: ["narenciye", "deniz", "yesil", "aromatik"],
  sicak: ["tatli", "oryantal", "odunsu"],
  luks: ["odunsu", "pudrali", "oryantal"],
  huzurlu: ["ciceksi", "misk", "pudrali"],
  enerjik: ["narenciye", "meyveli"],
};

const PLACE_FAMILIES = {
  ofis: { plus: ["narenciye", "yesil", "aromatik", "deniz"], minus: ["tatli"] },
  magaza: { plus: ["meyveli", "ciceksi", "narenciye", "odunsu"], minus: [] },
  "otel-spa": { plus: ["ciceksi", "odunsu", "misk", "aromatik", "pudrali"], minus: [] },
  restoran: { plus: ["narenciye", "yesil", "aromatik"], minus: ["tatli", "oryantal"] },
  klinik: { plus: ["misk", "narenciye", "deniz", "yesil"], minus: ["tatli", "oryantal"] },
  spor: { plus: ["narenciye", "deniz", "aromatik", "yesil"], minus: ["tatli"] },
  ev: { plus: ["ciceksi", "tatli", "meyveli", "misk"], minus: [] },
  arac: { plus: ["narenciye", "deniz", "odunsu", "aromatik"], minus: ["tatli"] },
};

const SCENT_TAGS = {
  "night-blue": { family: "narenciye aromatik", layers: "narenciye yesil ciceksi odunsu", mood: "ferah", place: "otel-spa ofis" },
  betty: { family: "meyveli ciceksi", layers: "narenciye meyveli ciceksi tatli misk", mood: "enerjik", place: "magaza ev" },
  sweetish: { family: "odunsu aromatik", layers: "narenciye aromatik ciceksi odunsu tatli", mood: "huzurlu", place: "otel-spa" },
  eraser: { family: "odunsu oryantal", layers: "yesil aromatik ciceksi odunsu oryantal", mood: "luks", place: "ofis restoran" },
  "krc-frc": { family: "ciceksi narenciye", layers: "narenciye ciceksi pudrali odunsu misk", mood: "ferah", place: "magaza" },
  "co-so": { family: "odunsu aromatik", layers: "narenciye oryantal ciceksi odunsu", mood: "sicak", place: "otel-spa restoran" },
  "vip-2": { family: "ciceksi", layers: "narenciye yesil ciceksi", mood: "huzurlu", place: "klinik" },
  "vip-4": { family: "ciceksi", layers: "meyveli narenciye ciceksi odunsu", mood: "ferah", place: "klinik ev" },
  "vip-8": { family: "odunsu", layers: "ciceksi odunsu misk tatli", mood: "sicak", place: "otel-spa" },
  "relax-intense": { family: "ciceksi", layers: "narenciye ciceksi tatli misk", mood: "ferah", place: "" },
  "like-a-dream": { family: "narenciye aromatik", layers: "narenciye yesil ciceksi odunsu", mood: "", place: "" },
  "fall-in-love": { family: "narenciye odunsu", layers: "narenciye ciceksi oryantal odunsu", mood: "", place: "" },
  penny: { family: "ciceksi", layers: "meyveli ciceksi misk", mood: "ferah", place: "klinik" },
  floramis: { family: "tatli misk", layers: "tatli ciceksi misk", mood: "", place: "" },
  magic: { family: "tatli deniz", layers: "deniz tatli odunsu", mood: "sicak", place: "ev" },
  angel: { family: "odunsu", layers: "narenciye ciceksi tatli", mood: "", place: "otel-spa magaza" },
  foxy: { family: "aromatik", layers: "narenciye aromatik oryantal odunsu", mood: "", place: "" },
  "pink-of-fashion": { family: "meyveli", layers: "meyveli ciceksi odunsu misk", mood: "", place: "" },
  "lotus-season": { family: "ciceksi", layers: "meyveli ciceksi odunsu misk", mood: "", place: "" },
  "ocean-breeze": { family: "misk", layers: "deniz meyveli ciceksi misk", mood: "", place: "" },
  "siesta-time": { family: "narenciye", layers: "narenciye ciceksi tatli misk", mood: "", place: "" },
  "cool-reed": { family: "misk", layers: "meyveli yesil ciceksi deniz oryantal", mood: "", place: "" },
  odoriferous: { family: "oryantal odunsu", layers: "aromatik ciceksi odunsu oryantal", mood: "", place: "" },
  "vip-1": { family: "pudrali ciceksi", layers: "ciceksi odunsu tatli misk", mood: "huzurlu", place: "" },
  "vip-3": { family: "ciceksi", layers: "ciceksi odunsu misk tatli", mood: "luks", place: "" },
  "vip-5": { family: "odunsu ciceksi", layers: "narenciye ciceksi", mood: "", place: "" },
  "vip-6": { family: "pudrali ciceksi", layers: "ciceksi tatli odunsu misk", mood: "sicak", place: "" },
  "vip-7": { family: "meyveli", layers: "narenciye meyveli ciceksi tatli misk", mood: "enerjik", place: "" },
  "vip-9": { family: "ciceksi deniz", layers: "deniz ciceksi odunsu misk", mood: "", place: "" },
  "vip-10": { family: "yesil", layers: "yesil ciceksi misk", mood: "", place: "" },
  "vip-11": { family: "ciceksi", layers: "meyveli ciceksi misk", mood: "ferah", place: "otel-spa ev" },
  "vip-12": { family: "narenciye", layers: "narenciye yesil ciceksi oryantal misk", mood: "ferah", place: "ofis" },
  "vip-13": { family: "ciceksi misk", layers: "meyveli ciceksi misk", mood: "", place: "" },
  "vip-14": { family: "narenciye meyveli", layers: "narenciye meyveli ciceksi oryantal misk", mood: "ferah", place: "" },
  gummy: { family: "meyveli", layers: "narenciye meyveli tatli misk", mood: "", place: "" },
  crisia: { family: "odunsu ciceksi", layers: "narenciye meyveli ciceksi odunsu misk", mood: "", place: "" },
  "fig-breeze": { family: "meyveli ciceksi", layers: "meyveli yesil ciceksi misk odunsu", mood: "", place: "" },
  "forest-edge": { family: "odunsu meyveli", layers: "yesil ciceksi aromatik odunsu tatli", mood: "", place: "" },
  "frz-wtr": { family: "narenciye aromatik", layers: "narenciye deniz aromatik ciceksi misk odunsu", mood: "", place: "" },
  "hb-pass": { family: "narenciye ciceksi", layers: "narenciye ciceksi oryantal misk", mood: "", place: "" },
  swiss: { family: "meyveli ciceksi", layers: "meyveli narenciye ciceksi odunsu misk", mood: "", place: "" },
  "rich-man": { family: "aromatik", layers: "narenciye meyveli ciceksi aromatik odunsu oryantal", mood: "", place: "" },
  "hola-ca": { family: "meyveli", layers: "narenciye meyveli ciceksi odunsu oryantal", mood: "", place: "" },
  lcst: { family: "tatli", layers: "narenciye deniz meyveli ciceksi odunsu tatli", mood: "", place: "" },
  "route-66": { family: "aromatik", layers: "narenciye ciceksi aromatik odunsu misk", mood: "", place: "" },
  "hdm-wly": { family: "odunsu misk", layers: "narenciye odunsu ciceksi misk", mood: "", place: "" },
};

const POOL_ORDER = [
  "night-blue", "betty", "sweetish", "eraser", "krc-frc", "co-so",
  "vip-2", "vip-4", "vip-8",
  "gummy", "crisia", "fig-breeze", "forest-edge", "frz-wtr", "hb-pass",
  "swiss", "rich-man", "hola-ca", "lcst", "route-66", "hdm-wly",
  "vip-1", "vip-3", "vip-5", "vip-6", "vip-7", "vip-9", "vip-10",
  "vip-11", "vip-12", "vip-13", "vip-14",
  "relax-intense", "like-a-dream", "fall-in-love", "penny", "floramis", "magic", "angel", "foxy",
  "pink-of-fashion", "lotus-season", "ocean-breeze", "siesta-time", "cool-reed", "odoriferous",
];

const state = {
  site: null,
  lang: "tr",
  step: 0,
  place: "",
  mood: "",
  families: [],
  results: null,
};
let finderReady = false;

function copy() {
  return FINDER_COPY[state.lang] || FINDER_COPY.tr;
}

function t(value) {
  return chromeT(value, state.lang);
}

function ui(key) {
  return chromeUi(state.site, state.lang, key);
}

function escapeHtml(value) {
  return String(value || "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[char]));
}

function scentIndex() {
  const map = new Map();
  (state.site.pyramids.series || []).forEach((series) => {
    (series.scents || []).forEach((scent) => {
      map.set(scent.id, { scent, series });
    });
  });
  return map;
}

function tokens(value) {
  return String(value || "").split(/\s+/).filter(Boolean);
}

function scoreScent(id, seriesId) {
  const tags = SCENT_TAGS[id] || { family: "", layers: "", mood: "", place: "" };
  const family = tokens(tags.family);
  const layers = tokens(tags.layers);
  const text = copy();
  let score = 0;
  const reasons = [];

  state.families.forEach((choice) => {
    tokens(choice).forEach((token) => {
      if (family.includes(token)) {
        score += 4;
        const label = text.familyNames[token];
        if (label && !reasons.includes(label)) reasons.push(label);
      } else if (layers.includes(token)) {
        score += 1.5;
      }
    });
  });

  (MOOD_FAMILIES[state.mood] || []).forEach((token) => {
    if (family.includes(token)) score += 2;
    else if (layers.includes(token)) score += 1;
  });

  if (state.mood === "luks") {
    if (seriesId === "premium") score += 1.5;
    else if (seriesId === "vip") score += 0.75;
  }

  const place = PLACE_FAMILIES[state.place] || { plus: [], minus: [] };
  place.plus.forEach((token) => {
    if (family.includes(token)) score += 1.5;
    else if (layers.includes(token)) score += 0.5;
  });
  place.minus.forEach((token) => {
    if (family.includes(token)) score -= 2;
    else if (layers.includes(token)) score -= 0.5;
  });

  if (tokens(tags.mood).includes(state.mood)) {
    score += 3;
    reasons.push(text.moods[state.mood].name);
  }
  if (tokens(tags.place).includes(state.place)) {
    score += 3;
    reasons.push(state.lang === "en" ? `For ${text.places[state.place].toLowerCase()}` : `${text.places[state.place]} için`);
  }

  return { score, reasons };
}

function rankScents() {
  const index = scentIndex();
  return POOL_ORDER.map((id, order) => {
    const entry = index.get(id);
    if (!entry) return null;
    const ranked = scoreScent(id, entry.series.id);
    return { ...entry, ...ranked, order };
  }).filter(Boolean).sort((a, b) => b.score - a.score || a.order - b.order).slice(0, 3);
}

function noteLine(layer) {
  return (layer.notes || []).map((note) => t(note)).join(" · ");
}

function familyLabel(id) {
  const tags = SCENT_TAGS[id];
  if (!tags) return "";
  return tokens(tags.family).map((token) => copy().familyNames[token] || token).join(" · ");
}

function renderChrome() {
  document.documentElement.lang = state.lang;
  document.getElementById("skip-link").textContent = ui("skip");
  document.getElementById("menu-toggle").setAttribute("aria-label", ui("menu"));
  renderBrand(state.site);
  renderLang();
  renderSiteNav(state.site, state.lang, "finder");
  renderMenuContactPanel(state.site, state.lang);
  document.title = `${copy().title} — Joy Scent`;
  document.querySelector('meta[name="description"]').setAttribute("content", copy().intro);
}

function renderLang() {
  const wrap = document.getElementById("lang-switch");
  wrap.innerHTML = "";
  (state.site.brand.languages || ["tr", "en"]).forEach((lang) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = lang.toUpperCase();
    button.classList.toggle("is-active", lang === state.lang);
    button.addEventListener("click", () => {
      state.lang = lang;
      localStorage.setItem(LANG_KEY, lang);
      if (state.results) state.results = rankScents();
      render();
    });
    wrap.appendChild(button);
  });
}

const FINDER_ICONS = {
  ofis: '<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2M10 21v-3h4v3"/>',
  magaza: '<path d="M4 10h16v10H4z"/><path d="M3 10l2.2-5h13.6L21 10"/><path d="M9 20v-5h6v5"/>',
  "otel-spa": '<path d="M3 18V8h10a5 5 0 0 1 5 5v5"/><path d="M3 14h18v4"/><path d="M7 8V6h4v2"/>',
  restoran: '<path d="M8 3v7a2 2 0 0 0 2 2v9"/><path d="M6 3v5M10 3v5"/><path d="M16 3v18"/><path d="M16 3c2.2 1.8 2.2 5.2 0 7"/>',
  klinik: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M12 8v8M8 12h8"/>',
  spor: '<path d="M7 8v8M17 8v8M4 10v4M20 10v4M7 12h10"/>',
  ev: '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-6h4v6"/>',
  arac: '<path d="M4 14l1.8-5h12.4L20 14"/><path d="M3 14h18v4H3z"/><circle cx="7.5" cy="18" r="1.3"/><circle cx="16.5" cy="18" r="1.3"/>',
  ciceksi: '<circle cx="12" cy="11" r="2"/><path d="M12 4.2c1.2 1.8 1.2 3.4 0 5.2-1.2-1.8-1.2-3.4 0-5.2zM12 12.6c1.2 1.8 1.2 3.4 0 5.2-1.2-1.8-1.2-3.4 0-5.2zM5.4 8.2c2 .6 3.2 1.8 3.8 3.4-2-.6-3.2-1.8-3.8-3.4zM18.6 8.2c-2 .6-3.2 1.8-3.8 3.4 2-.6 3.2-1.8 3.8-3.4zM6.2 15.4c1.8-.8 3.4-.6 4.8.4-1.8.8-3.4.6-4.8-.4zM17.8 15.4c-1.8-.8-3.4-.6-4.8.4 1.8.8 3.4.6 4.8-.4z"/><path d="M12 16.5V21"/>',
  narenciye: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16M4 12h16M6.4 6.4l11.2 11.2M17.6 6.4L6.4 17.6"/>',
  odunsu: '<path d="M12 21v-5"/><path d="M12 3.5L18 12H6z"/><path d="M12 8.5L17.5 17h-11z"/>',
  meyveli: '<path d="M12 8.2c-3.6 0-6 2.8-6 6.4S8.6 21 12 21s6-2.8 6-6.4-2.4-6.4-6-6.4z"/><path d="M12 8.2c.2-2.2 1.4-3.6 3.4-4.2"/>',
  tatli: '<path d="M5 13h14v7H5z"/><path d="M5 13c.4-3.2 3.2-5.2 7-5.2s6.6 2 7 5.2"/><path d="M12 4.5v3.3"/>',
  "misk pudrali": '<circle cx="12" cy="13.5" r="6"/><path d="M8.5 8.2c1.2-2.2 5.8-2.2 7 0"/><path d="M9 13.5h6"/>',
  "deniz yesil": '<path d="M3 16c2-1.8 4-1.8 6 0s4 1.8 6 0 4-1.8 6 0"/><path d="M3 19.5c2-1.8 4-1.8 6 0s4 1.8 6 0 4-1.8 6 0"/><path d="M15 4.5c2.6 2.2 3.2 5.2 1.2 7.6-2.8-.8-4.4-3.6-1.2-7.6z"/>',
  aromatik: '<path d="M12 21V9"/><path d="M12 11c-3.2-.8-5.2-3-5.2-6.2 3.2.2 5.2 2.4 5.2 6.2z"/><path d="M12 13.5c3.2-.8 5.2-3 5.2-6.2-3.2.2-5.2 2.4-5.2 6.2z"/><path d="M12 17c-2.4-.6-3.8-2.2-3.8-4.6 2.4.3 3.8 1.8 3.8 4.6z"/>',
  oryantal: '<path d="M12 3.2l1.5 4.8H18.6l-4 3 1.5 4.8L12 13.2 7.9 15.8l1.5-4.8-4-3h5.1z"/><path d="M8 20h8"/>',
};

function finderIcon(id) {
  const drawing = FINDER_ICONS[id];
  if (!drawing) return "";
  return `<svg class="finder-option-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${drawing}</svg>`;
}

function optionButton(kind, value, title, hint, selected) {
  const icon = finderIcon(value);
  return `
    <button type="button" class="finder-option${icon ? " has-icon" : ""}${selected ? " is-selected" : ""}" data-${kind}="${escapeHtml(value)}" aria-pressed="${selected ? "true" : "false"}">
      ${icon}
      <strong>${escapeHtml(title)}</strong>
      ${hint ? `<span>${escapeHtml(hint)}</span>` : ""}
    </button>
  `;
}

function renderQuiz() {
  const text = copy();
  const questions = [
    {
      title: text.placeQ,
      hint: "",
      options: PLACE_ORDER.map((id) => optionButton("place", id, text.places[id], "", state.place === id)).join(""),
    },
    {
      title: text.moodQ,
      hint: "",
      options: MOOD_ORDER.map((id) => optionButton("mood", id, text.moods[id].name, text.moods[id].hint, state.mood === id)).join(""),
    },
    {
      title: text.noteQ,
      hint: text.noteHint,
      options: FAMILY_ORDER.map((id) => optionButton("family", id, text.families[id], "", state.families.includes(id))).join(""),
    },
  ];
  const current = questions[state.step];
  const progress = ((state.step + 1) / 3) * 100;

  return `
    <section class="finder-hero">
      <p class="finder-kicker">Joy Scent</p>
      <h1>${escapeHtml(text.title)}</h1>
      <p>${escapeHtml(text.intro)}</p>
    </section>
    <section class="finder-quiz" aria-live="polite">
      <div class="finder-progress" aria-hidden="true"><span style="width:${progress}%"></span></div>
      <p class="finder-step">${escapeHtml(text.step)} ${state.step + 1} ${escapeHtml(text.of)} 3</p>
      <h2>${escapeHtml(current.title)}</h2>
      ${current.hint ? `<p class="finder-hint">${escapeHtml(current.hint)}</p>` : ""}
      <div class="finder-options finder-options-${state.step === 2 ? "notes" : state.step === 1 ? "moods" : "places"}">
        ${current.options}
      </div>
      ${state.step === 0 ? "" : `
      <div class="finder-actions">
        <button type="button" class="finder-text-btn" id="finder-back">${escapeHtml(text.back)}</button>
      </div>`}
    </section>
    <section class="finder-how">
      <p>${escapeHtml(text.how)}</p>
    </section>
  `;
}

function renderResults() {
  const text = copy();
  const summary = [
    text.places[state.place],
    text.moods[state.mood].name,
    ...(state.families.length ? state.families.map((id) => text.families[id]) : [text.noNotes]),
  ].join(" · ");

  const cards = state.results.map((entry, index) => {
    const { scent, series, reasons } = entry;
    const image = imageUrl(`assets/images/pyramids/notes/${scent.layers.top.image}.jpg`);
    return `
      <article class="finder-card">
        <img src="${image}" alt="${escapeHtml(t(scent.layers.top.imageNote || scent.layers.top.lead))}" loading="lazy" decoding="async">
        <div class="finder-card-copy">
          <p class="finder-rank">${index + 1}. ${escapeHtml(text.rank)}</p>
          <p class="finder-card-meta">${escapeHtml(series.name)} · ${escapeHtml(familyLabel(scent.id) || t(scent.family))}</p>
          <h3>${escapeHtml(scent.name)}</h3>
          ${reasons.length ? `<p class="finder-reasons">${reasons.slice(0, 3).map((reason) => escapeHtml(reason)).join(" · ")}</p>` : ""}
          <dl class="finder-pyramid">
            <div><dt>${escapeHtml(text.top)}</dt><dd>${escapeHtml(noteLine(scent.layers.top))}</dd></div>
            <div><dt>${escapeHtml(text.heart)}</dt><dd>${escapeHtml(noteLine(scent.layers.heart))}</dd></div>
            <div><dt>${escapeHtml(text.base)}</dt><dd>${escapeHtml(noteLine(scent.layers.base))}</dd></div>
          </dl>
          <p class="finder-tag">${escapeHtml(t(scent.tag))}</p>
          <a class="finder-card-link" href="${siteUrl("pyramids.html")}#${encodeURIComponent(scent.id)}">${escapeHtml(text.open)}</a>
        </div>
      </article>
    `;
  }).join("");

  return `
    <section class="finder-results" tabindex="-1" id="finder-results">
      <div class="finder-results-head">
        <div>
          <p class="finder-kicker">${escapeHtml(text.resultsKicker)}</p>
          <h1>${escapeHtml(text.resultsTitle)}</h1>
          <p>${escapeHtml(summary)}</p>
        </div>
        <button type="button" class="finder-text-btn" id="finder-restart">${escapeHtml(text.restart)}</button>
      </div>
      <div class="finder-cards">${cards}</div>
      <div class="finder-close">
        <a class="finder-cta" href="${siteUrl("inquiry.html")}">${escapeHtml(text.ask)}</a>
        <a class="finder-text-link" href="${siteUrl("pyramids.html")}">${escapeHtml(text.library)}</a>
      </div>
    </section>
  `;
}

function bindQuiz() {
  document.querySelectorAll("[data-place]").forEach((button) => {
    button.addEventListener("click", () => {
      state.place = button.dataset.place;
      state.step = 1;
      render();
    });
  });
  document.querySelectorAll("[data-mood]").forEach((button) => {
    button.addEventListener("click", () => {
      state.mood = button.dataset.mood;
      state.step = 2;
      render();
    });
  });
  document.querySelectorAll("[data-family]").forEach((button) => {
    button.addEventListener("click", () => {
      state.families = [button.dataset.family];
      showResults();
    });
  });
  document.getElementById("finder-back")?.addEventListener("click", () => {
    state.step = Math.max(0, state.step - 1);
    render();
  });
}

function showResults() {
  state.results = rankScents();
  render();
  const panel = document.getElementById("finder-results");
  if (panel) {
    panel.focus({ preventScroll: true });
    panel.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }
}

function bindResults() {
  document.getElementById("finder-restart")?.addEventListener("click", () => {
    state.step = 0;
    state.place = "";
    state.mood = "";
    state.families = [];
    state.results = null;
    render();
    window.scrollTo({ top: 0, behavior: "auto" });
  });
}

function scrollFinderTop() {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
}

function render() {
  renderChrome();
  const root = document.getElementById("finder-root");
  const quizStep = !state.results;
  root.innerHTML = state.results ? renderResults() : renderQuiz();
  if (state.results) bindResults();
  else {
    bindQuiz();
    if (quizStep && finderReady) scrollFinderTop();
  }
  finderReady = true;
}

async function loadFinder() {
  const payload = await loadBootstrap();
  state.site = payload.site;
  state.lang = localStorage.getItem(LANG_KEY) || state.site.brand.defaultLanguage || "tr";
  bindSiteChrome();
  render();
}

loadFinder().catch((error) => {
  document.body.insertAdjacentHTML("afterbegin", `<p style="padding:24px;">Sayfa yüklenemedi. / The page could not be loaded.</p>`);
});
