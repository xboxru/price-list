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
}
