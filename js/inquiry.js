const LANG_KEY = "joyscent-lang";
const INQUIRY_KEY = "joyscent-inquiries";
const INQUIRY_MAIL_ENDPOINT = "https://api.github.com/repos/AWFKK/joy-scent/dispatches";

const state = { site: null, lang: "tr" };

function t(value) {
  if (value == null) return "";
  if (typeof value === "string") return value;
  return value[state.lang] || value.tr || value.en || "";
}

function ui(key) {
  return (state.site.ui[state.lang] && state.site.ui[state.lang][key]) || "";
}

function fieldLabel(key, fallback) {
  const fields = state.site.contact && state.site.contact.fields;
  if (fields && fields[key]) return t(fields[key]);
  return fallback;
}

function copy() {
  return state.lang === "en"
    ? {
        title: "Inquiry",
        intro: "Ask a general question about our scents. This is a conversation request, not a price quotation.",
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
        title: "Görüşme talebi",
        intro: "Kokularımız hakkında genel bir soru sorun. Bu bir görüşme talebidir, fiyat teklifi değildir.",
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

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isPhone(value) {
  const digits = value.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
}

function readInquiries() {
  try {
    const stored = JSON.parse(localStorage.getItem(INQUIRY_KEY) || "[]");
    return Array.isArray(stored) ? stored : [];
  } catch (error) {
    return [];
  }
}

function saveInquiryLocally(inquiry) {
  const inquiries = readInquiries();
  inquiries.unshift(inquiry);
  localStorage.setItem(INQUIRY_KEY, JSON.stringify(inquiries));
  return inquiry;
}

async function loadInquiry() {
  const payload = await loadBootstrap();
  state.site = payload.site;
  state.lang = localStorage.getItem(LANG_KEY) || state.site.brand.defaultLanguage || "tr";
  bindSiteChrome();
  render();
}

function render() {
  const text = copy();
  document.documentElement.lang = state.lang;
  document.title = `${text.title} — Joy Scent`;
  document.getElementById("skip-link").textContent = ui("skip");
  document.getElementById("menu-toggle").setAttribute("aria-label", ui("menu"));
  renderBrand(state.site);
  renderSiteNav(state.site, state.lang, "");
  renderMenuContactPanel(state.site, state.lang);
  document.getElementById("inquiry-title").textContent = text.title;
  document.getElementById("inquiry-intro").textContent = text.intro;
  document.getElementById("inquiry-footer").textContent = t(state.site.footer);
  const wrap = document.getElementById("lang-switch");
  wrap.innerHTML = "";
  (state.site.brand.languages || ["tr", "en"]).forEach((lang) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = lang.toUpperCase();
    button.className = lang === state.lang ? "is-active" : "";
    button.addEventListener("click", () => {
      state.lang = lang;
      localStorage.setItem(LANG_KEY, lang);
      render();
    });
    wrap.appendChild(button);
  });
  renderForm();
}

function renderForm() {
  const text = copy();
  const form = document.getElementById("inquiry-form");
  form.innerHTML = `
    <label>${fieldLabel("name", state.lang === "en" ? "Full name" : "Ad soyad")}<input name="name" autocomplete="name" required /></label>
    <label>${text.company}<input name="company" autocomplete="organization" /></label>
    <label>${fieldLabel("email", text.emailLabel)}<input name="email" type="email" autocomplete="email" required /></label>
    <label>${fieldLabel("phone", text.phoneLabel)}<input name="phone" type="tel" autocomplete="tel" required /></label>
    <label class="full">${fieldLabel("message", state.lang === "en" ? "Your question" : "Sorunuz")}<textarea name="message" rows="4" required></textarea></label>
    <label class="hp-field" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off" /></label>
    <button type="submit">${text.submit}</button>
  `;
  form.onsubmit = submitInquiry;
}

function setNote(message, isError) {
  const note = document.getElementById("inquiry-note");
  note.textContent = message;
  note.classList.toggle("is-error", Boolean(isError));
}

function validate(values) {
  const text = copy();
  if (!values.name || !values.email || !values.phone || !values.message) return text.required;
  if (!isEmail(values.email)) return text.email;
  if (!isPhone(values.phone)) return text.phone;
  return "";
}

async function submitInquiry(event) {
  event.preventDefault();
  const form = event.target;
  const values = {
    name: form.name.value.trim(),
    company: form.company.value.trim(),
    email: form.email.value.trim(),
    phone: form.phone.value.trim(),
    message: form.message.value.trim(),
    kind: "inquiry",
  };
  const error = validate(values);
  if (error) {
    setNote(error, true);
    return;
  }

  if (form.website && form.website.value.trim()) {
    form.reset();
    setNote(copy().thanks, false);
    return;
  }

  const text = copy();
  const submit = form.querySelector("button[type=submit]");
  if (submit) submit.disabled = true;
  setNote(text.sending, false);
  try {
    await submitInquiryMail(state.site, state.lang, values, form.website ? form.website.value : "", INQUIRY_MAIL_ENDPOINT);
    form.reset();
    setNote(text.thanks, false);
  } catch (error) {
    setNote(text.failed, true);
  } finally {
    if (submit) submit.disabled = false;
  }
}

loadInquiry().catch((error) => {
  document.body.insertAdjacentHTML("afterbegin", `<p style="padding:24px;">Sayfa yüklenemedi. / The page could not be loaded.</p>`);
});
