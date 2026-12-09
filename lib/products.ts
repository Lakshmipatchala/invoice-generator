export interface Product {
  name: string;
  price: number;
}

const KEY = "invoice-products";

export const DEFAULT_PRODUCTS: Product[] = [
  "Blk 16oz Round with lid 150ct",
  "Blk 24oz Round with lid 150ct",
  "Blk 32oz Round with lid 150ct",
  "Blk 28oz Rectangular with lid 150ct",
  "Blk 38oz Rectangular with lid 150ct",
  "Deli 8oz container with lid 240/cs",
  "Portion cups 3.25 oz containers 2500/case",
  "Portion cup lids 3.25-5.25 oz clear 2500/case",
  "Interfold Napkins 8.5x6.5 6000ct",
  "Nitrile Large blk 4 mil 1000/cs",
].map((name) => ({ name, price: 0 }));

export function loadProducts(): Product[] {
  try {
    const s = localStorage.getItem(KEY);
    return s ? JSON.parse(s) : DEFAULT_PRODUCTS;
  } catch {
    return DEFAULT_PRODUCTS;
  }
}

export function saveProducts(list: Product[]) {
  localStorage.setItem(KEY, JSON.stringify(list));
}
