const LANG_KEY = "joyscent-lang";

const state = {
  site: null,
  lang: "tr",
  seriesId: null,
  scentId: null,
};

function t(value) {
  return chromeT(value, state.lang);
}

function ui(key) {
  return chromeUi(state.site, state.lang, key);
}

async function loadPage() {
  const response = await fetch("/api/bootstrap");
  if (!response.ok) throw new Error("Could not load site data");
  const payload = await response.json();
  state.site = payload.site;
  state.lang = localStorage.getItem(LANG_KEY) || state.site.brand.defaultLanguage || "tr";
  bindEvents();
  render();
}

function bindEvents() {
  bindSiteChrome();
}

function setLanguage(lang) {
  state.lang = lang;
  localStorage.setItem(LANG_KEY, lang);
  render();
}

function renderLang() {
  const wrap = document.getElementById("lang-switch");
  wrap.innerHTML = "";
  (state.site.brand.languages || ["tr", "en"]).forEach((lang) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = lang.toUpperCase();
    button.classList.toggle("is-active", lang === state.lang);
    button.addEventListener("click", () => setLanguage(lang));
    wrap.appendChild(button);
  });
}

function pageId() {
  return document.body.dataset.page;
}

function render() {
  const page = pageId();
  document.documentElement.lang = state.lang;
  document.getElementById("skip-link").textContent = ui("skip");
  document.getElementById("menu-toggle").setAttribute("aria-label", ui("menu"));
  renderBrand(state.site);
  renderLang();
  renderSiteNav(state.site, state.lang, page);
  renderMenuContactPanel(state.site, state.lang);
  if (page === "pyramids") renderPyramids();
  if (page === "sectors") renderSectors();
  if (page === "story") renderStory();
}

function renderPyramids() {
  const data = state.site.pyramids;
  document.title = `${t(data.title)} — Joy Scent`;
  document.querySelector('meta[name="description"]').setAttribute("content", t(data.intro));
  document.getElementById("page-kicker").textContent = ui("pyramidsLabel");
  document.getElementById("page-title").textContent = t(data.title);
  document.getElementById("page-intro").textContent = t(data.intro);
  if (!state.seriesId) state.seriesId = data.series[0].id;
  const series = data.series.find((item) => item.id === state.seriesId) || data.series[0];
  if (!state.scentId || !series.scents.some((scent) => scent.id === state.scentId)) {
    state.scentId = series.scents[0].id;
  }
  const scent = series.scents.find((item) => item.id === state.scentId) || series.scents[0];
  document.getElementById("series-tabs").innerHTML = data.series.map((item) => `
    <button type="button" data-series="${item.id}" class="${item.id === series.id ? "is-active" : ""}">${item.name}</button>
  `).join("");
  document.getElementById("scent-pick").innerHTML = series.scents.map((item) => `
    <button type="button" data-scent="${item.id}" class="${item.id === scent.id ? "is-active" : ""}">${item.name}</button>
  `).join("");
  document.getElementById("pyramid-stage").innerHTML = `
    <article class="ofb-card">
      <div class="ofb-left">
        <div class="pyramid-triangle">
          <svg viewBox="0 0 480 460" aria-hidden="true">
            <polygon points="240,18 462,442 18,442"></polygon>
            <line x1="132" y1="230" x2="348" y2="230"></line>
            <line x1="78" y1="336" x2="402" y2="336"></line>
          </svg>
          <div class="pyramid-band top">
            <strong>${ui("topNotes")}</strong>
            <span>${t(scent.topFamily)}</span>
            <span>${t(scent.top)}</span>
          </div>
          <div class="pyramid-band heart">
            <strong>${ui("heartNotes")}</strong>
            <span>${t(scent.heartFamily)}</span>
            <span>${t(scent.heart)}</span>
          </div>
          <div class="pyramid-band base">
            <strong>${ui("pyramidBaseNotes")}</strong>
            <span>${t(scent.baseFamily)}</span>
            <span>${t(scent.base)}</span>
          </div>
        </div>
      </div>
      <div class="ofb-right">
        <p class="ofb-family">${t(scent.family)}</p>
        <h3>${scent.name}</h3>
        <p>${t(scent.character)}</p>
        <p class="ofb-note">${series.name}</p>
      </div>
    </article>
  `;
  document.querySelectorAll("[data-series]").forEach((button) => {
    button.addEventListener("click", () => {
      state.seriesId = button.dataset.series;
      state.scentId = null;
      renderPyramids();
    });
  });
  document.querySelectorAll("[data-scent]").forEach((button) => {
    button.addEventListener("click", () => {
      state.scentId = button.dataset.scent;
      renderPyramids();
    });
  });
}

function renderSectors() {
  const data = state.site.sectors;
  document.title = `${t(data.title)} — Joy Scent`;
  document.querySelector('meta[name="description"]').setAttribute("content", t(data.intro));
  document.getElementById("page-kicker").textContent = ui("sectorsLabel");
  document.getElementById("page-title").textContent = t(data.title);
  document.getElementById("page-intro").textContent = t(data.intro);
  document.getElementById("sector-stack").innerHTML = data.items.map((item, index) => `
    <article class="sector-panel">
      <div class="sector-media" style="background-image:url('/${item.image}')"></div>
      <div class="sector-copy">
        <p class="scent-index">.${String(index + 1).padStart(2, "0")}</p>
        <h2>${t(item)}</h2>
        <p>${t(item.example)}</p>
      </div>
    </article>
  `).join("");
}

function renderStory() {
  const data = state.site.story;
  document.title = `${t(data.title)} — Joy Scent`;
  document.querySelector('meta[name="description"]').setAttribute("content", t(data.intro));
  document.getElementById("page-kicker").textContent = state.site.brand.founder;
  document.getElementById("page-title").textContent = t(data.title);
  document.getElementById("page-intro").textContent = t(data.intro);
  document.getElementById("story-quote").innerHTML = `${t(data.quote)}<cite>${state.site.brand.founder}</cite>`;
  document.getElementById("story-portrait").innerHTML = data.portrait
    ? `<img src="/${data.portrait}" alt="${state.site.brand.founder}" />`
    : `<img src="/assets/images/logo-stacked.png" alt="${state.site.brand.name}" />`;
  document.getElementById("story-timeline").innerHTML = data.timeline.map((item) => `
    <li><strong>${typeof item.year === "string" ? item.year : t(item.year)}</strong><span>${t(item)}</span></li>
  `).join("");
  const why = state.site.why;
  document.getElementById("story-why").innerHTML = `
    <h2>${t(why.title)}</h2>
    <p>${t(why.body)}</p>
    <ul class="why-points">
      ${(t(why.points) || []).map((point) => `<li>${point}</li>`).join("")}
    </ul>
  `;
}

loadPage().catch((error) => {
  document.body.insertAdjacentHTML("afterbegin", `<p style="padding:24px;">${error.message}</p>`);
});
