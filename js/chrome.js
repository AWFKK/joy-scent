function chromeT(value, lang) {
  if (value == null) return "";
  if (typeof value === "string") return value;
  return value[lang] || value.tr || value.en || "";
}

function chromeUi(site, lang, key) {
  return (site.ui[lang] && site.ui[lang][key]) || "";
}

function renderBrand(site) {
  const brand = document.getElementById("brand-name");
  if (!brand) return;
  brand.setAttribute("aria-label", site.brand.name);
  brand.innerHTML = `<img src="${imageUrl("assets/images/logo-horizontal.png")}" alt="${site.brand.name}" />`;
}

function desktopSiteNavItems(site, lang) {
  return [
    { id: "scents", href: siteUrl("/"), label: chromeUi(site, lang, "indexLabel") },
    { id: "pyramids", href: siteUrl("pyramids.html"), label: chromeUi(site, lang, "pyramidsLabel") },
    { id: "sectors", href: siteUrl("sectors.html"), label: chromeUi(site, lang, "sectorsLabel") },
    { id: "story", href: siteUrl("story.html"), label: chromeUi(site, lang, "storyLabel") },
  ];
}

function mobileSiteNavItems(site, lang) {
  return [
    { id: "scents", href: siteUrl("/"), label: chromeUi(site, lang, "indexLabel") },
    { id: "pyramids", href: siteUrl("pyramids.html"), label: chromeUi(site, lang, "pyramidsLabel") },
    { id: "sectors", href: siteUrl("sectors.html"), label: chromeUi(site, lang, "sectorsLabel") },
    { id: "story", href: siteUrl("story.html"), label: chromeUi(site, lang, "storyLabel") },
  ];
}

function renderSiteNav(site, lang, activeId) {
  const desktopItems = desktopSiteNavItems(site, lang);
  const mobileItems = mobileSiteNavItems(site, lang);
  const nav = document.getElementById("nav-list");
  if (nav) {
    nav.innerHTML = `
      ${desktopItems.map((item) => `
      <li><a href="${item.href}" class="${item.id === activeId ? "is-active" : ""}">${item.label}</a></li>
    `).join("")}
      <li><button type="button" class="nav-contact" data-desktop-contact>${chromeT(site.contact.title, lang)}</button></li>
    `;
    const contactButton = nav.querySelector("[data-desktop-contact]");
    if (contactButton) {
      contactButton.addEventListener("click", () => openContactPanel(site, lang));
    }
  }
  const mobile = document.getElementById("mobile-nav-list");
  if (mobile) {
    mobile.innerHTML = `
      ${mobileItems.map((item) => `<li><a href="${item.href}" class="${item.id === activeId ? "is-active" : ""}">${item.label}</a></li>`).join("")}
      <li><button type="button" class="menu-contact-btn" data-menu-contact>${chromeT(site.contact.title, lang)}</button></li>
    `;
    const contactLink = mobile.querySelector("[data-menu-contact]");
    if (contactLink) {
      contactLink.addEventListener("click", () => openContactPanel(site, lang));
    }
    renderMobileMenuMeta(site, lang);
  }
}

function renderMobileMenuMeta(site, lang) {
  const menu = document.getElementById("mobile-menu");
  if (!menu) return;
  let meta = document.getElementById("menu-meta");
  if (!meta) {
    meta = document.createElement("div");
    meta.id = "menu-meta";
    meta.className = "menu-meta";
    menu.appendChild(meta);
  }
  const languages = (site.brand && site.brand.languages) || ["tr", "en"];
  meta.innerHTML = `
    <div class="menu-lang" role="group" aria-label="${chromeUi(site, lang, "language")}">
      ${languages.map((code, index) => `
        ${index ? "<span aria-hidden=\"true\">—</span>" : ""}
        <button type="button" data-menu-lang="${code}" class="${code === lang ? "is-active" : ""}">${code.toUpperCase()}</button>
      `).join("")}
    </div>
    <p>${chromeT(site.footer, lang)}</p>
  `;
  meta.querySelectorAll("[data-menu-lang]").forEach((button) => {
    button.addEventListener("click", () => {
      localStorage.setItem("joyscent-lang", button.dataset.menuLang);
      window.location.reload();
    });
  });
}

const SOUND_KEY = "joyscent-music";
const SOUND_VOLUME = 0.42;

function soundCopy() {
  const lang = localStorage.getItem("joyscent-lang") || document.documentElement.lang || "tr";
  return lang === "en"
    ? { play: "Play music", pause: "Pause music" }
    : { play: "Müziği aç", pause: "Müziği kapat" };
}

function updateSoundLabel() {
  const button = document.getElementById("sound-toggle");
  if (!button) return;
  const playing = button.classList.contains("is-playing");
  const copy = soundCopy();
  button.setAttribute("aria-label", playing ? copy.pause : copy.play);
  button.setAttribute("aria-pressed", playing ? "true" : "false");
}

function fadeAudio(audio, target, done) {
  const start = audio.volume;
  const started = performance.now();
  const duration = 700;
  const step = (now) => {
    const progress = Math.min(1, (now - started) / duration);
    audio.volume = start + (target - start) * progress;
    if (progress < 1) {
      window.requestAnimationFrame(step);
      return;
    }
    if (done) done();
  };
  window.requestAnimationFrame(step);
}

async function setSoundPlaying(playing) {
  const audio = document.getElementById("site-audio");
  const button = document.getElementById("sound-toggle");
  if (!audio || !button) return;
  if (playing) {
    try {
      audio.volume = 0;
      await audio.play();
      fadeAudio(audio, SOUND_VOLUME);
      button.classList.add("is-playing");
      sessionStorage.setItem(SOUND_KEY, "on");
    } catch (error) {
      button.classList.remove("is-playing");
      sessionStorage.setItem(SOUND_KEY, "off");
    }
  } else {
    fadeAudio(audio, 0, () => audio.pause());
    button.classList.remove("is-playing");
    sessionStorage.setItem(SOUND_KEY, "off");
  }
  updateSoundLabel();
}

function mountSoundControl() {
  if (!document.body.classList.contains("index-page")) return;
  if (document.getElementById("sound-toggle") || document.body.classList.contains("admin-page")) return;
  const audio = document.createElement("audio");
  audio.id = "site-audio";
  audio.src = assetUrl("assets/audio/calm-loop.mp3");
  audio.loop = true;
  audio.preload = "none";
  audio.volume = SOUND_VOLUME;
  const button = document.createElement("button");
  button.id = "sound-toggle";
  button.className = "sound-toggle";
  button.type = "button";
  button.innerHTML = `
    <svg viewBox="0 0 25 38" aria-hidden="true">
      <path class="line line-1" d="M0.91,15L0.78,15A1,1,0,0,0,0,16v6a1,1,0,1,0,2,0s0,0,0,0V16a1,1,0,0,0-1-1H0.91Z"></path>
      <path class="line line-2" d="M6.91,9L6.78,9A1,1,0,0,0,6,10V28a1,1,0,1,0,2,0s0,0,0,0V10A1,1,0,0,0,7,9H6.91Z"></path>
      <path class="line line-3" d="M12.91,0L12.78,0A1,1,0,0,0,12,1V37a1,1,0,1,0,2,0s0,0,0,0V1a1,1,0,0,0-1-1H12.91Z"></path>
      <path class="line line-4" d="M18.91,10l-0.12,0A1,1,0,0,0,18,11V27a1,1,0,1,0,2,0s0,0,0,0V11a1,1,0,0,0-1-1H18.91Z"></path>
      <path class="line line-5" d="M24.91,15l-0.12,0A1,1,0,0,0,24,16v6a1,1,0,0,0,2,0s0,0,0,0V16a1,1,0,0,0-1-1H24.91Z"></path>
    </svg>
  `;
  document.body.appendChild(audio);
  const soundSlot = document.getElementById("index-footer-sound");
  (soundSlot || document.body).appendChild(button);
  updateSoundLabel();
  button.addEventListener("click", () => {
    setSoundPlaying(!button.classList.contains("is-playing"));
  });
  document.getElementById("lang-switch")?.addEventListener("click", () => {
    window.setTimeout(updateSoundLabel, 0);
  });
  if (sessionStorage.getItem(SOUND_KEY) === "on") {
    setSoundPlaying(true).then(() => {
      if (!button.classList.contains("is-playing")) {
        const resume = () => {
          setSoundPlaying(true);
          window.removeEventListener("pointerdown", resume);
          window.removeEventListener("keydown", resume);
        };
        window.addEventListener("pointerdown", resume);
        window.addEventListener("keydown", resume);
      }
    });
  }
}

function bindSiteChrome() {
  mountSoundControl();
  const toggle = document.getElementById("menu-toggle");
  const menu = document.getElementById("mobile-menu");
  if (!toggle || !menu || toggle.dataset.bound === "1") return;
  toggle.dataset.bound = "1";
  const setOpen = (open) => {
    menu.toggleAttribute("hidden", !open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.classList.toggle("is-open", open);
  };
  toggle.addEventListener("click", () => {
    const opening = menu.hasAttribute("hidden");
    setOpen(opening);
    if (!opening) closeContactPanel();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      setOpen(false);
      closeContactPanel();
    }
  });
}

function contactDetailsMarkup(site, lang) {
  const contact = site.contact;
  if (!contact) return "";
  const phoneHref = String(contact.phone || "").replaceAll(" ", "");
  return `
    <div class="contact-details">
      <p class="contact-intro">${chromeT(contact.intro, lang)}</p>
      <dl>
        <div>
          <dt>${chromeUi(site, lang, "phoneLabel")}</dt>
          <dd><a href="tel:${phoneHref}">${contact.phone}</a></dd>
        </div>
        <div>
          <dt>${chromeUi(site, lang, "emailLabel")}</dt>
          <dd><a href="mailto:${contact.email}">${contact.email}</a></dd>
        </div>
        <div>
          <dt>${chromeUi(site, lang, "addressLabel")}</dt>
          <dd>${contact.address}</dd>
        </div>
      </dl>
    </div>
  `;
}

function contactFormCopy(lang) {
  return lang === "en"
    ? {
        required: "Please fill in your name, email, phone, and question.",
        email: "Enter a valid email address.",
        phone: "Enter a valid phone number.",
        sending: "Sending your inquiry…",
        thanks: "We received your query. We'll get back to you soon.",
        failed: "Your inquiry could not be sent. Please try again.",
        company: "Company name",
        emailLabel: "Email",
        phoneLabel: "Phone",
        submit: "Send inquiry",
      }
    : {
        required: "Lütfen adınızı, e-postanızı, telefonunuzu ve sorunuzu yazın.",
        email: "Geçerli bir e-posta adresi girin.",
        phone: "Geçerli bir telefon numarası girin.",
        sending: "Görüşme talebiniz gönderiliyor…",
        thanks: "Talebiniz alındı. En kısa sürede size dönüş yapacağız.",
        failed: "Talebiniz gönderilemedi. Lütfen tekrar deneyin.",
        company: "Firma adı",
        emailLabel: "E-posta",
        phoneLabel: "Telefon",
        submit: "Görüşme iste",
      };
}

function contactFieldLabel(site, lang, key, fallback) {
  const fields = site.contact && site.contact.fields;
  if (fields && fields[key]) return chromeT(fields[key], lang);
  return fallback;
}

function contactFormMarkup(site, lang) {
  const text = contactFormCopy(lang);
  return `
    <form class="contact-form site-contact-form" id="site-contact-form" novalidate>
      <label>${contactFieldLabel(site, lang, "name", lang === "en" ? "Full name" : "Ad soyad")}<input name="name" autocomplete="name" required /></label>
      <label>${text.company}<input name="company" autocomplete="organization" /></label>
      <label>${contactFieldLabel(site, lang, "email", text.emailLabel)}<input name="email" type="email" autocomplete="email" required /></label>
      <label>${contactFieldLabel(site, lang, "phone", text.phoneLabel)}<input name="phone" type="tel" autocomplete="tel" required /></label>
      <label class="full">${contactFieldLabel(site, lang, "message", lang === "en" ? "Your question" : "Sorunuz")}<textarea name="message" rows="4" required></textarea></label>
      <label class="hp-field" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off" /></label>
      <button type="submit">${text.submit}</button>
    </form>
    <p class="form-note" id="site-contact-note" role="status"></p>
  `;
}

function isContactEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isContactPhone(value) {
  const digits = value.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
}

function setContactFormNote(message, isError) {
  const note = document.getElementById("site-contact-note");
  if (!note) return;
  note.textContent = message;
  note.classList.toggle("is-error", Boolean(isError));
}

function saveContactInquiryLocally(inquiry) {
  let inquiries = [];
  try {
    const stored = JSON.parse(localStorage.getItem("joyscent-inquiries") || "[]");
    if (Array.isArray(stored)) inquiries = stored;
  } catch (error) {
    inquiries = [];
  }
  inquiries.unshift(inquiry);
  localStorage.setItem("joyscent-inquiries", JSON.stringify(inquiries));
}

function inquiryRecipient(site) {
  return (site && site.contact && site.contact.email) || "info@joyscent.com.tr";
}

const LIVE_INQUIRY_MAIL_ENDPOINT = "https://api.github.com/repos/AWFKK/joy-scent/dispatches";
const LIVE_INQUIRY_EVENT_TYPE = "inquiry_form";

function inquiryMailEndpoint() {
  return LIVE_INQUIRY_MAIL_ENDPOINT;
}

async function submitInquiryMail(site, lang, values, website, endpoint) {
  const response = await fetch(endpoint || inquiryMailEndpoint(), {
    method: "POST",
    headers: {
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    body: JSON.stringify({
      event_type: LIVE_INQUIRY_EVENT_TYPE,
      client_payload: {
        ...values,
        lang,
        website: website || "",
      },
    }),
  });
  if (response.status !== 204) {
    throw new Error("The inquiry could not be emailed");
  }
  return { ok: true };
}

async function submitContactForm(event, site, lang) {
  event.preventDefault();
  const form = event.target;
  const text = contactFormCopy(lang);
  const values = {
    name: form.name.value.trim(),
    company: form.company.value.trim(),
    email: form.email.value.trim(),
    phone: form.phone.value.trim(),
    message: form.message.value.trim(),
    kind: "contact",
  };
  if (!values.name || !values.email || !values.phone || !values.message) {
    setContactFormNote(text.required, true);
    return;
  }
  if (!isContactEmail(values.email)) {
    setContactFormNote(text.email, true);
    return;
  }
  if (!isContactPhone(values.phone)) {
    setContactFormNote(text.phone, true);
    return;
  }

  if (form.website && form.website.value.trim()) {
    form.reset();
    setContactFormNote(text.thanks, false);
    return;
  }

  const submit = form.querySelector("button[type=submit]");
  if (submit) submit.disabled = true;
  setContactFormNote(text.sending, false);
  try {
    await submitInquiryMail(site, lang, values, form.website ? form.website.value : "");
    form.reset();
    setContactFormNote(text.thanks, false);
  } catch (error) {
    setContactFormNote(text.failed, true);
  } finally {
    if (submit) submit.disabled = false;
  }
}

function renderMenuContactPanel(site, lang) {
  const panel = document.getElementById("menu-contact");
  if (!panel || !site.contact) return;
  panel.hidden = true;
  panel.innerHTML = contactDetailsMarkup(site, lang);
}

function ensureContactPanel() {
  let panel = document.getElementById("site-contact");
  if (panel) return panel;
  panel = document.createElement("div");
  panel.id = "site-contact";
  panel.className = "site-contact";
  panel.hidden = true;
  panel.innerHTML = `
    <div class="site-contact-card" role="dialog" aria-modal="true" aria-labelledby="site-contact-title">
      <button type="button" class="site-contact-close" data-contact-close></button>
      <h2 id="site-contact-title"></h2>
      <div class="site-contact-body"></div>
    </div>
  `;
  document.body.appendChild(panel);
  panel.querySelector("[data-contact-close]").addEventListener("click", closeContactPanel);
  return panel;
}

function openContactPanel(site, lang) {
  const panel = ensureContactPanel();
  panel.querySelector("#site-contact-title").textContent = chromeT(site.contact.title, lang);
  panel.querySelector(".site-contact-body").innerHTML = `${contactDetailsMarkup(site, lang)}${contactFormMarkup(site, lang)}`;
  const form = panel.querySelector("#site-contact-form");
  if (form) form.addEventListener("submit", (event) => submitContactForm(event, site, lang));
  panel.querySelector("[data-contact-close]").textContent = chromeUi(site, lang, "close");
  panel.hidden = false;
  document.body.classList.add("is-contact-open");
  [...document.body.children].forEach((node) => {
    if (node !== panel && !node.classList.contains("cursor-container")) node.inert = true;
  });
  panel.querySelector("[data-contact-close]").focus();
}

function closeContactPanel() {
  const panel = document.getElementById("site-contact");
  if (panel) panel.hidden = true;
  document.body.classList.remove("is-contact-open");
  [...document.body.children].forEach((node) => {
    node.inert = false;
  });
}
