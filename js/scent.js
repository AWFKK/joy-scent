const LANG_KEY = "joyscent-lang";
const CART_KEY = "joyscent-cart";
const ENTER_MS = 2000;
const PANEL_START = 0.1875;
const HANDOFF_START = 0.42;
const LERP = 0.085;

const state = {
  site: null,
  products: [],
  settings: null,
  lang: "tr",
  scent: null,
  target: 0,
  current: 0,
  max: 0,
  raf: 0,
};

function t(value) {
  if (value == null) return "";
  if (typeof value === "string") return value;
  return value[state.lang] || value.tr || value.en || "";
}

function ui(key) {
  return (state.site.ui[state.lang] && state.site.ui[state.lang][key]) || "";
}

function scentIdFromPath() {
  const parts = window.location.pathname.split("/").filter(Boolean);
  const scentIndex = parts.lastIndexOf("scent");
  if (scentIndex !== -1 && parts[scentIndex + 1] && parts[scentIndex + 1] !== "scent.html") {
    return parts[scentIndex + 1];
  }
  return new URLSearchParams(window.location.search).get("id");
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function viewport() {
  return document.documentElement.clientWidth || window.innerWidth;
}

function isVerticalScent() {
  return window.matchMedia("(max-width: 980px)").matches;
}

async function loadScent() {
  const payload = await loadBootstrap();
  state.site = payload.site;
  state.products = payload.products || [];
  state.settings = payload.settings || {};
  state.lang = localStorage.getItem(LANG_KEY) || state.site.brand.defaultLanguage || "tr";
  const id = scentIdFromPath();
  state.scent = state.site.scents.find((item) => item.id === id) || state.site.scents[0];
  bindEvents();
  render();
  document.body.classList.add("is-entering");
  window.setTimeout(() => {
    document.body.classList.remove("is-entering");
    document.body.classList.add("is-entered");
  }, ENTER_MS);
  if (isVerticalScent()) syncVerticalScent();
  else tick();
}

function bindEvents() {
  bindSiteChrome();
  document.getElementById("scent-info").addEventListener("click", () => {
    document.getElementById("info-panel").hidden = false;
  });
  document.getElementById("info-close").addEventListener("click", () => {
    document.getElementById("info-panel").hidden = true;
  });
  if (isVerticalScent()) {
    document.body.classList.add("is-scent-vertical");
    window.addEventListener("scroll", syncVerticalScent, { passive: true });
    window.addEventListener("resize", () => {
      if (!isVerticalScent()) window.location.reload();
      else syncVerticalScent();
    });
    return;
  }
  window.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("keydown", onKey);
  let touchX = 0;
  let touchY = 0;
  window.addEventListener("touchstart", (event) => {
    touchX = event.touches[0].clientX;
    touchY = event.touches[0].clientY;
  }, { passive: true });
  window.addEventListener("touchmove", (event) => {
    const point = event.touches[0];
    const dx = touchX - point.clientX;
    const dy = touchY - point.clientY;
    const delta = Math.abs(dx) > Math.abs(dy) ? dx : dy;
    if (Math.abs(delta) < 2) return;
    event.preventDefault();
    state.target = clamp(state.target + delta, 0, state.max);
    touchX = point.clientX;
    touchY = point.clientY;
  }, { passive: false });
  window.addEventListener("resize", () => {
    if (isVerticalScent()) {
      window.location.reload();
      return;
    }
    measure();
    applyScroll(state.current);
  });
}

function syncVerticalScent() {
  if (!isVerticalScent()) return;
  document.body.classList.add("is-scent-vertical", "is-panel-open");
  document.body.classList.remove("is-panel-full");
  const flow = document.getElementById("scent-flow");
  if (flow) flow.style.transform = "none";
  const panel = document.getElementById("gray-panel");
  if (panel) panel.style.width = "100%";
  document.querySelectorAll(".scent-flow-section").forEach((section) => {
    const rect = section.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.88 && rect.bottom > 80) section.classList.add("is-in");
  });
  const products = document.querySelector(".scent-products-section");
  if (products && products.classList.contains("is-in")) revealProducts();
  const notes = document.querySelector(".scent-notes-section");
  const discover = document.querySelector(".discover-more");
  if (discover) discover.classList.toggle("is-in", Boolean(notes && notes.classList.contains("is-in")));
  const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const fill = document.getElementById("scroll-progress");
  if (fill) fill.style.width = `${Math.min(100, (window.scrollY / max) * 100)}%`;
}

function onWheel(event) {
  event.preventDefault();
  const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
  state.target = clamp(state.target + delta, 0, state.max);
}

function onKey(event) {
  const step = viewport() * 0.18;
  if (event.key === "ArrowRight" || event.key === "ArrowDown") {
    event.preventDefault();
    state.target = clamp(state.target + step, 0, state.max);
  }
  if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
    event.preventDefault();
    state.target = clamp(state.target - step, 0, state.max);
  }
}

function measure() {
  const width = viewport();
  document.documentElement.style.setProperty("--scent-vw", `${width}px`);
  const sections = document.querySelectorAll(".scent-flow-section").length;
  state.max = width * (sections + HANDOFF_START);
  state.target = clamp(state.target, 0, state.max);
  state.current = clamp(state.current, 0, state.max);
}

function tick() {
  state.current += (state.target - state.current) * LERP;
  if (Math.abs(state.target - state.current) < 0.15) state.current = state.target;
  applyScroll(state.current);
  state.raf = window.requestAnimationFrame(tick);
}

function applyScroll(scroll) {
  const stage = document.getElementById("main");
  if (stage && (stage.scrollLeft || stage.scrollTop)) {
    stage.scrollLeft = 0;
    stage.scrollTop = 0;
  }
  const vw = viewport();
  const panelProgress = clamp(scroll / vw, 0, 1);
  const panelWidth = vw * (PANEL_START + (1 - PANEL_START) * panelProgress);
  const panel = document.getElementById("gray-panel");
  panel.style.width = `${panelWidth}px`;
  panel.style.setProperty("--panel-progress", String(panelProgress));
  document.body.classList.toggle("is-panel-open", panelProgress > 0.18);
  document.body.classList.toggle("is-panel-full", panelProgress >= 0.995);

  const flow = document.getElementById("scent-flow");
  const flowStart = vw * HANDOFF_START;
  const flowShift = Math.max(0, scroll - flowStart);
  flow.style.transform = `translate3d(${vw - flowShift}px, 0, 0)`;

  document.querySelectorAll(".scent-flow-section").forEach((section, index) => {
    const enterAt = flowStart + index * vw - vw * 0.28;
    const visible = scroll >= enterAt;
    section.classList.toggle("is-in", visible);
  });

  const products = document.querySelector(".scent-products-section");
  if (products && products.classList.contains("is-in")) revealProducts();

  const notes = document.querySelector(".scent-notes-section");
  const discover = document.querySelector(".discover-more");
  if (discover) discover.classList.toggle("is-in", Boolean(notes && notes.classList.contains("is-in")));

  const fill = document.getElementById("scroll-progress");
  if (fill) fill.style.width = `${state.max ? (scroll / state.max) * 100 : 0}%`;

  document.body.dataset.scroll = String(Math.round(scroll));
  document.body.dataset.panelWidth = String(Math.round(panelWidth));
  document.body.dataset.panelProgress = panelProgress.toFixed(3);
}

function revealProducts() {
  document.querySelectorAll(".scent-products-section .product-reveal").forEach((card, index) => {
    card.style.setProperty("--reveal-delay", `${index * 100}ms`);
    card.classList.add("is-in");
  });
}

function cart() {
  return JSON.parse(localStorage.getItem(CART_KEY) || "[]");
}

function addToCart(productId) {
  const items = cart();
  const existing = items.find((item) => item.id === productId);
  if (existing) existing.quantity += 1;
  else items.push({ id: productId, quantity: 1 });
  localStorage.setItem(CART_KEY, JSON.stringify(items));
}

function setLanguage(lang) {
  state.lang = lang;
  localStorage.setItem(LANG_KEY, lang);
  render();
}

function scentImage(scent, key) {
  return (scent.images && scent.images[key]) || scent.image;
}

function storyBlocks(scent, site) {
  return [
    {
      layout: "layout-one",
      heading: t(scent.family) || ui("fragranceLabel"),
      subheading: t(scent.name),
      detail: `${t(scent.line)} ${t(scent.familyText)}`.trim(),
      image: scentImage(scent, "detail"),
    },
    {
      layout: "layout-two",
      heading: ui("inspirationLabel"),
      subheading: t(scent.sector),
      detail: t(site.hero.mission),
      image: scentImage(scent, "space"),
    },
    {
      layout: "layout-three",
      heading: ui("designLabel"),
      subheading: t(site.method.title),
      detail: t(site.method.selection) || t(site.hero.service),
      image: scentImage(scent, "design"),
    },
    {
      layout: "layout-four",
      heading: ui("characterLabel"),
      subheading: t(scent.sector),
      detail: t(site.hero.service),
      image: scentImage(scent, "character"),
    },
  ];
}

function shopProducts() {
  const byScent = {
    "white-tea": ["p-portable-diffuser", "p-compact-diffuser", "p-venue-service"],
    lavender: ["p-compact-diffuser", "p-room-diffuser", "p-venue-service"],
    jasmine: ["p-portable-diffuser", "p-room-diffuser", "p-venue-service"],
    bergamot: ["p-compact-diffuser", "p-portable-diffuser", "p-venue-service"],
    cedar: ["p-room-diffuser", "p-compact-diffuser", "p-venue-service"],
    "green-tea": ["p-portable-diffuser", "p-compact-diffuser", "p-venue-service"],
    amber: ["p-room-diffuser", "p-portable-diffuser", "p-venue-service"],
    citrus: ["p-compact-diffuser", "p-room-diffuser", "p-venue-service"],
    vetiver: ["p-portable-diffuser", "p-room-diffuser", "p-venue-service"],
  };
  const preferred = byScent[state.scent && state.scent.id] || [];
  const ranked = preferred
    .map((id) => state.products.find((product) => product.id === id))
    .filter(Boolean);
  if (ranked.length) return ranked.slice(0, 3);
  const forSale = state.products.filter((product) => product.forSale);
  const rest = state.products.filter((product) => !product.forSale);
  return [...forSale, ...rest].slice(0, 3);
}

function render() {
  const site = state.site;
  const scent = state.scent;
  document.documentElement.lang = state.lang;
  document.title = `${t(scent.name)} — Joy Scent`;
  document.querySelector('meta[name="description"]').setAttribute("content", t(scent.line));
  document.getElementById("skip-link").textContent = ui("skip");
  renderBrand(site);
  document.getElementById("menu-toggle").setAttribute("aria-label", ui("menu"));
  document.getElementById("banner-hint").textContent = ui("scroll");
  document.getElementById("scent-info").textContent = ui("infoLabel") || "Info";
  document.getElementById("info-close").textContent = ui("close");
  document.getElementById("info-panel-copy").innerHTML = `
    <p>${t(site.contact.title)}</p>
    <p>${t(site.contact.intro)}</p>
    <p>${site.contact.phone}</p>
    <p>${site.contact.email}</p>
    <p>${site.contact.address}</p>
  `;
  document.getElementById("hero-video").style.backgroundImage = `url('${assetUrl(scentImage(scent, "hero"))}')`;
  document.getElementById("hero-copy").innerHTML = `
    <h1><span class="hero-line">${t(scent.name)} <small>.${scent.index}</small></span></h1>
    <p><span class="hero-line">${t(scent.sector)} · ${t(scent.line)}</span></p>
  `;
  document.getElementById("gray-copy").innerHTML = `
    <p class="gray-kicker">${t(scent.sector)}</p>
    <p>${t(scent.line)}</p>
  `;
  document.getElementById("scent-flow").innerHTML = `
    ${storyBlocks(scent, site).map((block, index) => `
      <section class="scent-flow-section scent-story-block ${block.layout}" data-block="${index + 1}">
        <div class="story-copy">
          <h2>${block.heading}</h2>
          <p class="story-sub">${block.subheading}</p>
          <p class="story-detail">${block.detail}</p>
        </div>
        <figure class="story-image" style="background-image:url('${assetUrl(block.image)}')"></figure>
        <p class="story-count">00${index + 1} — 004</p>
      </section>
    `).join("")}
    <section class="scent-flow-section scent-products-section">
      <div class="product-reveal-row">
        ${shopProducts().map((product) => productCard(product)).join("")}
      </div>
    </section>
    <section class="scent-flow-section scent-finale-section">
      <div class="story-copy">
        <h2>${ui("serviceLabel")}</h2>
        <p class="story-sub">${t(scent.name)}</p>
        <p class="story-detail">${t(site.hero.service)}</p>
      </div>
      <figure class="story-image finale-image" style="background-image:url('${assetUrl(scentImage(scent, "finale"))}')"></figure>
    </section>
    <section class="scent-flow-section scent-notes-section">
      <div class="notes-copy">
        <h2>${ui("notesTitle")}</h2>
        <article><h3>${ui("topNotes")}</h3><p>${t(scent.notes && scent.notes.head)}</p></article>
        <article><h3>${ui("heartNotes")}</h3><p>${t(scent.notes && scent.notes.heart)}</p></article>
        <article><h3>${ui("baseNotes")}</h3><p>${t(scent.notes && scent.notes.body)}</p></article>
      </div>
      <div class="notes-visual">
        <p class="notes-next">${ui("next")}</p>
        <figure class="story-image notes-image" style="background-image:url('${assetUrl(scentImage(scent, "notes"))}')"></figure>
        <a class="discover-more" href="${siteUrl("/")}" aria-label="${ui("discoverBrand")}">
          <span class="discover-more-line">${(state.site.ui[state.lang].discoverHomeLines || ["Discover", "Joy Scent"])[0]}</span>
          <span class="discover-more-line">${(state.site.ui[state.lang].discoverHomeLines || ["Discover", "Joy Scent"])[1]}</span>
        </a>
      </div>
    </section>
  `;
  renderLang();
  renderNav();
  renderMenuContact();
  document.querySelectorAll(".discover-more").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      window.location.href = link.href;
    });
  });
  bindProductActions();
  if (isVerticalScent()) syncVerticalScent();
  else {
    measure();
    applyScroll(state.current);
  }
}

function productCard(product) {
  const canBuy = product.forSale && state.settings.onlineSales;
  const action = canBuy ? ui("buy") : ui("quote");
  const image = product.image;
  return `
    <article class="product-reveal" tabindex="0">
      <div class="product-reveal-face">
        ${image ? `<img src="${assetUrl(image)}" alt="${t(product.name)}" />` : ""}
        <strong>${t(product.name)}</strong>
      </div>
      <button class="product-reveal-buy" type="button" data-product="${product.id}" data-buy="${canBuy ? "1" : "0"}">${action}</button>
    </article>
  `;
}

function bindProductActions() {
  document.querySelectorAll(".product-reveal-buy").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.dataset.buy === "1") {
        addToCart(button.dataset.product);
        window.location.href = siteUrl("checkout.html");
        return;
      }
      window.location.href = `tel:${state.site.contact.phone.replaceAll(" ", "")}`;
    });
  });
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

function renderNav() {
  renderSiteNav(state.site, state.lang, "scents");
}

function renderMenuContact() {
  renderMenuContactPanel(state.site, state.lang);
}

loadScent().catch((error) => {
  document.body.insertAdjacentHTML("afterbegin", `<p style="padding:24px;">${error.message}</p>`);
});
