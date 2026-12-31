const LANG_KEY = "joyscent-lang";

const state = {
  site: null,
  lang: "tr",
  activeScent: null,
  visibleLayer: "a",
};

function t(value) {
  if (value == null) return "";
  if (typeof value === "string") return value;
  return value[state.lang] || value.tr || value.en || "";
}

function ui(key) {
  return (state.site.ui[state.lang] && state.site.ui[state.lang][key]) || "";
}

let indexBound = false;

async function loadSite() {
  if (!state.site) {
    const payload = await loadBootstrap();
    state.site = payload.site;
    state.lang = localStorage.getItem(LANG_KEY) || state.site.brand.defaultLanguage || "tr";
  } else {
    state.lang = localStorage.getItem(LANG_KEY) || state.site.brand.defaultLanguage || "tr";
  }
  if (!indexBound) {
    bindEvents();
    indexBound = true;
  }
  render();
}

function bindEvents() {
  bindSiteChrome();
  document.getElementById("scent-list").addEventListener("mouseleave", restoreHero);
  window.addEventListener("wheel", (event) => {
    if (!document.body.classList.contains("index-page")) return;
    if (document.documentElement.scrollHeight <= window.innerHeight + 2) event.preventDefault();
  }, { passive: false });
}

function setLanguage(lang) {
  state.lang = lang;
  localStorage.setItem(LANG_KEY, lang);
  render();
}

function render() {
  const site = state.site;
  document.documentElement.lang = state.lang;
  document.title = t(site.meta).title;
  document.querySelector('meta[name="description"]').setAttribute("content", t(site.meta).description);
  document.getElementById("skip-link").textContent = ui("skip");
  renderBrand(site);
  document.getElementById("menu-toggle").setAttribute("aria-label", ui("menu"));
  document.getElementById("banner-hint").innerHTML = `<span class="banner-quote">${ui("founderQuote")}</span><span class="banner-sign">${ui("founderSign")}</span>`;
  const discoverBrand = document.getElementById("discover-brand");
  if (discoverBrand) discoverBrand.textContent = ui("discoverBrand");
  renderLang();
  renderNav();
  renderHero();
  renderScents();
  renderMenuContact();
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

function bannerMode() {
  return state.site.hero.backgroundMode === "images" ? "images" : "video";
}

function sameAsset(left, right) {
  try {
    return new URL(left, window.location.href).pathname === new URL(right, window.location.href).pathname;
  } catch (error) {
    return left === right;
  }
}

function playBannerVideo(video) {
  if (!video) return;
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.setAttribute("muted", "");
  video.setAttribute("playsinline", "");
  video.setAttribute("webkit-playsinline", "");
  const attempt = () => {
    if (document.hidden || !state.site || bannerMode() !== "video") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const play = video.play();
    if (play && typeof play.catch === "function") play.catch(() => {});
  };
  attempt();
  if (video.readyState < 2) video.addEventListener("loadeddata", attempt, { once: true });
  if (typeof setBannerVideoReady === "function") setBannerVideoReady(video);
}

function renderHero() {
  const videoMode = bannerMode() === "video";
  document.body.classList.toggle("is-banner-video", videoMode);
  document.body.classList.toggle("is-banner-images", !videoMode);
  const video = document.getElementById("banner-video");
  if (video) {
    const source = video.querySelector("source");
    const desktopVideo = state.site.hero.video || "assets/video/index-loop.mp4";
    const mobileVideo = state.site.hero.videoMobile || "assets/video/index-loop-mobile.mp4";
    const videoSrc = assetUrl(window.matchMedia("(max-width: 980px)").matches ? mobileVideo : desktopVideo);
    const posterSrc = assetUrl(state.site.hero.poster || "assets/video/index-loop-poster.jpg");
    const currentSrc = video.currentSrc || (source && source.getAttribute("src")) || video.getAttribute("src") || "";
    if (source && !sameAsset(currentSrc, videoSrc)) {
      if (typeof resetBannerVideoReady === "function") resetBannerVideoReady();
      source.removeAttribute("media");
      source.setAttribute("src", videoSrc);
      video.load();
    }
    if (!sameAsset(video.poster || "", posterSrc)) video.poster = posterSrc;
    if (videoMode) playBannerVideo(video);
    else video.pause();
  }
  if (videoMode) startBannerDistort(video);
  else stopBannerDistort();
  if (!videoMode && !state.activeScent) setBannerImage(state.site.hero.image, false);
}

function renderScents() {
  document.getElementById("scent-list").innerHTML = state.site.scents.map((scent) => `
    <li>
      <a href="${siteUrl("scent/" + scent.id)}" data-scent="${scent.id}" aria-label="${t(scent.name)}, ${t(scent.sector)}">
        <span class="scent-index">.${scent.index}</span>
        <span class="scent-name">${t(scent.name)}</span>
        <span class="scent-place">${t(scent.sector)}</span>
      </a>
    </li>`).join("");
  document.querySelectorAll("#scent-list a").forEach((link) => {
    const scent = state.site.scents.find((item) => item.id === link.dataset.scent);
    link.addEventListener("mouseenter", () => showScent(scent, true));
    link.addEventListener("focus", () => showScent(scent, true));
    link.addEventListener("click", (event) => openScent(event, link.href));
  });
}

function showScent(scent, animate) {
  state.activeScent = scent.id;
  if (bannerMode() === "images") setBannerImage(scent.image, animate);
  document.querySelectorAll("#scent-list a").forEach((link) => {
    link.classList.toggle("is-active", link.dataset.scent === scent.id);
  });
}

function restoreHero() {
  if (window.matchMedia("(hover: none)").matches) return;
  state.activeScent = null;
  if (bannerMode() === "images") setBannerImage(state.site.hero.image, true);
  document.querySelectorAll("#scent-list a").forEach((link) => link.classList.remove("is-active"));
}

function setBannerImage(src, animate) {
  const layerA = document.getElementById("banner-layer-a");
  const layerB = document.getElementById("banner-layer-b");
  const incoming = state.visibleLayer === "a" ? layerB : layerA;
  const outgoing = state.visibleLayer === "a" ? layerA : layerB;
  incoming.style.backgroundImage = `url("${imageUrl(src)}")`;
  incoming.classList.add("is-visible");
  outgoing.classList.remove("is-visible");
  state.visibleLayer = state.visibleLayer === "a" ? "b" : "a";
  if (!animate) outgoing.classList.remove("is-visible");
}

function openScent(event, href) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const id = href.split("/").filter(Boolean).pop();
  if (window.JoyRoute) window.JoyRoute.openScent(id);
  else window.location.href = href;
}

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) playBannerVideo(document.getElementById("banner-video"));
});
window.addEventListener("pageshow", () => {
  playBannerVideo(document.getElementById("banner-video"));
});
window.addEventListener("touchstart", () => {
  playBannerVideo(document.getElementById("banner-video"));
}, { passive: true, once: true });

window.JoyIndexPage = {
  prepare: loadSite,
  open: loadSite,
};

if (!document.getElementById("scent-stage")) {
  loadSite().catch((error) => {
    document.body.insertAdjacentHTML("afterbegin", `<p style="padding:24px;">Sayfa yüklenemedi. / The page could not be loaded.</p>`);
  });
}
