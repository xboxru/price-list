import { SHEET_ID, API_KEY, detectPlatforms, displayTitle, formatPrice, normalize, parsePlatforms } from "./games.ts";
import type { AuthorCollectionDef, PickEntry } from "./authorCollections.ts";
import type { SlideDef } from "./slider.ts";
import type { Review } from "./reviews.ts";
import type { SaleItem } from "./sales.ts";
import { getCachedGenre, parseGenreList, registerGenres } from "./coverLookup.ts";

export { getCachedGenre };

/**
 * «Админка» в Google Таблице.
 *
 * В той же таблице, где лежит прайс, можно завести два дополнительных листа
 * (названия листов — строго такие):
 *
 *  Лист «Подборки»  (авторские подборки — вкладки на сайте)
 *    Новый формат: каждый столбец — отдельная подборка.
 *    1-я строка      — название подборки в каждой колонке (порядок вкладок — слева направо).
 *    Строки ниже     — игры этой подборки сверху вниз.
 *                      В ячейке можно написать:
 *                        «Игра | 3000»   — с порогом максимальной цены (₽)
 *                        «Описание: …»    — текст под вкладками
 *                        «Надпись: …»     — надпись на картинке (если нет, бейджа нет)
 *                      Пустые ячейки и колонки без названия пропускаются.
 *    Старый формат (строки: A — подборка, B — игра, C — макс. цена, D — описание,
 *    E — надпись, F — жанры) тоже поддерживается: если в A1 «Подборка», а в B1 «Игра»,
 *    сайт читает лист по-старому.
 *
 *  Лист «Обложки»  (если у игры нет картинки или она не та)
 *    A: Игра          — название игры
 *    B: Ссылка        — хвост ссылки Xbox (the-sims-4-v-restorane/brtfkmgz6rf2),
 *                       ссылка на Steam/RAWG/IGDB/SteamGridDB или другое название для поиска
 *
 *  Лист «Слайдер»  (баннеры вверху сайта: топовые игры, новинки)
 *    A: Игра          — название игры как в прайсе (картинка, цена и «В корзину» подставятся сами)
 *    B: Метка         — необязательно: «Новинка», «Топ продаж», «Скоро» …
 *    C: Заголовок     — необязательно: свой заголовок (по умолчанию — название игры)
 *    D: Описание      — необязательно: короткий текст
 *    E: Показывать    — необязательно: «нет» скрывает слайд, не удаляя строку
 *    F: Цвет          — необязательно: цвет метки (зелёный, оранжевый, красный, синий,
 *                       фиолетовый, розовый, жёлтый, голубой или #RRGGBB). Если пусто,
 *                       цвет подбирается по смыслу метки («Новинка» — зелёный, «Хит» — оранжевый…)
 *    G: Картинка      — необязательно: прямая ссылка на широкую картинку (например 16:9).
 *                       Если пусто, берётся обычная обложка из прайса.
 *    H: Жанры         — необязательно: через запятую, например «Экшен, Приключения».
 *                       Если пусто, жанры берутся из game-covers/index.json.
 *    Слайды идут сверху вниз в порядке строк, максимум 8.
 *
 *  Лист «Отзывы»  (слайдер отзывов над футером)
 *    A: Имя           — как подписать отзыв
 *    B: Отзыв         — текст отзыва
 *    C: Дата          — необязательно: например «Ноябрь 2026»
 *    D: Показывать    — необязательно: «нет» скрывает отзыв, не удаляя строку
 *    Отзывы идут сверху вниз в порядке строк. Пока отзывов нет, блок не показывается.
 *
 *  Лист «Подписки»  (цены на подписки)
 *    A: ID            — код подписки (gpu-1, new-6, ps-extra-3 …, список в шаблоне Подписки.csv)
 *    B: Цена          — цена в рублях (можно с пробелами и значком ₽)
 *    C: Подписка      — справочно, для вашего удобства (сайт эту колонку не читает)
 *    Если ID нет в таблице, сайт показывает цену из subscriptions.ts.
 *
 *  Лист «Карты»  (карты пополнения PlayStation Store · Турция)
 *    A: ID            — код карты (card-ps-tr-250, card-ps-tr-500 … card-ps-tr-5500)
 *    B: Цена          — цена в рублях (можно с пробелами и значком ₽)
 *    C: Карта         — справочно, для вашего удобства (сайт эту колонку не читает)
 *    Если листа «Карты» нет, цены карт берутся из листа «Подписки» с теми же ID.
 *    Карта, для которой цены нет в таблице (или таблица недоступна), на сайте не показывается.
 *
 *  Лист «Распродажи»  (раздел «Распродажа» на сайте)
 *    A: Игра          — название игры
 *    B: Цена          — цена в рублях (можно с пробелами и значком ₽)
 *    C: Картинка      — необязательно: прямая ссылка на картинку (http/https).
 *                       Если пусто, обложка подбирается автоматически по названию
 *    D: Платформы     — необязательно: через запятую, например «Xbox One, PC».
 *                       Если пусто, платформы определяются из названия игры
 *    E: Жанры         — необязательно: через запятую, например «Экшен, Хоррор»
 *    Строки идут сверху вниз в порядке строк. Строка без названия или без цены не показывается.
 *
 *  Лист «Желанные»  (раздел «Самые желанные игры» на главной)
 *    Тот же формат, что и «Распродажи»: A — игра, B — цена, C — картинка, D — платформы, E — жанры.
 *
 *  Лист «Бестселлеры»  (категория «Бестселлеры» на главной)
 *    Тот же формат, что и «Распродажи»: A — игра, B — цена, C — картинка, D — платформы, E — жанры.
 *    Порядок строк — это и есть рейтинг: первые три игры попадают на пьедестал,
 *    остальные идут списком ниже. Строки без цены не показываются.
 *
 *  Жанры можно указать в колонке «Жанры» любого из листов: «ru price» (E),
 *  «Слайдер» (H), «Распродажи» (E), «Желанные» (E), «Бестселлеры» (E)
 *  и старый формат «Подборок» (F).
 *  Жанры из этих колонок перекрывают жанры из game-covers/index.json
 *  в прайсе, слайдере, подборках и скидках недели.
 *
 * Если листа нет или он пуст, сайт использует список из authorCollections.ts.
 * Таблица должна быть доступна по ссылке («Все, у кого есть ссылка — просмотр»),
 * как и лист с прайсом.
 */

/** ID таблицы с листами «Подборки» и «Обложки». По умолчанию — та же таблица, что и прайс. */
export const ADMIN_SHEET_ID = SHEET_ID;
export const COLLECTIONS_TAB = "Подборки";
export const COVERS_TAB = "Обложки";
export const SUBSCRIPTIONS_TAB = "Подписки";
export const CARDS_TAB = "Карты";
export const SLIDER_TAB = "Слайдер";
export const REVIEWS_TAB = "Отзывы";
export const SALES_TAB = "Распродажи";
export const WANTED_TAB = "Желанные";
export const BESTSELLERS_TAB = "Бестселлеры";

type Rows = string[][];

/** Таймаут, чтобы зависший запрос не блокировал сайт (на старых браузерах без AbortSignal.timeout — без таймаута) */
function timeoutSignal(ms: number): AbortSignal | undefined {
  return typeof AbortSignal !== "undefined" && "timeout" in AbortSignal ? AbortSignal.timeout(ms) : undefined;
}

async function fetchTab(tab: string, range: string, init?: RequestInit): Promise<Rows | null> {
  const url =
    `https://sheets.googleapis.com/v4/spreadsheets/${ADMIN_SHEET_ID}/values/` +
    `${encodeURIComponent(`${tab}!${range}`)}?key=${API_KEY}`;
  try {
    const res = await fetch(url, { signal: timeoutSignal(8000), ...init });
    if (!res.ok) return null; // листа нет или нет доступа
    const json = await res.json();
    return (json.values ?? []) as Rows;
  } catch {
    return null;
  }
}

const cell = (row: string[], i: number) => String(row[i] ?? "").trim();

function parsePrice(s: string): number | undefined {
  const n = parseInt(s.replace(/[^\d]/g, ""), 10);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

export function parseAuthorRows(rows: Rows): AuthorCollectionDef[] {
  if (!rows.length) return [];
  const headA = cell(rows[0] ?? [], 0);
  const headB = cell(rows[0] ?? [], 1);
  // старый формат: строка-заголовок «Подборка | Игра | …»
  if (/^подборк/i.test(headA) && /игр/i.test(headB)) return parseAuthorRowsLegacy(rows);
  // новый формат: в первой строке названия подборок, каждая колонка — отдельная подборка
  return parseAuthorColumns(rows);
}

/** Новый формат листа «Подборки»: каждый столбец — отдельная подборка */
function parseAuthorColumns(rows: Rows): AuthorCollectionDef[] {
  const defs: AuthorCollectionDef[] = [];
  const header = rows[0] ?? [];

  for (let c = 0; c < header.length; c++) {
    const title = cell(header, c);
    if (!title) continue;

    const def: AuthorCollectionDef = {
      id: `sheet-${defs.length + 1}`,
      title,
      description: "",
      games: [],
    };

    for (let r = 1; r < rows.length; r++) {
      const raw = cell(rows[r] ?? [], c);
      if (!raw) continue;

      const desc = raw.match(/^описание\s*[:—–-]\s*(.+)$/i);
      if (desc) {
        if (!def.description) def.description = desc[1].trim();
        continue;
      }
      const badge = raw.match(/^надпись\s*[:—–-]\s*(.+)$/i);
      if (badge) {
        if (!def.badge) def.badge = badge[1].trim();
        continue;
      }

      // «Игра | 3000» — игра с порогом максимальной цены
      let game = raw;
      let maxPrice: number | undefined;
      const sep = raw.indexOf("|");
      if (sep > 0) {
        const price = parsePrice(raw.slice(sep + 1));
        if (price) {
          game = raw.slice(0, sep).trim();
          maxPrice = price;
        }
      }
      if (!game) continue;
      const entry: PickEntry = maxPrice ? { game, maxPrice } : game;
      def.games.push(entry);
    }

    defs.push(def);
  }

  return defs.filter((d) => d.games.length > 0);
}

/** Старый формат листа «Подборки»: строки с названием подборки в колонке A */
function parseAuthorRowsLegacy(rows: Rows): AuthorCollectionDef[] {
  const defs: AuthorCollectionDef[] = [];
  const byTitle = new Map<string, AuthorCollectionDef>();
  let currentTitle = "";

  rows.forEach((row, index) => {
    const [title0, game, max, description, badge, genres] = [0, 1, 2, 3, 4, 5].map((i) => cell(row, i));
    if (game) registerGenres(game, genres);

    // строка-заголовок («Подборка | Игра | …»)
    if (index === 0 && /^подборк/i.test(title0) && /игр/i.test(game)) return;

    const title = title0 || currentTitle;
    if (!title) return;
    currentTitle = title;

    let def = byTitle.get(title);
    if (!def) {
      def = { id: `sheet-${defs.length + 1}`, title, description: "", games: [] };
      byTitle.set(title, def);
      defs.push(def);
    }
    if (description && !def.description) def.description = description;
    if (badge && !def.badge) def.badge = badge;

    if (game) {
      const maxPrice = parsePrice(max);
      const entry: PickEntry = maxPrice ? { game, maxPrice } : game;
      def.games.push(entry);
    }
  });

  return defs.filter((d) => d.games.length > 0);
}

export function parseCoverRows(rows: Rows): Record<string, string> {
  const out: Record<string, string> = {};
  rows.forEach((row, index) => {
    const name = cell(row, 0);
    const value = cell(row, 1);
    if (!name || !value) return;
    if (index === 0 && /игр|назван/i.test(name) && /ссыл|id|знач/i.test(value)) return;
    out[name] = value;
  });
  return out;
}

// Кэш листа «Подборки»: грузим один раз, чтобы поиск и вкладка «Подборки» показывали список сразу.
let authorDefsLoaded = false;
let authorDefsCache: AuthorCollectionDef[] | null = null;
let authorDefsPending: Promise<AuthorCollectionDef[] | null> | null = null;

/** Уже загруженные авторские подборки; null — ещё не загружены или листа нет */
export function getCachedAuthorDefs(): AuthorCollectionDef[] | null {
  return authorDefsLoaded ? authorDefsCache : null;
}

/** Авторские подборки из листа «Подборки»; null, если листа нет или он пуст */
export async function fetchAuthorDefs(init?: RequestInit): Promise<AuthorCollectionDef[] | null> {
  if (authorDefsLoaded) return authorDefsCache;
  if (!authorDefsPending) {
    authorDefsPending = fetchTab(COLLECTIONS_TAB, "A:Z", init)
      .then((rows) => {
        if (!rows) return null; // листа нет или таблица недоступна — не кэшируем, попробуем позже
        const defs = parseAuthorRows(rows);
        authorDefsCache = defs.length ? defs : null;
        authorDefsLoaded = true;
        return authorDefsCache;
      })
      .finally(() => {
        authorDefsPending = null;
      });
  }
  return authorDefsPending;
}

/** Привязки обложек из листа «Обложки»; null, если листа нет */
export async function fetchCoverOverrides(init?: RequestInit): Promise<Record<string, string> | null> {
  const rows = await fetchTab(COVERS_TAB, "A:B", init);
  return rows ? parseCoverRows(rows) : null;
}

/** ID подписки → цена (₽) из листа «Подписки» */
export function parseSubscriptionRows(rows: Rows): Record<string, number> {
  const out: Record<string, number> = {};
  rows.forEach((row, index) => {
    const id = cell(row, 0).toLowerCase();
    const raw = cell(row, 1);
    if (!id) return;
    if (index === 0 && /^id$|^код$/i.test(id)) return; // строка-заголовок
    const price = parsePrice(raw);
    if (price) out[id] = price;
  });
  return out;
}

export async function fetchSubscriptionPrices(init?: RequestInit): Promise<Record<string, number> | null> {
  const rows = await fetchTab(SUBSCRIPTIONS_TAB, "A:C", init);
  return rows ? parseSubscriptionRows(rows) : null;
}

/**
 * ID карты пополнения → цена (₽).
 * Сначала лист «Карты», если его нет — тот же список ID в листе «Подписки».
 */
export async function fetchCardPrices(init?: RequestInit): Promise<Record<string, number> | null> {
  const own = await fetchTab(CARDS_TAB, "A:C", init);
  if (own) return parseSubscriptionRows(own);
  return fetchSubscriptionPrices(init);
}

export function parseSlideRows(rows: Rows): SlideDef[] {
  const defs: SlideDef[] = [];
  rows.forEach((row, index) => {
    const [game, label, title, text, show, color, cover, genresRaw] = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => cell(row, i));
    if (!game) return;
    if (index === 0 && /^игр/i.test(game) && /метк/i.test(label)) return; // строка-заголовок
    if (/^(нет|no|0|скрыть|false)$/i.test(show)) return;
    registerGenres(game, genresRaw);
    const genres = parseGenreList(genresRaw);
    defs.push({
      game,
      label: label || undefined,
      title: title || undefined,
      text: text || undefined,
      color: color || undefined,
      cover: /^https?:\/\//i.test(cover) ? cover : undefined,
      genres: genres.length ? genres : undefined,
    });
  });
  return defs;
}

/** Слайды из листа «Слайдер»; null, если листа нет (тогда запасной список из slider.ts) */
export async function fetchSliderDefs(init?: RequestInit): Promise<SlideDef[] | null> {
  const rows = await fetchTab(SLIDER_TAB, "A:H", init);
  return rows ? parseSlideRows(rows) : null;
}

export function parseReviewRows(rows: Rows): Review[] {
  const out: Review[] = [];
  rows.forEach((row, index) => {
    const [name, text, date, show] = [0, 1, 2, 3].map((i) => cell(row, i));
    if (!name || !text) return;
    if (index === 0 && /^(имя|автор)/i.test(name) && /^(отзыв|текст)/i.test(text)) return; // строка-заголовок
    if (/^(нет|no|0|скрыть|false)$/i.test(show)) return;
    out.push({ name, text, date: date || undefined });
  });
  return out;
}

/** Отзывы из листа «Отзывы»; null, если листа нет (тогда запасной список из reviews.ts) */
export async function fetchReviews(init?: RequestInit): Promise<Review[] | null> {
  const rows = await fetchTab(REVIEWS_TAB, "A:D", init);
  return rows ? parseReviewRows(rows) : null;
}

export function parseSaleRows(rows: Rows): SaleItem[] {
  const out: SaleItem[] = [];
  const seen = new Set<string>();
  rows.forEach((row, index) => {
    const [name, priceRaw, coverRaw, platformsRaw, genresRaw] = [0, 1, 2, 3, 4].map((i) => cell(row, i));
    if (!name) return;
    if (index === 0 && /^(назван|игр)/i.test(name) && /цен/i.test(priceRaw)) return; // строка-заголовок
    registerGenres(name, genresRaw);
    const priceValue = parsePrice(priceRaw);
    if (!priceValue) return; // строка без цены не показывается
    const title = displayTitle(name);
    const id = `sale-${normalize(title)}`;
    if (seen.has(id)) return;
    seen.add(id);
    const sheetPlatforms = parsePlatforms(platformsRaw);
    const genres = parseGenreList(genresRaw);
    out.push({
      id,
      title,
      price: formatPrice(priceValue),
      priceValue,
      cover: /^https?:\/\//i.test(coverRaw) ? coverRaw : null,
      platforms: sheetPlatforms.length ? sheetPlatforms : detectPlatforms(name),
      genres: genres.length ? genres : undefined,
    });
  });
  return out;
}

// Кэш листа «Распродажи»: грузим один раз, чтобы при переходе на вкладку список
// появлялся сразу, а не после каждого нового запроса к таблице.
let salesCache: SaleItem[] | null = null;
let salesPending: Promise<SaleItem[] | null> | null = null;

/** Уже загруженная распродажа; null — ещё не загружена или таблица недоступна */
export function getCachedSales(): SaleItem[] | null {
  return salesCache;
}

/** Распродажа из листа «Распродажи»; null, если листа нет или таблица недоступна */
export async function fetchSales(init?: RequestInit): Promise<SaleItem[] | null> {
  if (salesCache) return salesCache;
  if (!salesPending) {
    salesPending = fetchTab(SALES_TAB, "A:E", init)
      .then((rows) => {
        const list = rows ? parseSaleRows(rows) : null;
        if (list) salesCache = list;
        return list;
      })
      .finally(() => {
        salesPending = null;
      });
  }
  return salesPending;
}

// ---------------------------------------------------------------------------
// Лист «Желанные» — самые желанные игры (тот же формат, что и «Распродажи»)
// ---------------------------------------------------------------------------

export const parseWantedRows = parseSaleRows;

let wantedCache: SaleItem[] | null = null;
let wantedPending: Promise<SaleItem[] | null> | null = null;

export function getCachedWanted(): SaleItem[] | null {
  return wantedCache;
}

export async function fetchWanted(init?: RequestInit): Promise<SaleItem[] | null> {
  if (wantedCache) return wantedCache;
  if (!wantedPending) {
    wantedPending = fetchTab(WANTED_TAB, "A:E", init)
      .then((rows) => {
        const list = rows ? parseWantedRows(rows) : null;
        if (list) wantedCache = list;
        return list;
      })
      .finally(() => {
        wantedPending = null;
      });
  }
  return wantedPending;
}

// ---------------------------------------------------------------------------
// Лист «Бестселлеры» — топ продаж на главной (тот же формат, что и «Распродажи»)
// ---------------------------------------------------------------------------

export const parseBestsellerRows = parseSaleRows;

let bestsellersCache: SaleItem[] | null = null;
let bestsellersPending: Promise<SaleItem[] | null> | null = null;

export function getCachedBestsellers(): SaleItem[] | null {
  return bestsellersCache;
}

export async function fetchBestsellers(init?: RequestInit): Promise<SaleItem[] | null> {
  if (bestsellersCache) return bestsellersCache;
  if (!bestsellersPending) {
    bestsellersPending = fetchTab(BESTSELLERS_TAB, "A:E", init)
      .then((rows) => {
        const list = rows ? parseBestsellerRows(rows) : null;
        if (list) bestsellersCache = list;
        return list;
      })
      .finally(() => {
        bestsellersPending = null;
      });
  }
  return bestsellersPending;
}
