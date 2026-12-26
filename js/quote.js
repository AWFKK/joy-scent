const LANG_KEY = "joyscent-lang";
const QUOTE_KEY = "joyscent-quotations";

const state = { site: null, products: [], lang: "tr", scent: null, product: null };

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
        required: "Please fill in every field.",
        email: "Enter a valid email address.",
        phone: "Enter a valid phone number.",
        quantity: "Enter a quantity of at least 1.",
        sending: "Sending your quotation request…",
        missing: "Open a scent page and choose Request a quote for that scent.",
        forScent: "Quotation for",
        product: "Product",
        quantityLabel: "Quantity",
        company: "Company name",
        emailLabel: "Email",
        phoneLabel: "Phone",
        submit: "Request quotation",
      }
    : {
        required: "Lütfen tüm alanları doldurun.",
        email: "Geçerli bir e-posta adresi girin.",
        phone: "Geçerli bir telefon numarası girin.",
        quantity: "En az 1 adet girin.",
        sending: "Teklif talebiniz gönderiliyor…",
        missing: "Bir koku sayfasını açın ve o koku için Teklif iste seçeneğini kullanın.",
        forScent: "Teklif istenen koku",
        product: "Ürün",
        quantityLabel: "Adet",
        company: "Firma adı",
        emailLabel: "E-posta",
        phoneLabel: "Telefon",
        submit: "Teklif iste",
      };
}

function queryValue(name) {
  return new URLSearchParams(window.location.search).get(name) || "";
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isPhone(value) {
  const digits = value.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
}

function readLocal(key) {
  try {
    const stored = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(stored) ? stored : [];
  } catch (error) {
    return [];
  }
}

function saveLocal(record) {
  const records = readLocal(QUOTE_KEY);
  records.unshift(record);
  localStorage.setItem(QUOTE_KEY, JSON.stringify(records));
  return record;
}

function resolveContext() {
  const scentId = queryValue("scent");
  const productId = queryValue("product");
  state.scent = (state.site.scents || []).find((item) => item.id === scentId) || null;
  state.product = state.products.find((item) => item.id === productId) || null;
}

async function loadQuote() {
  const payload = await loadBootstrap();
  state.site = payload.site;
  state.products = payload.products || [];
  state.lang = localStorage.getItem(LANG_KEY) || state.site.brand.defaultLanguage || "tr";
  bindSiteChrome();
  render();
}

function render() {
  resolveContext();
  const text = copy();
  document.documentElement.lang = state.lang;
  document.title = `${ui("quoteTitle") || t(state.site.quote.title)} — Joy Scent`;
  document.getElementById("skip-link").textContent = ui("skip");
  document.getElementById("menu-toggle").setAttribute("aria-label", ui("menu"));
  renderBrand(state.site);
  renderSiteNav(state.site, state.lang, "");
  renderMenuContactPanel(state.site, state.lang);
  document.getElementById("quote-title").textContent = ui("quoteTitle") || t(state.site.quote.title);
  document.getElementById("quote-intro").textContent = t(state.site.quote.intro);
  document.getElementById("quote-footer").textContent = t(state.site.footer);
  const context = document.getElementById("quote-context");
  if (state.scent) {
    const productLine = state.product ? ` · ${text.product}: ${t(state.product.name)}` : "";
    context.hidden = false;
    context.textContent = `${text.forScent}: ${t(state.scent.name)}${productLine}`;
  } else {
    context.hidden = true;
    context.textContent = "";
  }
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
  const form = document.getElementById("quote-form");
  if (!state.scent) {
    form.innerHTML = "";
    setNote(text.missing, true);
    return;
  }
  form.innerHTML = `
    <label>${fieldLabel("name", state.lang === "en" ? "Full name" : "Ad soyad")}<input name="name" autocomplete="name" required /></label>
    <label>${text.company}<input name="company" autocomplete="organization" required /></label>
    <label>${fieldLabel("email", text.emailLabel)}<input name="email" type="email" autocomplete="email" required /></label>
    <label>${fieldLabel("phone", text.phoneLabel)}<input name="phone" type="tel" autocomplete="tel" required /></label>
    <label>${text.quantityLabel}<input name="quantity" type="number" min="1" step="1" value="1" required /></label>
    <label>${fieldLabel("area", state.lang === "en" ? "Area m²" : "Alan m²")}<input name="area" inputmode="decimal" required /></label>
    <label class="full">${ui("addressLabel")}<textarea name="address" rows="3" autocomplete="street-address" required></textarea></label>
    <button type="submit">${text.submit}</button>
  `;
  form.onsubmit = submitQuote;
}

function setNote(message, isError) {
  const note = document.getElementById("quote-note");
  note.textContent = message;
  note.classList.toggle("is-error", Boolean(isError));
}

function validate(values) {
  const text = copy();
  if (!values.name || !values.company || !values.email || !values.phone || !values.address || !values.area) {
    return text.required;
  }
  if (!isEmail(values.email)) return text.email;
  if (!isPhone(values.phone)) return text.phone;
  if (!Number.isInteger(values.quantity) || values.quantity < 1) return text.quantity;
  return "";
}

async function submitQuote(event) {
  event.preventDefault();
  if (!state.scent) return;
  const form = event.target;
  const values = {
    name: form.name.value.trim(),
    company: form.company.value.trim(),
    email: form.email.value.trim(),
    phone: form.phone.value.trim(),
    address: form.address.value.trim(),
    area: form.area.value.trim(),
    quantity: Number(form.quantity.value),
    productId: state.product ? state.product.id : queryValue("product"),
    scentId: state.scent.id,
    kind: "quotation",
  };
  const error = validate(values);
  if (error) {
    setNote(error, true);
    return;
  }

  const text = copy();
  setNote(text.sending, false);
  const payload = {
    ...values,
    reach: values.email,
    message: `Quotation for ${state.scent.id}${values.productId ? ` / ${values.productId}` : ""}`,
  };

  try {
    const response = await fetch(siteUrl("api/quotations"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const type = response.headers.get("content-type") || "";
    if (response.ok && type.includes("application/json")) {
      const quote = await response.json();
      form.reset();
      setNote(`${ui("quoteThanks")} ${quote.id || ""}`.trim(), false);
      return;
    }
  } catch (fetchError) {
    // Static hosts have no quotation API, so the request is kept in the browser.
  }

  const localQuote = saveLocal({
    id: `q-local-${Date.now().toString(36)}`,
    createdAt: new Date().toISOString(),
    status: "new",
    ...payload,
  });
  form.reset();
  setNote(`${ui("quoteThanks")} ${localQuote.id}`, false);
}

loadQuote().catch((error) => {
  document.body.insertAdjacentHTML("afterbegin", `<p style="padding:24px;">${error.message}</p>`);
});
