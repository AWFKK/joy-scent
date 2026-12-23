function siteRoot() {
  const path = window.location.pathname;
  const scentMatch = path.match(/^(.*)\/scent(?:\/|$)/);
  if (scentMatch) return scentMatch[1];
  if (/\/admin(?:\/|$)/.test(path)) return path.replace(/\/admin(?:\/.*)?$/, "");
  return path.replace(/\/[^/]*$/, "");
}

function siteUrl(path) {
  const root = siteRoot();
  if (path == null || path === "" || path === "/") return `${root}/`;
  return `${root}/${String(path).replace(/^\//, "")}`;
}

function assetUrl(path) {
  if (!path) return "";
  if (/^https?:\/\//.test(path) || path.startsWith("data:") || path.startsWith("blob:")) return path;
  return siteUrl(path);
}

function publicProduct(product) {
  const price = product.price;
  const hasPrice = typeof price === "number";
  return {
    id: product.id,
    name: product.name || {},
    type: product.type || {},
    description: product.description || {},
    image: product.image || "",
    price: hasPrice ? price : null,
    showPrice: Boolean(product.showPrice ?? hasPrice) && hasPrice,
    forSale: Boolean(product.forSale) && hasPrice,
    quoteOnly: !(Boolean(product.forSale) && hasPrice),
  };
}

async function loadBootstrap() {
  try {
    const response = await fetch(siteUrl("api/bootstrap"));
    const type = response.headers.get("content-type") || "";
    if (response.ok && type.includes("application/json")) return response.json();
  } catch (error) {
    // GitHub Pages has no local API, so the demo reads the JSON files directly.
  }

  const [siteResponse, productsResponse] = await Promise.all([
    fetch(siteUrl("data/site.json")),
    fetch(siteUrl("data/products.json")),
  ]);
  if (!siteResponse.ok || !productsResponse.ok) {
    throw new Error("Could not load site data");
  }
  const site = await siteResponse.json();
  const products = await productsResponse.json();
  return {
    site,
    products: products.map(publicProduct),
    settings: { currency: "TRY", paymentMode: "demo", onlineSales: false },
  };
}
