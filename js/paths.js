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

const mobileWebp = new Set();
let mobileWebpLoaded = false;

function mobileImagesWanted() {
  return window.matchMedia("(max-width: 980px)").matches;
}

function webpSupported() {
  try {
    const canvas = document.createElement("canvas");
    return canvas.toDataURL("image/webp").indexOf("data:image/webp") === 0;
  } catch (error) {
    return false;
  }
}

async function loadMobileImages() {
  if (mobileWebpLoaded) return;
  mobileWebpLoaded = true;
  if (!mobileImagesWanted() || !webpSupported()) return;
  try {
    const response = await fetch(siteUrl("data/mobile-webp.json"));
    if (!response.ok) return;
    const list = await response.json();
    if (Array.isArray(list)) list.forEach((path) => mobileWebp.add(path));
  } catch (error) {
    // Keep the original photos if the mobile image list is unavailable.
  }
}

function imageUrl(path) {
  if (!path) return "";
  if (/^https?:\/\//.test(path) || path.startsWith("data:") || path.startsWith("blob:")) return path;
  const clean = String(path).replace(/^\//, "");
  if (mobileImagesWanted() && mobileWebp.has(clean)) {
    return siteUrl(clean.replace(/\.(jpe?g|png)$/i, ".webp"));
  }
  return siteUrl(clean);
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
  const mobileImages = loadMobileImages();
  try {
    const response = await fetch(siteUrl("api/bootstrap"));
    const type = response.headers.get("content-type") || "";
    if (response.ok && type.includes("application/json")) {
      await mobileImages;
      return response.json();
    }
  } catch (error) {
    // GitHub Pages has no local API, so the demo reads the JSON files directly.
  }

  const [siteResponse, productsResponse] = await Promise.all([
    fetch(siteUrl("data/site.json")),
    fetch(siteUrl("data/products.json")),
    mobileImages,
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
