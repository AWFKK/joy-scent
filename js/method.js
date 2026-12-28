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
  vapours: [],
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
  const stage = document.querySelector(".method-stage");
  const cards = document.querySelector(".method-cards");
  if (stage) stage.addEventListener("scroll", resetStageScroll);
  if (cards) cards.addEventListener("scroll", resetStageScroll);
  window.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("keydown", onKey);
  window.addEventListener("resize", () => state.vapours.forEach((vapour) => vapour && vapour.resize()));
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
  goTo(state.index + direction);
}

function goTo(next) {
  if (state.locked || next === state.index) return;
  const direction = next > state.index ? 1 : -1;
  const last = state.site.method.steps.length;
  if (next < 0 || next > last) return;
  state.locked = true;
  const leavingIndex = state.index;
  state.index = next;
  paintCards();
  resetStageScroll();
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
    resetStageScroll();
  }, 1180);
}

function resetStageScroll() {
  const stage = document.querySelector(".method-stage");
  const cards = document.querySelector(".method-cards");
  if (stage) stage.scrollTop = 0;
  if (cards) cards.scrollTop = 0;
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
  document.querySelector('meta[name="description"]').setAttribute("content", t(method.lead));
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

function slides() {
  const method = state.site.method;
  return [{ ...method, id: "opening", isOpening: true }, ...method.steps];
}

function methodSlide(slide, index) {
  const last = index === state.site.method.steps.length;
  const side = slide.isOpening ? "is-opening" : index % 2 ? "is-left" : "is-right";
  const copy = slide.isOpening
    ? `
        <p class="method-card-kicker">${t(slide.kicker)}</p>
        <h1>${t(slide.headline)}</h1>
        <p class="method-card-text">${t(slide.lead)}</p>
        <button class="method-card-cta" type="button" data-go="1">${t(slide.start)}</button>`
    : `
        <p class="method-card-kicker"><span>${slide.index}</span>${t(slide.code)}</p>
        <h2>${t(slide.title)}</h2>
        <p class="method-card-lead">${t(slide.lead)}</p>
        <p class="method-card-text">${t(slide.blurb)}</p>
        <ul class="method-card-points">${(t(slide.points) || []).map(methodPoint).join("")}</ul>
        ${last ? `<a class="method-card-cta" href="${siteUrl("inquiry.html")}">${t(state.site.method.cta)}</a>` : ""}`;
  return `
    <article class="method-card ${side}" data-index="${index}" id="method-${slide.id}">
      <div class="method-card-media" data-bg="${assetUrl(slide.image)}" style="background-position:${(slide.focus ?? 0.5) * 100}% 50%">
        ${slide.vapour ? '<canvas class="method-vapour" aria-hidden="true"></canvas>' : ""}
      </div>
      <div class="method-card-veil"></div>
      <div class="method-card-copy">${copy}
      </div>
    </article>
  `;
}

// "Lobi · Forest Edge" is shown as a label with its value on the right.
function methodPoint(point) {
  const [label, value] = point.split(" · ");
  return `<li><span>${label}</span>${value ? `<b>${value}</b>` : ""}</li>`;
}

function renderCards() {
  const list = slides();
  state.vapours.forEach((vapour) => vapour && vapour.stop());
  document.getElementById("method-cards").innerHTML = list.map(methodSlide).join("");
  document.getElementById("method-progress").innerHTML = state.site.method.steps.map((step, index) => `
    <button type="button" data-go="${index + 1}"><span>${step.index}</span><em>${t(step.short)}</em></button>
  `).join("");
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  state.vapours = list.map((slide, index) => {
    const canvas = document.querySelector(`.method-card[data-index="${index}"] .method-vapour`);
    return canvas && !still ? createVapour(canvas, slide.vapour, slide.focus ?? 0.5) : null;
  });
  document.querySelectorAll("[data-go]").forEach((button) => {
    button.addEventListener("click", () => goTo(Number(button.dataset.go)));
  });
  paintCards();
  resetStageScroll();
}

function paintCards() {
  document.querySelectorAll(".method-card").forEach((card) => {
    const index = Number(card.dataset.index);
    card.classList.toggle("is-active", index === state.index);
    card.classList.toggle("is-past", index < state.index);
    card.classList.toggle("is-next", index > state.index);
    card.inert = index !== state.index;
    const media = card.querySelector(".method-card-media");
    if (media && media.dataset.bg && Math.abs(index - state.index) <= 1 && !media.style.backgroundImage) {
      media.style.backgroundImage = `url('${media.dataset.bg}')`;
    }
  });
  state.vapours.forEach((vapour, index) => {
    if (vapour) vapour[index === state.index ? "start" : "stop"]();
  });
  document.querySelectorAll("#method-progress button").forEach((button) => {
    const step = Number(button.dataset.go);
    button.classList.toggle("is-active", step === state.index);
    button.classList.toggle("is-done", step < state.index);
    if (step === state.index) button.setAttribute("aria-current", "step");
    else button.removeAttribute("aria-current");
  });
}

loadMethod().catch((error) => {
  document.body.insertAdjacentHTML("afterbegin", `<p style="padding:24px;">Sayfa yüklenemedi. / The page could not be loaded.</p>`);
});
