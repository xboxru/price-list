import type { Region } from "./subscriptions";

export interface GiftCard {
  /** Код карты — по нему цена ищется в Google Таблице (лист «Карты», колонка A) */
  id: string;
  /** Магазин, кошелёк которого пополняется */
  brand: string;
  /** Регион аккаунта */
  region: Region;
  /** Номинал карты в валюте региона */
  amount: number;
  currency: string;
  /** Запасная цена в рублях: показывается, если цены нет в таблице */
  price: number;
  description: string;
}

/**
 * =============================================
 * КАРТЫ ПОПОЛНЕНИЯ PLAYSTATION STORE · ТУРЦИЯ
 * Цены меняются в Google Таблице: лист «Карты», колонка A — ID, B — цена в рублях
 * (если листа «Карты» нет, цены берутся из листа «Подписки» с теми же ID).
 * Числа здесь — запасные, если в таблице цены нет.
 * =============================================
 */
const PS_TR_AMOUNTS: { amount: number; price: number }[] = [
  { amount: 250, price: 890 },
  { amount: 500, price: 1690 },
  { amount: 750, price: 2490 },
  { amount: 1000, price: 3290 },
  { amount: 1500, price: 4790 },
  { amount: 2000, price: 6390 },
  { amount: 2500, price: 7890 },
  { amount: 3000, price: 9390 },
  { amount: 4000, price: 12490 },
  { amount: 5000, price: 15490 },
  { amount: 5500, price: 16990 },
];

export const GIFT_CARDS: GiftCard[] = PS_TR_AMOUNTS.map(({ amount, price }) => ({
  id: `card-ps-tr-${amount}`,
  brand: "PlayStation Store",
  region: "tr",
  amount,
  currency: "TRY",
  price,
  description: "Код пополнения кошелька турецкого аккаунта PSN.",
}));
