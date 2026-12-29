const LANG_KEY = "joyscent-lang";

const state = {
  site: null,
  lang: "tr",
  seriesId: null,
  scentId: null,
  openScent: null,
  openSector: null,
  pyramidBg: {},
};

function t(value) {
  return chromeT(value, state.lang);
}

function ui(key) {
  return chromeUi(state.site, state.lang, key);
}

async function loadPage() {
  const payload = await loadBootstrap();
  state.site = payload.site;
  state.lang = localStorage.getItem(LANG_KEY) || state.site.brand.defaultLanguage || "tr";
  bindEvents();
  render();
}

function bindEvents() {
  bindSiteChrome();
  if (pageId() === "pyramids") {
    window.addEventListener("hashchange", () => {
      const hash = decodeURIComponent(location.hash.replace(/^#/, ""));
      state.openScent = hash || null;
      renderPyramids();
      if (state.openScent) window.scrollTo({ top: 0, behavior: "auto" });
    });
  }
  if (pageId() === "sectors") {
    window.addEventListener("hashchange", () => {
      const hash = decodeURIComponent(location.hash.replace(/^#/, ""));
      state.openSector = hash || null;
      renderSectors();
      if (state.openSector) window.scrollTo({ top: 0, behavior: "auto" });
    });
  }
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

function pyramidCopy(key) {
  return t(state.site.pyramids.copy[key]);
}

function pyramidLabel(value, locale) {
  return String(value || "").toLocaleUpperCase(locale || (state.lang === "tr" ? "tr-TR" : "en-US"));
}

function pyramidScents() {
  return state.site.pyramids.series.flatMap((series) =>
    series.scents.map((scent) => ({ scent, series }))
  );
}

function pyramidNoteImage(key, band) {
  const suffix = band ? "-b" : "";
  return imageUrl(`assets/images/pyramids/notes/${key}${suffix}.jpg`);
}

function pyramidNoteBandPicture(key) {
  return `
        <picture>
          <source media="(max-width: 980px)" srcset="${pyramidNoteImage(key)}">
          <img src="${pyramidNoteImage(key, true)}" alt="" loading="lazy" decoding="async" style="filter:${pyramidFilter()}">
        </picture>`;
}

function pyramidImageAlt(layer) {
  return t(layer.imageNote || layer.lead);
}

function pyramidNoteLine(layer) {
  return layer.notes.map((note) => t(note)).join(" · ");
}

function pyramidLead(scent) {
  if (Array.isArray(scent.listNotes) && scent.listNotes.length) {
    return scent.listNotes.map((note) => t(note)).join(" · ");
  }
  return ["top", "heart", "base"].map((key) => t(scent.layers[key].lead)).join(" · ");
}

function pyramidCalm() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function pyramidFilter() {
  return "grayscale(0.35) saturate(0.8) sepia(0.08) brightness(0.85) contrast(0.97)";
}

function setPyramidHash(id) {
  const next = `${location.pathname}${location.search}${id ? `#${id}` : ""}`;
  history.replaceState(null, "", next);
}

function openPyramidScent(id) {
  state.openScent = id;
  setPyramidHash(id);
  renderPyramids();
  window.scrollTo({ top: 0, behavior: "auto" });
}

function closePyramidScent() {
  const previous = state.openScent;
  state.openScent = null;
  setPyramidHash("");
  renderPyramids();
  const button = previous && document.querySelector(`[data-slug="${previous}"]`);
  if (button) {
    button.scrollIntoView({ block: "center" });
    button.focus({ preventScroll: true });
  }
}

function jumpPyramid(selector) {
  const target = document.querySelector(selector);
  if (!target) return;
  const header = document.querySelector(".site-header");
  const headerH = header ? header.offsetHeight : 0;
  const top = target.getBoundingClientRect().top + window.scrollY - headerH;
  window.scrollTo({ top, behavior: pyramidCalm() ? "auto" : "smooth" });
}

function jumpPyramidLayer(index) {
  const scenes = document.querySelectorAll(".pyramid-scene");
  const hero = document.querySelector(".pyramid-detail-hero");
  if (!scenes.length || !hero) return;
  const header = document.querySelector(".site-header");
  const headerH = header ? header.offsetHeight : 0;
  const top = hero.getBoundingClientRect().top + window.scrollY + hero.offsetHeight + index * scenes[0].offsetHeight - headerH;
  window.scrollTo({ top, behavior: pyramidCalm() ? "auto" : "smooth" });
}

function pyramidBgState(seriesId) {
  if (!state.pyramidBg[seriesId]) state.pyramidBg[seriesId] = { a: "", b: "", front: "" };
  return state.pyramidBg[seriesId];
}

function showPyramidHover(seriesId, src) {
  const group = pyramidBgState(seriesId);
  if (group.front && group[group.front] === src) return;
  const front = group.front === "a" ? "b" : "a";
  state.pyramidBg[seriesId] = { ...group, [front]: src, front };
  const section = document.querySelector(`[data-series="${seriesId}"]`);
  if (!section) return;
  ["a", "b"].forEach((slot) => {
    const image = section.querySelector(`[data-hover="${slot}"]`);
    if (!image) return;
    const value = state.pyramidBg[seriesId][slot];
    if (value) image.src = value;
    image.style.opacity = state.pyramidBg[seriesId].front === slot ? "1" : "0";
  });
}

function armPyramidScenes() {
  if (pyramidCalm() || typeof IntersectionObserver !== "function") return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.removeAttribute("data-wait");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.3 });
  document.querySelectorAll(".pyramid-scene").forEach((scene) => {
    scene.setAttribute("data-wait", "");
    observer.observe(scene);
  });
}

function pyramidCanHover() {
  return window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 981px)").matches;
}

function renderPyramidList() {
  const data = state.site.pyramids;
  const bands = data.series.map((series) => `
    <button type="button" class="pyramid-band pyramid-band-${series.id}" data-jump="${series.id}">
      <img src="${imageUrl(data.images[series.id].band)}" alt="" decoding="async" style="filter:${pyramidFilter()}">
      <span class="pyramid-band-veil" aria-hidden="true"></span>
      <span class="pyramid-band-name">${pyramidLabel(series.name, "en-US")}</span>
      <span class="pyramid-band-count">${series.scents.length} ${pyramidCopy("count")}</span>
    </button>
  `).join("");

  const sections = data.series.map((series) => {
    const bg = pyramidBgState(series.id);
    const names = series.scents.map((scent) => `
      <li>
        <button type="button" class="pyramid-name" data-slug="${scent.id}" data-series="${series.id}" data-hover-src="${pyramidNoteImage(scent.layers.top.image)}">
          <span class="pyramid-name-title">${scent.name}</span>
          <span class="pyramid-name-lead">${pyramidLead(scent)}</span>
        </button>
      </li>
    `).join("");
    return `
      <section class="pyramid-series" data-series="${series.id}">
        <img src="${imageUrl(data.images[series.id].background)}" alt="" loading="lazy" decoding="async" style="filter:${pyramidFilter()}">
        ${pyramidCanHover() ? `
        <img data-hover="a" src="${bg.a || imageUrl(data.images[series.id].background)}" alt="" class="pyramid-hover" loading="lazy" decoding="async" style="filter:${pyramidFilter()};opacity:${bg.front === "a" ? 1 : 0}">
        <img data-hover="b" src="${bg.b || imageUrl(data.images[series.id].background)}" alt="" class="pyramid-hover" loading="lazy" decoding="async" style="filter:${pyramidFilter()};opacity:${bg.front === "b" ? 1 : 0}">` : ""}
        <div class="pyramid-series-veil" aria-hidden="true"></div>
        <div class="pyramid-series-grid">
          <h2>${pyramidLabel(series.name, "en-US")}</h2>
          <ul class="pyramid-names" style="--rows:${Math.ceil(series.scents.length / 2)}">${names}</ul>
        </div>
      </section>
    `;
  }).join("");

  return `
    <section class="pyramid-hero">
      <h1>${pyramidLabel(t(data.title))}</h1>
      <p>${t(data.intro)}</p>
      <a class="finder-entry" href="${siteUrl("finder.html")}">${state.lang === "en" ? "Find a scent in three questions" : "Üç soruyla koku bulun"}</a>
      <div class="pyramid-bands">${bands}</div>
    </section>
    ${sections}
  `;
}

function renderPyramidDetail(entry, prev, next) {
  const { scent, series } = entry;
  const layers = [
    { key: "top", index: 0, bars: [1, 0, 0] },
    { key: "heart", index: 1, bars: [0, 1, 0] },
    { key: "base", index: 2, bars: [0, 0, 1] },
  ];
  const bands = layers.map((layer) => {
    const data = scent.layers[layer.key];
    return `
      <button type="button" class="pyramid-band pyramid-note-band pyramid-note-${layer.key}" data-layer="${layer.index}">
        ${pyramidNoteBandPicture(data.image)}
        <span class="pyramid-band-veil is-strong" aria-hidden="true"></span>
        <span class="pyramid-band-count">${pyramidCopy(layer.key)}</span>
        <span class="pyramid-band-line">${pyramidNoteLine(data)}</span>
      </button>
    `;
  }).join("");

  const scenes = layers.map((layer) => {
    const data = scent.layers[layer.key];
    const bars = layer.bars.map((on, i) => `<span class="${on ? "is-on" : ""}" style="width:${16 + i * 16}px"></span>`).join("");
    return `
      <section class="pyramid-scene" data-layer="${layer.key}">
        <img class="pyramid-scene-pic" src="${pyramidNoteImage(data.image)}" alt="${pyramidImageAlt(data)}" loading="lazy" decoding="async" style="filter:${pyramidFilter()}">
        <div class="pyramid-scene-veil" aria-hidden="true"></div>
        <div class="pyramid-scene-copy">
          <div class="pyramid-scene-kicker">
            <div class="pyramid-bars" aria-hidden="true">${bars}</div>
            <p>${pyramidCopy(`${layer.key}Kicker`)}</p>
          </div>
          <h2>${pyramidLabel(pyramidCopy(layer.key))}</h2>
          <p class="pyramid-scene-body">${pyramidCopy(`${layer.key}Body`)}</p>
          <ul class="pyramid-scene-notes">
            ${data.notes.map((note) => `<li>${t(note)}</li>`).join("")}
          </ul>
        </div>
      </section>
    `;
  }).join("");

  return `
    <section class="pyramid-detail-hero">
      <button type="button" class="pyramid-back" id="pyramid-back">${pyramidCopy("allScents")}</button>
      <p class="pyramid-kicker">${series.name} ${pyramidCopy("seriesWord")} · ${t(scent.family)}</p>
      <h1>${pyramidLabel(scent.name, "en-US")}</h1>
      <p class="pyramid-tag">${t(scent.tag)}</p>
      <div class="pyramid-bands">${bands}</div>
    </section>
    ${scenes}
    <section class="pyramid-close">
      <p>${pyramidCopy("closing")}</p>
      <nav class="pyramid-pager" aria-label="${pyramidCopy("otherScents")}">
        <button type="button" class="pyramid-name" data-open="${prev.scent.id}">
          <span class="pyramid-pager-label">${pyramidCopy("prev")}</span>
          <span class="pyramid-pager-name">${prev.scent.name}</span>
        </button>
        <button type="button" class="pyramid-name is-next" data-open="${next.scent.id}">
          <span class="pyramid-pager-label">${pyramidCopy("next")}</span>
          <span class="pyramid-pager-name">${next.scent.name}</span>
        </button>
      </nav>
    </section>
  `;
}

function bindPyramidPage() {
  document.querySelectorAll("[data-jump]").forEach((button) => {
    button.addEventListener("click", () => jumpPyramid(`[data-series="${button.dataset.jump}"]`));
  });
  document.querySelectorAll("[data-slug]").forEach((button) => {
    if (pyramidCanHover()) {
      const show = () => showPyramidHover(button.dataset.series, button.dataset.hoverSrc);
      button.addEventListener("mouseenter", show);
      button.addEventListener("focus", show);
    }
    button.addEventListener("click", () => openPyramidScent(button.dataset.slug));
  });
  document.querySelectorAll("[data-layer]").forEach((button) => {
    if (button.tagName !== "BUTTON") return;
    button.addEventListener("click", () => jumpPyramidLayer(Number(button.dataset.layer)));
  });
  const back = document.getElementById("pyramid-back");
  if (back) back.addEventListener("click", closePyramidScent);
  document.querySelectorAll("[data-open]").forEach((button) => {
    button.addEventListener("click", () => openPyramidScent(button.dataset.open));
  });
}

function renderPyramids() {
  const data = state.site.pyramids;
  const entries = pyramidScents();
  if (!state.openScent) {
    const hash = decodeURIComponent(location.hash.replace(/^#/, ""));
    if (entries.some((entry) => entry.scent.id === hash)) state.openScent = hash;
  }
  const openIndex = entries.findIndex((entry) => entry.scent.id === state.openScent);
  const open = openIndex >= 0 ? entries[openIndex] : null;
  document.title = `${open ? open.scent.name : t(data.title)} — Joy Scent`;
  document.querySelector('meta[name="description"]').setAttribute("content", open ? t(open.scent.tag) : t(data.intro));
  const root = document.getElementById("pyramid-root");
  if (!open) {
    root.innerHTML = renderPyramidList();
  } else {
    const prev = entries[(openIndex + entries.length - 1) % entries.length];
    const next = entries[(openIndex + 1) % entries.length];
    root.innerHTML = renderPyramidDetail(open, prev, next);
    armPyramidScenes();
  }
  bindPyramidPage();
}

function sectorCopy(key) {
  return t(state.site.sectors.copy[key]);
}

function sectorEscape(value) {
  return String(value || "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[char]));
}

function sectorFilter() {
  return "grayscale(0.35) saturate(0.8) sepia(0.08) brightness(0.85) contrast(0.97)";
}

function sectorZoneFilter() {
  return "grayscale(0.35) saturate(0.8) sepia(0.08) brightness(1.1) contrast(0.97)";
}

function setSectorHash(id) {
  const next = `${location.pathname}${location.search}${id ? `#${id}` : ""}`;
  history.replaceState(null, "", next);
}

function openSector(id) {
  state.openSector = id;
  setSectorHash(id);
  renderSectors();
  window.scrollTo({ top: 0, behavior: "auto" });
}

function closeSector() {
  const previous = state.openSector;
  state.openSector = null;
  setSectorHash("");
  renderSectors();
  const button = previous && document.querySelector(`[data-sector="${previous}"]`);
  if (button) {
    button.scrollIntoView({ block: "center" });
    button.focus({ preventScroll: true });
  }
}

function sectorTile(item, options) {
  const near = options && options.near;
  return `
    <button type="button" class="sector-tile${near ? " is-near" : ""}" data-sector="${item.id}">
      <img src="${imageUrl(item.image)}" alt="" loading="lazy" decoding="async" style="filter:${sectorFilter()}">
      <span class="sector-tile-veil" aria-hidden="true"></span>
      ${near ? `<span class="sector-tile-dir">${sectorEscape(options.dir)}</span>` : ""}
      <span class="sector-tile-name">${sectorEscape(t(item.name))}</span>
      ${near ? "" : `<span class="sector-tile-teaser">${sectorEscape(t(item.teaser))}</span>`}
    </button>
  `;
}

function sectorChartValue(value) {
  return typeof value === "object" ? t(value) : value;
}

function sectorArrow(direction, word) {
  const path = direction === "down" ? "M16 2V37M3 24L16 37L29 24" : "M16 38V3M3 16L16 3L29 16";
  return `<svg role="img" aria-label="${sectorEscape(word)}" viewBox="0 0 32 40"><path d="${path}" fill="none" stroke="#A8853F" stroke-width="3"></path></svg>`;
}

function renderSectorList() {
  const data = state.site.sectors;
  const copy = data.copy;
  return `
    <section class="sector-hero">
      <h1>${sectorEscape(t(data.title))}</h1>
      <p class="sector-lead">${sectorEscape(t(data.lead))}</p>
      <p class="sector-intro">${sectorEscape(t(data.intro))}</p>
    </section>
    <section class="sector-tiles" aria-label="${sectorEscape(t(data.title))}">
      ${data.items.map((item) => sectorTile(item)).join("")}
    </section>
    <section class="sector-research" data-anim>
      <div class="sector-research-grid">
        <div>
          <h2>${sectorEscape(t(copy.differenceTitle))}</h2>
          <p>${sectorEscape(t(copy.differenceBody))}</p>
          <p>${sectorEscape(t(copy.differenceClose))}</p>
        </div>
        <div class="sector-bars">
          <div>
            <div class="sector-bar-head"><span>${sectorEscape(t(copy.anyScent))}</span><strong>%3</strong></div>
            <div class="sector-bar is-small"></div>
          </div>
          <div>
            <div class="sector-bar-head is-strong"><span>${sectorEscape(t(copy.rightScent))}</span><strong>%23</strong></div>
            <div class="sector-bar is-full"></div>
          </div>
          <p class="sector-source">${sectorEscape(t(copy.differenceSource))} <a href="${copy.differenceUrl}" target="_blank" rel="noreferrer">${sectorEscape(t(copy.differenceCite))}</a></p>
        </div>
      </div>
    </section>
    <section class="sector-memory">
      <img src="${imageUrl("assets/images/sectors/candle.jpg")}" alt="${sectorEscape(t(copy.memoryAlt))}" loading="lazy" decoding="async" style="filter:${sectorFilter()}">
      <div class="sector-memory-veil" aria-hidden="true"></div>
      <div class="sector-memory-copy">
        <h2>${sectorEscape(t(copy.memoryTitle))}</h2>
        <p>${sectorEscape(t(copy.memoryBody))}</p>
        <p>${sectorEscape(t(copy.memoryClose))}</p>
        <p class="sector-source"><a href="${copy.memoryUrl}" target="_blank" rel="noreferrer">${sectorEscape(t(copy.memoryCite))}</a></p>
      </div>
    </section>
    <section class="sector-ask">
      <h2>${sectorEscape(t(copy.askTitle))}</h2>
      <p>${sectorEscape(t(copy.askBody))}</p>
      <a class="sector-cta" href="${siteUrl("inquiry.html")}">${sectorEscape(t(copy.cta))}</a>
      <a class="finder-entry" href="${siteUrl("finder.html")}">${state.lang === "en" ? "Find a scent in three questions" : "Üç soruyla koku bulun"}</a>
    </section>
  `;
}

function renderSectorDetail(item, prev, next) {
  const finding = item.finding;
  const charts = finding.charts || [];
  const results = finding.results || [];
  const chartMarkup = charts.length ? `
    <div class="sector-charts">
      ${charts.map((chart) => `
        <div class="sector-chart">
          <p>${sectorEscape(t(chart.label))}</p>
          ${chart.rows.map((row) => `
            <div class="sector-chart-row">
              <div class="sector-bar-head">
                <span>${sectorEscape(t(row.name))}</span>
                <strong>${sectorEscape(sectorChartValue(row.value))}</strong>
              </div>
              <div class="sector-bar" style="width:${row.pct}%;background:${row.color}"></div>
            </div>
          `).join("")}
        </div>
      `).join("")}
    </div>
  ` : "";
  const resultMarkup = results.length ? `
    <ul class="sector-results">
      ${results.map((result) => `
        <li>${sectorArrow(result.direction, t(result.word))}<span>${sectorEscape(t(result.label))}</span></li>
      `).join("")}
    </ul>
  ` : "";
  return `
    <section class="sector-detail-hero">
      <img src="${imageUrl(item.image)}" alt="${sectorEscape(t(item.imageAlt))}" style="filter:${sectorFilter()}">
      <div class="sector-detail-veil" aria-hidden="true"></div>
      <button type="button" class="sector-back" id="sector-back">${sectorEscape(sectorCopy("all"))}</button>
      <div class="sector-detail-copy">
        <h1>${sectorEscape(t(item.name))}</h1>
        <p>${sectorEscape(t(item.feel))}</p>
      </div>
    </section>
    <section class="sector-pair">
      <div>
        <h2>${sectorEscape(sectorCopy("emotion"))}</h2>
        <p>${sectorEscape(t(item.emotion))}</p>
      </div>
      <div>
        <h2>${sectorEscape(sectorCopy("business"))}</h2>
        <p>${sectorEscape(t(item.business))}</p>
      </div>
    </section>
    <section class="sector-finding" data-anim>
      <h2>${sectorEscape(t(finding.title))}</h2>
      <div class="sector-finding-body">
        <p>${sectorEscape(t(finding.text))}</p>
        ${resultMarkup}
      </div>
      ${chartMarkup}
      <p class="sector-source"><a href="${finding.url}" target="_blank" rel="noreferrer">${sectorEscape(t(finding.source))}</a></p>
    </section>
    <section class="sector-plan">
      <div class="sector-plan-head">
        <h2>${sectorEscape(sectorCopy("plan"))}</h2>
        <p>${sectorEscape(sectorCopy("planIntro"))}</p>
      </div>
      <div class="sector-zones">
        ${item.zones.map((zone) => `
          <article class="sector-zone">
            <img src="${imageUrl(zone.image)}" alt="${sectorEscape(t(zone.imageAlt))}" loading="lazy" decoding="async" style="filter:${sectorZoneFilter()};object-position:${sectorEscape(zone.imagePos || "50% 50%")}">
            <div class="sector-zone-veil" aria-hidden="true"></div>
            <div>
              <h3>${sectorEscape(t(zone.area))}</h3>
              <p>${sectorEscape(t(zone.why))}</p>
            </div>
            <div>
              <p class="sector-zone-notes">${sectorEscape(t(zone.notes))}</p>
              <p>${sectorEscape(sectorCopy("suggested"))}: <a href="${siteUrl("pyramids.html")}#${zone.scentSlug}">${sectorEscape(zone.scent)}</a></p>
            </div>
          </article>
        `).join("")}
      </div>
    </section>
    <section class="sector-ask">
      <h2>${sectorEscape(sectorCopy("listen"))}</h2>
      <p>${sectorEscape(sectorCopy("listenBody"))}</p>
      <a class="sector-cta" href="${siteUrl("inquiry.html")}">${sectorEscape(sectorCopy("cta"))}</a>
      <a class="finder-entry" href="${siteUrl("finder.html")}">${state.lang === "en" ? "Find a scent in three questions" : "Üç soruyla koku bulun"}</a>
    </section>
    <nav class="sector-near" aria-label="${sectorEscape(sectorCopy("other"))}">
      ${sectorTile(prev, { near: true, dir: sectorCopy("prev") })}
      ${sectorTile(next, { near: true, dir: sectorCopy("next") })}
    </nav>
  `;
}

function armSectorBars() {
  const root = document.getElementById("sector-root");
  if (!root) return;
  const sections = root.querySelectorAll("[data-anim]");
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || typeof IntersectionObserver !== "function") {
    sections.forEach((section) => section.removeAttribute("data-wait"));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.removeAttribute("data-wait");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.35 });
  sections.forEach((section) => {
    section.setAttribute("data-wait", "");
    observer.observe(section);
  });
}

function bindSectorPage() {
  document.querySelectorAll("[data-sector]").forEach((button) => {
    button.addEventListener("click", () => openSector(button.dataset.sector));
  });
  const back = document.getElementById("sector-back");
  if (back) back.addEventListener("click", closeSector);
  armSectorBars();
}

function renderSectors() {
  const data = state.site.sectors;
  if (!state.openSector) {
    const hash = decodeURIComponent(location.hash.replace(/^#/, ""));
    if (data.items.some((item) => item.id === hash)) state.openSector = hash;
  }
  const openIndex = data.items.findIndex((item) => item.id === state.openSector);
  const open = openIndex >= 0 ? data.items[openIndex] : null;
  document.title = `${open ? t(open.name) : t(data.title)} — Joy Scent`;
  document.querySelector('meta[name="description"]').setAttribute("content", open ? t(open.feel) : t(data.intro));
  const root = document.getElementById("sector-root");
  if (!open) {
    root.innerHTML = renderSectorList();
  } else {
    const prev = data.items[(openIndex + data.items.length - 1) % data.items.length];
    const next = data.items[(openIndex + 1) % data.items.length];
    root.innerHTML = renderSectorDetail(open, prev, next);
    window.scrollTo({ top: 0, behavior: "auto" });
  }
  bindSectorPage();
}

function storyParagraphs(value) {
  return [].concat(t(value)).map((line) => `<p>${line}</p>`).join("");
}

function renderStory() {
  const data = state.site.story;
  document.title = `${t(data.title)} — Joy Scent`;
  document.querySelector('meta[name="description"]').setAttribute("content", t(data.intro));
  document.getElementById("main").innerHTML = `
    <section class="founder-hero founder-wrap">
      <div class="founder-hero-title">
        <p class="founder-label">${t(data.title)}</p>
        <h1>${t(data.hero.title)}</h1>
      </div>
      <figure class="founder-portrait">
        <img src="${imageUrl(data.portrait)}" width="1135" height="1409" alt="${data.hero.name}, ${t(data.hero.role)}" />
        <figcaption><strong>${data.hero.name}</strong><span>${t(data.hero.role)}</span></figcaption>
      </figure>
      <p class="founder-lead">${t(data.intro)}</p>
    </section>

    <section class="founder-beginning founder-wrap">
      <div class="founder-split" data-reveal>
        <h2>${t(data.beginning.title)}</h2>
        <div class="founder-text">${storyParagraphs(data.beginning.body)}</div>
      </div>
      <ol class="founder-timeline" data-reveal>
        ${data.timeline.map((item) => `<li><strong>${t(item.year)}</strong><span>${t(item)}</span></li>`).join("")}
      </ol>
    </section>

    <section class="founder-band">
      <img src="${imageUrl(data.luxury.image)}" alt="" loading="lazy" />
      <div class="founder-band-copy" data-reveal>
        <h2>${t(data.luxury.title)}</h2>
        ${storyParagraphs(data.luxury.body)}
      </div>
    </section>

    <section class="founder-journey">
      <div class="founder-wrap founder-split" data-reveal>
        <div>
          <h2>${t(data.journey.title)}</h2>
          <p class="founder-lead">${t(data.journey.lead)}</p>
        </div>
        <div>
          <ol class="founder-steps">
            ${data.journey.steps.map((step) => `<li>${t(step)}</li>`).join("")}
          </ol>
          <p class="founder-journey-close">${t(data.journey.close)}</p>
        </div>
      </div>
    </section>

    <section class="founder-palette">
      <div class="founder-wrap founder-split" data-reveal>
        <h2>${t(data.palette.title)}</h2>
        <div class="founder-text">
          ${storyParagraphs(data.palette.body)}
          <a class="founder-link" href="${siteUrl("pyramids.html")}">${t(data.palette.link)}</a>
        </div>
      </div>
      <ul class="founder-notes">
        ${data.palette.notes.map((note) => `
          <li><img src="${imageUrl(note.image)}" alt="" loading="lazy" /><span>${t(note.name)}</span></li>
        `).join("")}
      </ul>
    </section>

    <section class="founder-band is-tall">
      <img src="${imageUrl(data.whole.image)}" alt="" loading="lazy" />
      <div class="founder-band-copy" data-reveal>
        <h2>${t(data.whole.title)}</h2>
        ${storyParagraphs(data.whole.body)}
        <a class="founder-link" href="${siteUrl("method.html")}">${t(data.whole.link)}</a>
      </div>
    </section>

    <section class="founder-trust founder-wrap" data-reveal>
      <h2>${t(data.trust.title)}</h2>
      <ul>
        ${data.trust.items.map((item) => `<li><strong>${t(item.name)}</strong><span>${t(item)}</span></li>`).join("")}
      </ul>
    </section>

    <section class="founder-identity founder-wrap">
      <div class="founder-split" data-reveal>
        <h2>${t(data.identity.title)}</h2>
        <div class="founder-text">${storyParagraphs(data.identity.body)}</div>
      </div>
      <blockquote data-reveal>${t(data.quote)}<cite>${data.hero.name}</cite></blockquote>
    </section>

    <section class="founder-closing">
      <img src="${imageUrl(data.closing.image)}" alt="" loading="lazy" />
      <div data-reveal>
        <h2>${t(data.closing.title)}</h2>
        ${storyParagraphs(data.closing.body)}
        <a class="sector-cta" href="${siteUrl("inquiry.html")}">${t(data.closing.cta)}</a>
      </div>
    </section>
  `;
  revealStory();
}

function revealStory() {
  const blocks = document.querySelectorAll("[data-reveal]");
  if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.remove("is-waiting");
      observer.unobserve(entry.target);
    });
  }, { rootMargin: "0px 0px -8% 0px" });
  blocks.forEach((block) => {
    if (block.getBoundingClientRect().top < window.innerHeight) return;
    block.classList.add("is-waiting");
    observer.observe(block);
  });
}

loadPage().catch((error) => {
  document.body.insertAdjacentHTML("afterbegin", `<p style="padding:24px;">Sayfa yüklenemedi. / The page could not be loaded.</p>`);
});
