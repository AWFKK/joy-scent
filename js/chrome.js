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
  brand.innerHTML = `<img src="/assets/images/logo-horizontal.png" alt="${site.brand.name}" />`;
}

function siteNavItems(site, lang) {
  return [
    { id: "scents", href: "/", label: chromeUi(site, lang, "indexLabel") },
    { id: "pyramids", href: "/pyramids.html", label: chromeUi(site, lang, "pyramidsLabel") },
    { id: "sectors", href: "/sectors.html", label: chromeUi(site, lang, "sectorsLabel") },
    { id: "story", href: "/story.html", label: chromeUi(site, lang, "storyLabel") },
  ];
}

function renderSiteNav(site, lang, activeId) {
  const items = siteNavItems(site, lang);
  const nav = document.getElementById("nav-list");
  if (nav) {
    nav.innerHTML = items.map((item) => `
      <li><a href="${item.href}" class="${item.id === activeId ? "is-active" : ""}">${item.label}</a></li>
    `).join("");
  }
  const mobile = document.getElementById("mobile-nav-list");
  if (mobile) {
    mobile.innerHTML = `
      ${items.map((item) => `<li><a href="${item.href}" class="${item.id === activeId ? "is-active" : ""}">${item.label}</a></li>`).join("")}
      <li><a href="/method.html" class="${activeId === "method" ? "is-active" : ""}">${chromeUi(site, lang, "aboutLabel")}</a></li>
      <li><a href="#menu-contact" data-menu-contact>${chromeT(site.contact.title, lang)}</a></li>
    `;
    const contactLink = mobile.querySelector("[data-menu-contact]");
    if (contactLink) {
      contactLink.addEventListener("click", (event) => {
        event.preventDefault();
        const panel = document.getElementById("menu-contact");
        if (panel) panel.hidden = false;
      });
    }
  }
}

function bindSiteChrome() {
  const toggle = document.getElementById("menu-toggle");
  const menu = document.getElementById("mobile-menu");
  if (!toggle || !menu || toggle.dataset.bound === "1") return;
  toggle.dataset.bound = "1";
  const setOpen = (open) => {
    menu.toggleAttribute("hidden", !open);
    toggle.setAttribute("aria-expanded", String(open));
  };
  toggle.addEventListener("click", () => {
    setOpen(menu.hasAttribute("hidden"));
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setOpen(false);
  });
}

function renderMenuContactPanel(site, lang) {
  const panel = document.getElementById("menu-contact");
  if (!panel || !site.contact) return;
  const contact = site.contact;
  panel.hidden = true;
  panel.innerHTML = `
    <p>${chromeT(contact.intro, lang)}</p>
    <a href="tel:${contact.phone.replaceAll(" ", "")}">${contact.phone}</a>
    <a href="mailto:${contact.email}">${contact.email}</a>
    <p>${contact.address}</p>
  `;
}
