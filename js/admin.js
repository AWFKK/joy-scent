const TOKEN_KEY = "joyscent-admin-token";
const state = { token: localStorage.getItem(TOKEN_KEY) || "", site: null, products: [], quotations: [], inquiries: [], orders: [] };

function authHeaders(extra) {
  return Object.assign({ Authorization: `Bearer ${state.token}` }, extra || {});
}

async function api(path, options) {
  const response = await fetch(path, options);
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || "Request failed");
  return payload;
}

document.getElementById("login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const password = new FormData(event.target).get("password");
    const payload = await api("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    state.token = payload.token;
    localStorage.setItem(TOKEN_KEY, state.token);
    await openAdmin();
  } catch (error) {
    document.getElementById("login-note").textContent = error.message;
  }
});

document.querySelectorAll("#admin-tabs button").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll("#admin-tabs button").forEach((item) => item.classList.toggle("is-active", item === button));
    document.querySelectorAll(".admin-panel").forEach((panel) => {
      panel.hidden = panel.dataset.panel !== button.dataset.tab;
    });
  });
});

document.getElementById("save-content").addEventListener("click", saveContent);

async function openAdmin() {
  document.getElementById("login-card").hidden = true;
  document.getElementById("admin-app").hidden = false;
  await refreshAll();
}

async function refreshAll() {
  state.site = await api("/api/admin/site", { headers: authHeaders() });
  state.products = await api("/api/admin/products", { headers: authHeaders() });
  state.quotations = await api("/api/admin/quotations", { headers: authHeaders() });
  state.inquiries = await api("/api/admin/inquiries", { headers: authHeaders() });
  state.orders = await api("/api/admin/orders", { headers: authHeaders() });
  renderContent();
  renderProducts();
  renderQuotations();
  renderInquiries();
  renderOrders();
  renderSettings();
}

function field(label, name, value) {
  return `<label>${label}<input name="${name}" value="${value == null ? "" : String(value).replaceAll('"', "&quot;")}" /></label>`;
}

function area(label, name, value) {
  return `<label>${label}<textarea name="${name}" rows="3">${value || ""}</textarea></label>`;
}

function renderContent() {
  const site = state.site;
  document.getElementById("content-form").innerHTML = `
    <div class="grid-2">
      ${field("Marka", "brand.name", site.brand.name)}
      ${field("Hero görseli", "hero.image", site.hero.image)}
      ${field("Arka plan (video veya images)", "hero.backgroundMode", site.hero.backgroundMode || "video")}
    </div>
    <div class="grid-2">
      ${field("Hero başlık TR", "hero.title.tr", site.hero.title.tr)}
      ${field("Hero başlık EN", "hero.title.en", site.hero.title.en)}
    </div>
    <div class="grid-2">
      ${area("Hizmet TR", "hero.service.tr", site.hero.service.tr)}
      ${area("Hizmet EN", "hero.service.en", site.hero.service.en)}
    </div>
    <div class="grid-2">
      ${area("Misyon TR", "hero.mission.tr", site.hero.mission.tr)}
      ${area("Misyon EN", "hero.mission.en", site.hero.mission.en)}
    </div>
    <div class="grid-2">
      ${area("İşletme mesajı TR", "why.body.tr", site.why.body.tr)}
      ${area("İşletme mesajı EN", "why.body.en", site.why.body.en)}
    </div>
    <div class="grid-2">
      ${area("Hikaye TR", "story.intro.tr", site.story.intro.tr)}
      ${area("Hikaye EN", "story.intro.en", site.story.intro.en)}
    </div>
    <div class="grid-2">
      ${field("Alıntı TR", "story.quote.tr", site.story.quote.tr)}
      ${field("Alıntı EN", "story.quote.en", site.story.quote.en)}
    </div>
    ${field("Portre yolu", "story.portrait", site.story.portrait || "")}
    <div class="grid-2">
      ${field("Telefon", "contact.phone", site.contact.phone)}
      ${field("Instagram", "contact.instagram", site.contact.instagram || "")}
    </div>
    <div class="grid-2">
      ${field("E-posta", "contact.email", site.contact.email)}
      ${field("Adres", "contact.address", site.contact.address)}
    </div>
    <div class="grid-2">
      ${field("Footer TR", "footer.tr", site.footer.tr)}
      ${field("Footer EN", "footer.en", site.footer.en)}
    </div>
    <h3>Kokular</h3>
    ${site.scents.map((scent, index) => `
      <div class="grid-2">
        ${field(`Koku ${scent.index} TR`, `scents.${index}.name.tr`, scent.name.tr)}
        ${field(`Koku ${scent.index} EN`, `scents.${index}.name.en`, scent.name.en)}
      </div>`).join("")}
  `;
}

function setPath(object, path, value) {
  const parts = path.split(".");
  let current = object;
  parts.forEach((part, index) => {
    if (index === parts.length - 1) current[part] = value;
    else current = current[part];
  });
}

async function saveContent() {
  const form = document.getElementById("content-form");
  const next = structuredClone(state.site);
  [...form.elements].forEach((element) => {
    if (!element.name) return;
    setPath(next, element.name, element.value);
  });
  await api("/api/admin/site", {
    method: "PUT",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(next),
  });
  document.getElementById("content-note").textContent = "İçerik kaydedildi.";
  state.site = next;
}

function renderProducts() {
  document.getElementById("product-form").innerHTML = `
    <h3>Yeni ürün</h3>
    <div class="grid-2">
      ${field("Ad TR", "nameTr", "")}
      ${field("Ad EN", "nameEn", "")}
    </div>
    <div class="grid-2">
      ${field("Tür TR", "typeTr", "")}
      ${field("Tür EN", "typeEn", "")}
    </div>
    <div class="grid-2">
      ${area("Açıklama TR", "descTr", "")}
      ${area("Açıklama EN", "descEn", "")}
    </div>
    <div class="grid-2">
      ${field("Fiyat (isteğe bağlı)", "price", "")}
      <label>Fiyatı göster <input type="checkbox" name="showPrice" /></label>
    </div>
    <label>Online satış <input type="checkbox" name="forSale" /></label>
    <label>Görsel <input type="file" name="image" accept="image/*" /></label>
    <button type="submit">Ürünü kaydet</button>
    <p class="form-note" id="product-note"></p>
  `;
  document.getElementById("product-form").onsubmit = createProduct;
  document.getElementById("product-list").innerHTML = state.products.map((product) => `
    <article class="product-item">
      <div>
        <h3>${product.name.tr || product.name.en}</h3>
        <p>${product.price == null ? "Fiyat yok" : product.price} · ${product.forSale ? "satışta" : "teklif"}</p>
      </div>
      <div class="row">
        <label>Fiyat <input data-price="${product.id}" value="${product.price == null ? "" : product.price}" /></label>
        <button type="button" data-save-price="${product.id}">Fiyatı kaydet</button>
        <button type="button" data-delete="${product.id}">Sil</button>
      </div>
    </article>
  `).join("");
  document.querySelectorAll("[data-save-price]").forEach((button) => {
    button.addEventListener("click", () => savePrice(button.dataset.savePrice));
  });
  document.querySelectorAll("[data-delete]").forEach((button) => {
    button.addEventListener("click", () => deleteProduct(button.dataset.delete));
  });
}

async function createProduct(event) {
  event.preventDefault();
  const form = event.target;
  const data = new FormData(form);
  const priceValue = String(data.get("price") || "").trim();
  const product = await api("/api/admin/products", {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      name: { tr: data.get("nameTr"), en: data.get("nameEn") },
      type: { tr: data.get("typeTr"), en: data.get("typeEn") },
      description: { tr: data.get("descTr"), en: data.get("descEn") },
      price: priceValue === "" ? null : Number(priceValue),
      showPrice: form.showPrice.checked,
      forSale: form.forSale.checked,
    }),
  });
  const file = form.image.files[0];
  if (file) {
    const upload = new FormData();
    upload.append("image", file);
    await fetch(`/api/admin/products/${product.id}/image`, {
      method: "POST",
      headers: authHeaders(),
      body: upload,
    });
  }
  document.getElementById("product-note").textContent = "Ürün kaydedildi.";
  await refreshAll();
}

async function savePrice(productId) {
  const product = state.products.find((item) => item.id === productId);
  const value = document.querySelector(`[data-price="${productId}"]`).value.trim();
  product.price = value === "" ? null : Number(value);
  product.showPrice = product.price != null && product.showPrice;
  product.forSale = product.price != null && product.forSale;
  await api(`/api/admin/products/${productId}`, {
    method: "PUT",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(product),
  });
  await refreshAll();
}

async function deleteProduct(productId) {
  await api(`/api/admin/products/${productId}`, { method: "DELETE", headers: authHeaders() });
  await refreshAll();
}

function renderInquiries() {
  const list = document.getElementById("inquiry-list");
  if (!list) return;
  list.innerHTML = state.inquiries.length
    ? state.inquiries.map((inquiry) => `
      <article class="quote-item">
        <div>
          <h3>${inquiry.name} · ${inquiry.id}</h3>
          <p>${inquiry.company || ""} · ${inquiry.email} · ${inquiry.phone} · ${inquiry.status}</p>
          <p>${inquiry.message}</p>
        </div>
      </article>`).join("")
    : "<p>Henüz görüşme talebi yok.</p>";
}

function renderQuotations() {
  document.getElementById("quotation-list").innerHTML = state.quotations.length
    ? state.quotations.map((quote) => `
      <article class="quote-item">
        <div>
          <h3>${quote.name} · ${quote.id}</h3>
          <p>${quote.company} · ${quote.email || quote.reach} · ${quote.phone || ""} · ${quote.status}</p>
          <p>${quote.scentId || ""} ${quote.productId || ""} · ${quote.quantity || ""} · ${quote.area || ""}</p>
          <p>${quote.address || quote.message}</p>
          <p>${quote.reply ? "Yanıt: " + quote.reply : "Yanıt bekleniyor"}</p>
        </div>
        <form data-reply="${quote.id}" class="stack">
          <textarea name="reply" rows="3" placeholder="Yanıt yazın">${quote.reply || ""}</textarea>
          <button type="submit">Yanıtla</button>
        </form>
      </article>`).join("")
    : "<p>Henüz teklif yok.</p>";
  document.querySelectorAll("[data-reply]").forEach((form) => {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      await api(`/api/admin/quotations/${form.dataset.reply}/reply`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ reply: new FormData(form).get("reply") }),
      });
      await refreshAll();
    });
  });
}

function renderOrders() {
  document.getElementById("order-list").innerHTML = state.orders.length
    ? state.orders.map((order) => `
      <article class="order-item">
        <div>
          <h3>${order.id}</h3>
          <p>${order.customer.name} · ${order.customer.reach}</p>
          <p>${order.status} · ${order.total} ${order.currency}</p>
        </div>
      </article>`).join("")
    : "<p>Henüz sipariş yok.</p>";
}

function renderSettings() {
  document.getElementById("settings-form").innerHTML = `
    ${field("Para birimi", "currency", "TRY")}
    <label>Online satış <input type="checkbox" name="onlineSales" checked /></label>
    ${field("Yeni admin şifresi", "password", "")}
    <button type="submit">Ayarları kaydet</button>
    <p class="form-note" id="settings-note"></p>
  `;
  document.getElementById("settings-form").onsubmit = async (event) => {
    event.preventDefault();
    const form = event.target;
    await api("/api/admin/settings", {
      method: "PUT",
      headers: authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({
        currency: form.currency.value,
        onlineSales: form.onlineSales.checked,
        password: form.password.value,
      }),
    });
    document.getElementById("settings-note").textContent = "Ayarlar kaydedildi.";
  };
}

if (state.token) {
  openAdmin().catch(() => {
    localStorage.removeItem(TOKEN_KEY);
  });
}
