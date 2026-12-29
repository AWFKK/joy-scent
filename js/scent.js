(function () {
const LANG_KEY = "joyscent-lang";
const CART_KEY = "joyscent-cart";
const ENTER_MS = 2000;
const PANEL_START = 0.1875;
const HANDOFF_START = 0.08;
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

let scentBound = false;
let scentEnterTimer = 0;

async function loadScent(id) {
  if (!state.site) {
    const payload = await loadBootstrap();
    state.site = payload.site;
    state.products = payload.products || [];
    state.settings = payload.settings || {};
  }
  state.lang = localStorage.getItem(LANG_KEY) || state.site.brand.defaultLanguage || "tr";
  const scentId = id || scentIdFromPath();
  const found = state.site.scents.find((item) => item.id === scentId);
  if (scentId && !found) {
    window.location.replace(siteUrl("/"));
    return;
  }
  state.scent = found || state.site.scents[0];
  state.target = 0;
  state.current = 0;
  if (!scentBound) {
    bindEvents();
    scentBound = true;
  }
  render();
  document.body.classList.remove("is-entered");
  document.body.classList.add("is-entering");
  window.clearTimeout(scentEnterTimer);
  scentEnterTimer = window.setTimeout(() => {
    document.body.classList.remove("is-entering");
    document.body.classList.add("is-entered");
  }, ENTER_MS);
  if (state.raf) window.cancelAnimationFrame(state.raf);
  state.raf = 0;
  if (isVerticalScent()) {
    window.scrollTo(0, 0);
    syncVerticalScent();
  } else tick();
}

function closeScent() {
  window.clearTimeout(scentEnterTimer);
  if (state.raf) window.cancelAnimationFrame(state.raf);
  state.raf = 0;
  state.target = 0;
  state.current = 0;
  document.body.classList.remove("is-entering", "is-entered", "is-scent-vertical", "is-panel-open", "is-panel-full");
  const info = document.getElementById("info-panel");
  if (info) info.hidden = true;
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
      if (!document.body.classList.contains("scent-page")) return;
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
    if (!document.body.classList.contains("scent-page")) return;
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
    if (!document.body.classList.contains("scent-page")) return;
    if (isVerticalScent()) {
      window.location.reload();
      return;
    }
    measure();
    applyScroll(state.current);
  });
}

function syncVerticalScent() {
  if (!document.body.classList.contains("scent-page") || !isVerticalScent()) return;
  document.body.classList.add("is-scent-vertical", "is-panel-open");
  document.body.classList.remove("is-panel-full");
  const header = document.querySelector(".site-header");
  if (header) header.classList.toggle("is-scrolled", window.scrollY > 24);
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
  revealScentImages();
  updateScentImageParallax();
}

function onWheel(event) {
  if (!document.body.classList.contains("scent-page")) return;
  event.preventDefault();
  const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
  state.target = clamp(state.target + delta, 0, state.max);
}

function onKey(event) {
  if (!document.body.classList.contains("scent-page")) return;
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
  if (!document.body.classList.contains("scent-page")) {
    state.raf = 0;
    return;
  }
  state.current += (state.target - state.current) * LERP;
  if (Math.abs(state.target - state.current) < 0.15) state.current = state.target;
  applyScroll(state.current);
  state.raf = window.requestAnimationFrame(tick);
}

function applyScroll(scroll) {
  const stage = document.getElementById("scent-stage");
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
  revealScentImages();
  updateScentImageParallax();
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
  return (scent.images && scent.images[key]) || scent.hero || scent.image;
}

function scentStory(block, layout) {
  return {
    layout,
    heading: t(block && block.heading),
    subheading: t(block && block.sub),
    detail: t(block && block.detail),
    image: (block && block.image) || "",
    focus: block && block.focus,
  };
}

function storyBlocks(scent) {
  const layouts = ["layout-one", "layout-two", "layout-three"];
  return (scent.story || []).slice(0, layouts.length).map((block, index) => scentStory(block, layouts[index]));
}

function storyMedia(block) {
  const focus = block.focus ? ` data-focus="${block.focus}"` : "";
  return `<span class="story-image-pan"><span class="story-image-media" data-bg="${imageUrl(block.image)}"${focus}></span></span>`;
}

function shopProducts() {
  const preferred = (state.scent && state.scent.products) || [];
  const ranked = preferred
    .map((id) => state.products.find((product) => product.id === id))
    .filter(Boolean);
  if (ranked.length) return ranked.slice(0, 3);
  const forSale = state.products.filter((product) => product.forSale);
  const rest = state.products.filter((product) => !product.forSale);
  return [...forSale, ...rest].slice(0, 3);
}

function playScentVideo(video) {
  if (!video) return;
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.setAttribute("muted", "");
  video.setAttribute("playsinline", "");
  video.setAttribute("webkit-playsinline", "");
  const attempt = () => {
    if (document.hidden) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const play = video.play();
    if (play && typeof play.catch === "function") play.catch(() => {});
  };
  attempt();
  if (video.readyState < 2) video.addEventListener("loadeddata", attempt, { once: true });
  if (typeof setBannerVideoReady === "function") setBannerVideoReady(video);
}

function nextScent() {
  const list = (state.site && state.site.scents) || [];
  const index = Math.max(0, list.findIndex((item) => item.id === state.scent.id));
  return list[(index + 1) % list.length] || state.scent;
}

function startScentBanner() {
  const video = document.getElementById("banner-video");
  const layer = document.getElementById("banner-layer-a");
  document.body.classList.remove("is-banner-images");
  if (layer) {
    layer.style.backgroundImage = "";
    layer.classList.remove("is-visible");
  }
  if (!video) return;
  document.body.classList.add("is-banner-video");
  const source = video.querySelector("source");
  if (source && state.site && state.site.hero) {
    const desktopVideo = state.site.hero.video || "assets/video/index-loop.mp4";
    const mobileVideo = state.site.hero.videoMobile || "assets/video/index-loop-mobile.mp4";
    const next = assetUrl(window.matchMedia("(max-width: 980px)").matches ? mobileVideo : desktopVideo);
    const current = video.currentSrc || source.getAttribute("src") || "";
    let same = current === next;
    try {
      same = new URL(current, window.location.href).pathname === new URL(next, window.location.href).pathname;
    } catch (error) {}
    if (!same) {
      if (typeof resetBannerVideoReady === "function") resetBannerVideoReady();
      source.removeAttribute("media");
      source.setAttribute("src", next);
      video.load();
    }
  }
  playScentVideo(video);
  startBannerDistort(video);
}

function nextScentHref() {
  return siteUrl(`scent/${nextScent().id}`);
}

function nextScentLink() {
  const next = nextScent();
  const lines = state.lang === "en" ? ["Discover", t(next.name)] : ["Keşfedin", t(next.name)];
  return `
    <a class="scent-next-link" href="${nextScentHref()}">
      <span class="scent-next-title">
        <span>${lines[0]}</span>
        <span>${lines[1]}</span>
      </span>
    </a>
  `;
}

function escapeScentText(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function splitScentLines(element, lineClass) {
  const text = element.textContent.replace(/\s+/g, " ").trim();
  if (!text) return;
  const width = element.clientWidth;
  const words = text.split(" ");
  const lines = [];
  let current = [];
  const probe = document.createElement("span");
  probe.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap;";
  element.textContent = "";
  element.appendChild(probe);
  words.forEach((word) => {
    const next = current.concat(word).join(" ");
    probe.textContent = next;
    if (current.length && width && probe.offsetWidth > width) {
      lines.push(current.join(" "));
      current = [word];
    } else {
      current.push(word);
    }
  });
  if (current.length) lines.push(current.join(" "));
  probe.remove();
  element.innerHTML = lines.map((line, index) => (
    `<span class="${lineClass}" style="--line:${index}"><span>${escapeScentText(line)}</span></span>`
  )).join("");
}

function revealScentImages() {
  document.querySelectorAll(".story-image-media[data-bg]").forEach((media) => {
    if (media.style.backgroundImage) return;
    const rect = media.getBoundingClientRect();
    const nearVertically = rect.bottom >= -240 && rect.top <= window.innerHeight + 240;
    const nearHorizontally = rect.right >= -240 && rect.left <= window.innerWidth + 240;
    if (!nearVertically || !nearHorizontally) return;
    media.style.backgroundImage = `url('${media.dataset.bg}')`;
    if (media.dataset.focus) media.style.backgroundPosition = media.dataset.focus;
  });
}

function updateScentImageParallax() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const landscape = window.innerWidth / window.innerHeight > 1;
  document.querySelectorAll(".story-image-pan").forEach((pan) => {
    const rect = pan.parentElement.getBoundingClientRect();
    if (landscape) {
      if (rect.left >= window.innerWidth || rect.left + rect.width <= 0) return;
      const progress = Math.max(0, Math.min((window.innerWidth - rect.left) / window.innerWidth, 1));
      const shift = 10 * ((rect.left + (rect.width - 100) * progress - window.innerWidth / 2) / (window.innerWidth / 2));
      pan.style.transform = `translate3d(${shift}%, 0, 0)`;
      return;
    }
    if (rect.top >= window.innerHeight || rect.top + rect.height <= 0) return;
    const progress = Math.max(0, Math.min((window.innerHeight - rect.top) / window.innerHeight, 1));
    const shift = 10 * ((rect.top + (rect.height - 100) * progress - window.innerHeight / 2) / (window.innerHeight / 2));
    pan.style.transform = `translate3d(0, ${shift}%, 0)`;
  });
}

function prepareScentReveals() {
  document.querySelectorAll(".story-copy h2, .notes-copy h2, .notes-copy h3").forEach((element) => {
    splitScentLines(element, "reveal-title");
  });
  document.querySelectorAll(".story-copy p, .notes-copy p").forEach((element) => {
    splitScentLines(element, "reveal-paragraph");
  });
  document.querySelectorAll(".notes-copy article").forEach((article, index) => {
    article.style.setProperty("--reveal-delay", `${index * 150}ms`);
  });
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
  document.getElementById("scent-banner-hint").textContent = ui("scroll");
  document.getElementById("scent-info").textContent = ui("infoLabel") || "Info";
  document.getElementById("info-close").textContent = ui("close");
  document.getElementById("info-panel-copy").innerHTML = `
    <p>${t(site.contact.title)}</p>
    <p>${t(site.contact.intro)}</p>
    <p>${site.contact.phone}</p>
    <p>${site.contact.email}</p>
    <p>${site.contact.address}</p>
  `;
  startScentBanner();
  const notes = scent.notes || {};
  const keyNotes = t(scent.keyNotes);
  const heroSubtitle = Array.isArray(keyNotes) && keyNotes.length
    ? keyNotes.join(", ")
    : [t(notes.head), t(notes.heart), t(notes.body)].filter(Boolean).join(", ");
  const finale = scentStory(scent.finale, "layout-four");
  document.getElementById("hero-copy").innerHTML = `
    <h1><span class="hero-line">${t(scent.name)} <small>.${scent.index}</small></span></h1>
    <p><span class="hero-line">${heroSubtitle}</span></p>
    <p class="scent-hero-scroll">${ui("scroll")}</p>
  `;
  document.getElementById("gray-copy").innerHTML = "";
  document.getElementById("scent-flow").innerHTML = `
    ${storyBlocks(scent).map((block, index) => `
      <section class="scent-flow-section scent-story-block ${block.layout}" data-block="${index + 1}">
        <div class="story-copy">
          <h2>${block.heading}</h2>
          <p class="story-sub">${block.subheading}</p>
          <p class="story-detail">${block.detail}</p>
        </div>
        <figure class="story-image">${storyMedia(block)}</figure>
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
        <h2>${finale.heading}</h2>
        <p class="story-sub">${finale.subheading}</p>
        <p class="story-detail">${finale.detail}</p>
      </div>
      <figure class="story-image finale-image">${storyMedia(finale)}</figure>
      <p class="story-count">004 — 004</p>
    </section>
    <section class="scent-flow-section scent-notes-section">
      <div class="notes-copy">
        ${[t(scent.notes && scent.notes.head), t(scent.notes && scent.notes.heart), t(scent.notes && scent.notes.body)].some(Boolean) ? `
        <h2>${ui("notesTitle")}</h2>
        <article><h3>${ui("topNotes")}</h3><p>${t(scent.notes && scent.notes.head)}</p></article>
        <article><h3>${ui("heartNotes")}</h3><p>${t(scent.notes && scent.notes.heart)}</p></article>
        <article><h3>${ui("baseNotes")}</h3><p>${t(scent.notes && scent.notes.body)}</p></article>
        ` : ""}
      </div>
      <div class="notes-visual">
        <a class="notes-next" href="${nextScentHref()}" aria-label="${ui("next")}: ${t(nextScent().name)}">${ui("next")}</a>
        <figure class="story-image notes-image">${storyMedia({ image: scentImage(scent, "notes") })}</figure>
        <a class="discover-more" href="${siteUrl("method.html")}" aria-label="${ui("discoverBrand")}">
          <span class="discover-more-line">${(state.site.ui[state.lang].discoverHomeLines || ["Discover", "Joy Scent"])[0]}</span>
          <span class="discover-more-line">${(state.site.ui[state.lang].discoverHomeLines || ["Discover", "Joy Scent"])[1]}</span>
        </a>
        ${isVerticalScent() ? nextScentLink() : ""}
      </div>
    </section>
  `;
  renderLang();
  renderNav();
  renderMenuContact();
  bindProductActions();
  prepareScentReveals();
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
        ${image ? `<img src="${imageUrl(image)}" alt="${t(product.name)}" loading="lazy" decoding="async" />` : ""}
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
      const scentId = state.scent && state.scent.id ? `&scent=${encodeURIComponent(state.scent.id)}` : "";
      window.location.href = siteUrl(`quote.html?product=${encodeURIComponent(button.dataset.product)}${scentId}`);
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

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) playScentVideo(document.getElementById("banner-video"));
});
window.addEventListener("pageshow", () => {
  playScentVideo(document.getElementById("banner-video"));
});
window.addEventListener("touchstart", () => {
  playScentVideo(document.getElementById("banner-video"));
}, { passive: true, once: true });

window.JoyScentPage = {
  open: loadScent,
  close: closeScent,
};

if (!document.getElementById("scent-list")) {
  loadScent().catch((error) => {
    document.body.insertAdjacentHTML("afterbegin", `<p style="padding:24px;">Sayfa yüklenemedi. / The page could not be loaded.</p>`);
  });
}
})();
