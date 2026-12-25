export interface SaleItem {
  /** ID для корзины */
  id: string;
  title: string;
  /** Цена в виде строки, например «1 690 ₽» */
  price: string;
  priceValue: number;
  /** Ссылка на картинку из колонки C; null — обложка подбирается автоматически по названию */
  cover: string | null;
  platforms: string[];
  /** Жанры из колонки E листа «Распродажи»/«Желанные» (необязательно) */
  genres?: string[];
}

/** Ссылка на игру в распродаже: «#/sales?sale=<id>» */
export function saleLink(id: string): string {
  return `#/sales?sale=${encodeURIComponent(id)}`;
}

/** ID игры из адреса «#/sales?sale=<id>»; иначе null */
export function saleIdFromHash(hash: string = window.location.hash): string | null {
  const match = hash.match(/[?&]sale=([^&]+)/);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}
