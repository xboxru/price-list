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
  description: string;
}

/**
 * =============================================
 * КАРТЫ ПОПОЛНЕНИЯ PLAYSTATION STORE · ТУРЦИЯ
 * Цены берутся только из Google Таблицы: лист «Карты», колонка A — ID, B — цена в рублях
 * (если листа «Карты» нет, цены берутся из листа «Подписки» с теми же ID).
 * Карта без цены в таблице на сайте не показывается.
 * Здесь только список номиналов — без цен.
 * =============================================
 */
const PS_TR_AMOUNTS: number[] = [250, 500, 750, 1000, 1500, 2000, 2500, 3000, 4000, 5000, 5500];

export const GIFT_CARDS: GiftCard[] = PS_TR_AMOUNTS.map((amount) => ({
  id: `card-ps-tr-${amount}`,
  brand: "PlayStation Store",
  region: "tr",
  amount,
  currency: "TRY",
  description: "Код пополнения кошелька турецкого аккаунта PSN.",
}));
