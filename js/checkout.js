const LANG_KEY = "joyscent-lang";
const CART_KEY = "joyscent-cart";

const state = { site: null, products: [], settings: null, lang: "tr" };

function t(value) {
  if (value == null) return "";
  if (typeof value === "string") return value;
  return value[state.lang] || value.tr || value.en || "";
}
function ui(key) {
  return state.site.ui[state.lang][key] || "";
}
function cart() {
  return JSON.parse(localStorage.getItem(CART_KEY) || "[]");
}

async function loadCheckout() {
  const payload = await loadBootstrap();
  state.site = payload.site;
  state.products = payload.products;
  state.settings = payload.settings;
  state.lang = localStorage.getItem(LANG_KEY) || "tr";
  render();
}

function render() {
  document.documentElement.lang = state.lang;
  document.title = `${t(state.site.checkout.title)} — Joy Scent`;
  document.getElementById("skip-link").textContent = ui("skip");
  document.getElementById("menu-toggle").setAttribute("aria-label", ui("menu"));
  renderBrand(state.site);
  bindSiteChrome();
  renderSiteNav(state.site, state.lang, "");
  renderMenuContactPanel(state.site, state.lang);
  document.getElementById("checkout-title").textContent = t(state.site.checkout.title);
  document.getElementById("checkout-intro").textContent = t(state.site.checkout.intro);
  const wrap = document.getElementById("lang-switch");
  wrap.innerHTML = "";
  ["tr", "en"].forEach((lang) => {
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
  renderCart();
  renderForm();
}

function renderCart() {
  const items = cart();
  const list = document.getElementById("cart-list");
  if (!items.length) {
    list.innerHTML = `<p>${ui("emptyCart")}</p>`;
    document.getElementById("cart-total").textContent = "";
    return;
  }
  let total = 0;
  list.innerHTML = items.map((item) => {
    const product = state.products.find((entry) => entry.id === item.id);
    if (!product) return "";
    const line = product.price * item.quantity;
    total += line;
    return `<div class="cart-row">
      <div><strong>${t(product.name)}</strong><div>${product.price} ${state.settings.currency}</div></div>
      <div>${ui("quantity")}: ${item.quantity}</div>
      <button type="button" data-remove="${item.id}">${ui("remove")}</button>
    </div>`;
  }).join("");
  document.getElementById("cart-total").textContent = `${ui("total")}: ${total} ${state.settings.currency}`;
  list.querySelectorAll("[data-remove]").forEach((button) => {
    button.addEventListener("click", () => {
      localStorage.setItem(CART_KEY, JSON.stringify(cart().filter((item) => item.id !== button.dataset.remove)));
      renderCart();
    });
  });
}

function renderForm() {
  const fields = state.site.contact.fields;
  document.getElementById("checkout-form").innerHTML = `
    <label>${t(fields.name)}<input name="name" required /></label>
    <label>${t(fields.company)}<input name="company" /></label>
    <label>${t(fields.reach)}<input name="reach" required /></label>
    <label>${ui("addressLabel")}<input name="address" /></label>
    <button type="submit">${ui("confirmOrder")}</button>
  `;
  document.getElementById("checkout-form").onsubmit = submitOrder;
}

async function submitOrder(event) {
  event.preventDefault();
  const form = new FormData(event.target);
  const note = document.getElementById("checkout-note");
  let response;
  try {
    response = await fetch(siteUrl("api/checkout"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: cart(),
        customer: Object.fromEntries(form.entries()),
      }),
    });
  } catch (error) {
    note.textContent = state.lang === "en"
      ? "This demo cannot take orders. Please contact Joy Scent."
      : "Bu demo sipariş alamaz. Lütfen Joy Scent ile iletişime geçin.";
    return;
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    note.textContent = payload.error || (state.lang === "en"
      ? "This demo cannot take orders. Please contact Joy Scent."
      : "Bu demo sipariş alamaz. Lütfen Joy Scent ile iletişime geçin.");
    return;
  }
  localStorage.setItem(CART_KEY, "[]");
  note.textContent = `${ui("orderThanks")} ${payload.id}`;
  renderCart();
}

loadCheckout();
