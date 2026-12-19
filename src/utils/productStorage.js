const PRODUCT_STORAGE_KEY = "upajinfo-products";

export function getProducts() {
  const savedProducts = localStorage.getItem(PRODUCT_STORAGE_KEY);
  if (!savedProducts) {
    return [];
  }

  const products = JSON.parse(savedProducts);
  if (!Array.isArray(products)) {
    throw new Error("Saved product data is invalid.");
  }

  return products;
}

export function addProduct(product) {
  const products = getProducts();
  const updatedProducts = [product, ...products];
  localStorage.setItem(PRODUCT_STORAGE_KEY, JSON.stringify(updatedProducts));
  return updatedProducts;
}

export function removeProduct(productId) {
  const updatedProducts = getProducts().filter((product) => product.id !== productId);
  localStorage.setItem(PRODUCT_STORAGE_KEY, JSON.stringify(updatedProducts));
  return updatedProducts;
}
