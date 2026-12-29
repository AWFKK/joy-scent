const routeState = {
  booted: false,
  switching: false,
};

function scentIdFromLocation() {
  const parts = window.location.pathname.split("/").filter(Boolean);
  const scentIndex = parts.lastIndexOf("scent");
  if (scentIndex !== -1 && parts[scentIndex + 1] && parts[scentIndex + 1] !== "scent.html") {
    return parts[scentIndex + 1];
  }
  if (/\/scent\.html$/.test(window.location.pathname) || parts[parts.length - 1] === "scent.html") {
    return new URLSearchParams(window.location.search).get("id");
  }
  return null;
}

function isModifiedClick(event) {
  return event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button;
}

function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function keepBannerPlaying() {
  const video = document.getElementById("banner-video");
  if (!video) return;
  video.muted = true;
  const play = video.play();
  if (play && typeof play.catch === "function") play.catch(() => {});
  if (typeof setBannerVideoReady === "function") setBannerVideoReady(video);
  if (typeof startBannerDistort === "function") startBannerDistort(video);
}

function setSoundVisible(visible) {
  const button = document.getElementById("sound-toggle");
  const audio = document.getElementById("site-audio");
  if (button) button.hidden = !visible;
  if (!visible && audio && !audio.paused) {
    audio.pause();
  }
}

function showIndexView() {
  document.body.classList.add("index-page", "is-banner-video");
  document.body.classList.remove("scent-page", "is-scent-vertical", "is-entering", "is-entered", "is-panel-open", "is-panel-full", "is-leaving");
  document.getElementById("main").hidden = false;
  document.getElementById("scent-stage").hidden = true;
  document.getElementById("scent-footer").hidden = true;
  document.getElementById("info-panel").hidden = true;
  document.getElementById("skip-link").setAttribute("href", "#main");
  setSoundVisible(true);
  if (typeof mountSoundControl === "function") mountSoundControl();
}

function showScentView() {
  document.body.classList.add("scent-page", "is-banner-video");
  document.body.classList.remove("index-page", "is-leaving");
  document.getElementById("main").hidden = true;
  document.getElementById("scent-stage").hidden = false;
  document.getElementById("scent-footer").hidden = false;
  document.getElementById("skip-link").setAttribute("href", "#scent-stage");
  setSoundVisible(false);
}

async function openScentRoute(id, options) {
  if (!id || routeState.switching) return;
  routeState.switching = true;
  const push = !options || options.push !== false;
  try {
    if (document.body.classList.contains("index-page")) {
      document.body.classList.add("is-leaving");
      await wait(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 720);
    }
    if (window.JoyScentPage) window.JoyScentPage.close();
    if (push) history.pushState({ view: "scent", id }, "", siteUrl("scent/" + id));
    showScentView();
    keepBannerPlaying();
    if (window.JoyScentPage) await window.JoyScentPage.open(id);
  } finally {
    document.body.classList.remove("is-leaving");
    routeState.switching = false;
  }
}

async function openIndexRoute(options) {
  if (routeState.switching) return;
  routeState.switching = true;
  const push = !options || options.push !== false;
  try {
    if (window.JoyScentPage) window.JoyScentPage.close();
    if (push) history.pushState({ view: "index" }, "", siteUrl("/"));
    showIndexView();
    keepBannerPlaying();
    if (window.JoyIndexPage) await window.JoyIndexPage.open();
    window.scrollTo(0, 0);
  } finally {
    routeState.switching = false;
  }
}

function bindRouteClicks() {
  document.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (!link || isModifiedClick(event)) return;
    const href = link.getAttribute("href") || "";
    const url = new URL(link.href, window.location.href);
    if (url.origin !== window.location.origin) return;

    const scentMatch = url.pathname.match(/\/scent\/([^/]+)\/?$/);
    if (scentMatch) {
      event.preventDefault();
      openScentRoute(decodeURIComponent(scentMatch[1]));
      return;
    }

    const home = siteUrl("/");
    const path = url.pathname.replace(/\/$/, "") || "/";
    const homePath = new URL(home, window.location.href).pathname.replace(/\/$/, "") || "/";
    if (path === homePath || href === "./" || href === "/" || link.classList.contains("brand")) {
      if (!document.body.classList.contains("scent-page") && !document.body.classList.contains("index-page")) return;
      if (document.body.classList.contains("index-page") && path === homePath) {
        event.preventDefault();
        return;
      }
      if (document.body.classList.contains("scent-page") || document.body.classList.contains("index-page")) {
        if (path === homePath || link.classList.contains("brand")) {
          event.preventDefault();
          openIndexRoute();
        }
      }
    }
  });

  window.addEventListener("popstate", () => {
    const id = scentIdFromLocation();
    if (id) openScentRoute(id, { push: false });
    else openIndexRoute({ push: false });
  });
}

async function bootRoute() {
  if (routeState.booted) return;
  routeState.booted = true;
  bindRouteClicks();
  const id = scentIdFromLocation();
  if (id) {
    showScentView();
    keepBannerPlaying();
    if (window.JoyIndexPage) await window.JoyIndexPage.prepare();
    if (window.JoyScentPage) await window.JoyScentPage.open(id);
    history.replaceState({ view: "scent", id }, "", window.location.href);
    return;
  }
  showIndexView();
  keepBannerPlaying();
  if (window.JoyIndexPage) await window.JoyIndexPage.open();
  history.replaceState({ view: "index" }, "", window.location.href);
}

window.JoyRoute = {
  openScent: openScentRoute,
  openIndex: openIndexRoute,
};

bootRoute().catch((error) => {
  document.body.insertAdjacentHTML("afterbegin", `<p style="padding:24px;">Sayfa yüklenemedi. / The page could not be loaded.</p>`);
});
