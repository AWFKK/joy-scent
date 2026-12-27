const LANG_KEY = "joyscent-lang";

const state = {
  site: null,
  lang: "tr",
  index: 0,
  locked: false,
  touchY: null,
  wheelDelta: 0,
  wheelTimer: 0,
  leaveTimer: 0,
};

function t(value) {
  if (value == null) return "";
  if (typeof value === "string") return value;
  return value[state.lang] || value.tr || value.en || "";
}

function ui(key) {
  return (state.site.ui[state.lang] && state.site.ui[state.lang][key]) || "";
}

async function loadMethod() {
  const payload = await loadBootstrap();
  state.site = payload.site;
  state.lang = localStorage.getItem(LANG_KEY) || state.site.brand.defaultLanguage || "tr";
  bindEvents();
  render();
}

function bindEvents() {
  bindSiteChrome();
  window.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("keydown", onKey);
  window.addEventListener("touchstart", (event) => {
    state.touchY = event.touches[0].clientY;
  }, { passive: true });
  window.addEventListener("touchend", (event) => {
    if (state.touchY == null) return;
    const delta = state.touchY - event.changedTouches[0].clientY;
    state.touchY = null;
    if (Math.abs(delta) < 40) return;
    go(delta > 0 ? 1 : -1);
  });
}

function onWheel(event) {
  event.preventDefault();
  state.wheelDelta += event.deltaY;
  window.clearTimeout(state.wheelTimer);
  state.wheelTimer = window.setTimeout(() => {
    state.wheelDelta = 0;
  }, 180);
  if (Math.abs(state.wheelDelta) < 48) return;
  const direction = state.wheelDelta > 0 ? 1 : -1;
  state.wheelDelta = 0;
  go(direction);
}

function onKey(event) {
  if (event.key === "ArrowDown" || event.key === "ArrowRight" || event.key === "PageDown") {
    event.preventDefault();
    go(1);
  }
  if (event.key === "ArrowUp" || event.key === "ArrowLeft" || event.key === "PageUp") {
    event.preventDefault();
    go(-1);
  }
}

function go(direction) {
  if (state.locked) return;
  const next = state.index + direction;
  const last = state.site.method.steps.length - 1;
  if (next < 0 || next > last) return;
  state.locked = true;
  const leavingIndex = state.index;
  state.index = next;
  paintCards();
  window.clearTimeout(state.leaveTimer);
  document.querySelectorAll(".method-card.is-leaving").forEach((card) => {
    card.classList.remove("is-leaving");
  });
  if (direction < 0) {
    const leaving = document.querySelector(`.method-card[data-index="${leavingIndex}"]`);
    if (leaving) {
      leaving.classList.add("is-leaving");
      const finishLeave = (event) => {
        if (event && event.target !== leaving) return;
        leaving.classList.remove("is-leaving");
        leaving.removeEventListener("transitionend", finishLeave);
      };
      leaving.addEventListener("transitionend", finishLeave);
      state.leaveTimer = window.setTimeout(finishLeave, 1300);
    }
  }
  window.setTimeout(() => {
    state.locked = false;
  }, 1180);
}

function setLanguage(lang) {
  state.lang = lang;
  localStorage.setItem(LANG_KEY, lang);
  render();
}

function render() {
  const site = state.site;
  const method = site.method;
  document.documentElement.lang = state.lang;
  document.title = `${method.title} — Joy Scent`;
  document.querySelector('meta[name="description"]').setAttribute("content", t(method.intro));
  document.getElementById("skip-link").textContent = ui("skip");
  renderBrand(site);
  document.getElementById("menu-toggle").setAttribute("aria-label", ui("menu"));
  renderLang();
  renderNav();
  renderMenuContact();
  renderCards();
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
  renderSiteNav(state.site, state.lang, "method");
}

function renderMenuContact() {
  renderMenuContactPanel(state.site, state.lang);
}

function renderCards() {
  const steps = state.site.method.steps;
  document.getElementById("method-cards").innerHTML = steps.map((step, index) => `
    <article class="method-card ${index % 2 ? "is-right" : "is-left"}" data-index="${index}">
      <div class="method-card-media" data-bg="${assetUrl(step.image)}"></div>
      <div class="method-card-veil"></div>
      <div class="method-card-copy">
        <p class="method-card-kicker">${step.index} — ${step.code}</p>
        <h1>${t(step.title)}</h1>
        <p class="method-card-text">${t(step.blurb)}</p>
        <p class="method-card-goal">${ui("goalLabel")} · ${t(step.goal)}</p>
      </div>
    </article>
  `).join("");
  paintCards();
}

function paintCards() {
  document.querySelectorAll(".method-card").forEach((card) => {
    const index = Number(card.dataset.index);
    card.classList.toggle("is-active", index === state.index);
    card.classList.toggle("is-past", index < state.index);
    card.classList.toggle("is-next", index > state.index);
    const media = card.querySelector(".method-card-media");
    if (media && media.dataset.bg && Math.abs(index - state.index) <= 1 && !media.style.backgroundImage) {
      media.style.backgroundImage = `url('${media.dataset.bg}')`;
    }
  });
  const total = String(state.site.method.steps.length).padStart(2, "0");
  const current = String(state.index + 1).padStart(2, "0");
  document.getElementById("method-progress").textContent = `${current} / ${total}`;
}

loadMethod().catch((error) => {
  document.body.insertAdjacentHTML("afterbegin", `<p style="padding:24px;">Sayfa yüklenemedi. / The page could not be loaded.</p>`);
});
