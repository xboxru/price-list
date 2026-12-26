import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  Crown,
  Flame,
  Gamepad2,
  Ghost,
  Heart,
  Plus,
  Search,
  ShoppingCart,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useGameCover } from "../hooks/useGameCover";
import { fetchAuthorDefs, getCachedAuthorDefs } from "../lib/adminSheet";
import {
  AUTHOR_COLLECTIONS,
  resolveAuthorCollections,
  type AuthorCollectionDef,
} from "../lib/authorCollections";
import { resolveCollection, type CollectionCard } from "../lib/collections";
import { normalize, platformShortLabel, type Deal, type Game } from "../lib/games";
import ContactDropdown from "./ContactDropdown";
import type { SaleItem } from "../lib/sales";

const CHUNK = 60;

interface Badge {
  text: string;
  /** Доп. класс бейджа: sale-badge, new-badge, preorder-badge … */
  tone?: string;
  icon?: ReactNode;
}

interface ResultItem {
  key: string;
  /** ID позиции в корзине (как в своём разделе) */
  cartId: string;
  title: string;
  price: string;
  cover?: string | null;
  platforms: string[];
  badges: Badge[];
}

interface ResultGroup {
  id: string;
  title: string;
  icon: typeof Flame;
  items: ResultItem[];
}

interface SearchResultsProps {
  games: Game[];
  deals: Deal[];
  sales: SaleItem[] | null;
  wanted: SaleItem[] | null;
  bestsellers: SaleItem[] | null;
  searchQuery: string;
  cartIds: Set<string>;
  addToCart: (id: string, name: string, price: string) => void;
  removeFromCart: (id: string) => void;
  openCart: () => void;
  onSearchQueryChange: (q: string) => void;
  /** Вернуть фокус в поле поиска после ввода в прайсе */
  autoFocus?: boolean;
  onAutoFocusDone?: () => void;
}

function ResultRow({
  item,
  index,
  inCart,
  onToggle,
  openCart,
  onZoom,
}: {
  item: ResultItem;
  index: number;
  inCart: boolean;
  onToggle: () => void;
  openCart: () => void;
  onZoom: (src: string, name: string) => void;
}) {
  const { src } = useGameCover(item.title, item.cover ?? undefined);

  return (
    <div
      className={`row ${inCart ? "in-cart-row" : ""}`}
      onClick={onToggle}
      title={inCart ? "Убрать из корзины" : "Добавить в корзину"}
    >
      <span className="row-idx">{String(index + 1).padStart(4, "0")}</span>
      {src ? (
        <button
          type="button"
          className="row-cover"
          onClick={(e) => {
            e.stopPropagation();
            onZoom(src, item.title);
          }}
          title="Увеличить обложку"
          aria-label={`Увеличить обложку: ${item.title}`}
        >
          <img src={src} alt="" loading="lazy" />
        </button>
      ) : (
        <span className="row-cover row-cover-empty" aria-hidden="true">
          <span className="row-cover-initial">{item.title.trim().charAt(0).toUpperCase()}</span>
        </span>
      )}
      <span className="row-name">
        {item.badges.length > 0 && (
          <span className="row-badges">
            {item.badges.map((badge, i) => (
              <span className={`hot-badge ${badge.tone ?? ""}`} key={i}>
                {badge.icon}
                {badge.text}
              </span>
            ))}
          </span>
        )}
        <span className="row-name-text">{item.title}</span>
      </span>
      {item.platforms.length > 0 && (
        <span className="store-platforms row-platforms">
          {item.platforms.map((platform) => (
            <span
              className={`store-platform ${platform === "PC" ? "platform-pc" : "platform-console"}`}
              key={platform}
            >
              <span className="pl-full">{platform}</span>
              <span className="pl-short">{platformShortLabel(platform)}</span>
            </span>
          ))}
        </span>
      )}
      <span className="row-price">{item.price}</span>
      {inCart ? (
        <button
          type="button"
          className="order-mini"
          onClick={(e) => {
            e.stopPropagation();
            openCart();
          }}
          title="Открыть корзину"
        >
          <ShoppingCart size={14} />
        </button>
      ) : (
        <span className="cart-row-btn" title="Добавить в корзину">
          <Plus size={14} />
        </span>
      )}
    </div>
  );
}

function ResultGroup({
  group,
  cartIds,
  onToggle,
  openCart,
  onZoom,
  searchQuery,
}: {
  group: ResultGroup;
  cartIds: Set<string>;
  onToggle: (item: ResultItem) => void;
  openCart: () => void;
  onZoom: (src: string, name: string) => void;
  searchQuery: string;
}) {
  const [visible, setVisible] = useState(CHUNK);

  useEffect(() => {
    setVisible(CHUNK);
  }, [searchQuery, group.items.length]);

  const total = group.items.length;
  const shown = Math.min(visible, total);
  const list = group.items.slice(0, shown);
  const Icon = group.icon;

  return (
    <div className="search-group" id={`search-${group.id}`}>
      <h3 className="search-group-title">
        <Icon size={16} />
        {group.title}
        <span className="search-group-count">{total.toLocaleString("ru-RU")}</span>
      </h3>
      <div className="rows">
        {list.map((item, i) => (
          <ResultRow
            key={item.key}
            item={item}
            index={i}
            inCart={cartIds.has(item.cartId)}
            onToggle={() => onToggle(item)}
            openCart={openCart}
            onZoom={onZoom}
          />
        ))}
      </div>
      {shown < total && (
        <div className="list-more">
          <div className="sentinel-note">
            Показано {shown.toLocaleString("ru-RU")} из {total.toLocaleString("ru-RU")}
          </div>
          <button className="more-btn" onClick={() => setVisible((v) => Math.min(v + CHUNK, total))}>
            Показать ещё {Math.min(CHUNK, total - shown)}
            <ChevronDown size={16} />
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Общие результаты поиска: один запрос ищет одинаково во всех разделах —
 * «Скидки недели», «Подборки», «Распродажа», «Самые желанные», «Бестселлеры» и «Все игры».
 */
export default function SearchResults({
  games,
  deals,
  sales,
  wanted,
  bestsellers,
  searchQuery,
  cartIds,
  addToCart,
  removeFromCart,
  openCart,
  onSearchQueryChange,
  autoFocus,
  onAutoFocusDone,
}: SearchResultsProps) {
  const [defs, setDefs] = useState<AuthorCollectionDef[] | null>(() => getCachedAuthorDefs());
  const inputRef = useRef<HTMLInputElement>(null);
  const [zoomed, setZoomed] = useState<{ src: string; name: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchAuthorDefs().then((d) => {
      if (!cancelled) setDefs(d ?? AUTHOR_COLLECTIONS);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!zoomed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomed(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomed]);

  // После ввода в поле прайса фокус переносится в это же поле, чтобы можно было печатать дальше
  useEffect(() => {
    if (!autoFocus) return;
    const el = inputRef.current;
    if (el) {
      el.focus();
      const len = el.value.length;
      try {
        el.setSelectionRange(len, len);
      } catch {
        /* поле не поддерживает выделение — не важно */
      }
    }
    onAutoFocusDone?.();
  }, [autoFocus, onAutoFocusDone]);

  const groups = useMemo<ResultGroup[]>(() => {
    const q = normalize(searchQuery);
    if (!q) return [];
    const out: ResultGroup[] = [];
    const has = (...texts: (string | null | undefined)[]) =>
      texts.some((t) => t && normalize(t).includes(q));

    // 1. Скидки недели
    const dealItems: ResultItem[] = deals
      .filter((d) => has(d.game.title, d.game.name, d.game.platforms.join(" ")))
      .map((d) => ({
        key: `deal-${d.game.id}`,
        cartId: `deal-${d.game.id}`,
        title: d.game.title,
        price: d.salePrice,
        cover: d.cover ?? d.game.cover,
        platforms: d.game.platforms,
        badges: [{ text: `−${Math.round(d.discount * 100)}%`, tone: "sale-badge" }],
      }));
    if (dealItems.length) out.push({ id: "deals", title: "Скидки недели", icon: Flame, items: dealItems });

    // 2. Подборки — все карточки из «Подборки дня» и всех авторских подборок, без повторов
    const authorCards = resolveAuthorCollections(games, defs ?? AUTHOR_COLLECTIONS).flatMap(
      (c) => c.cards
    );
    const cardItems: ResultItem[] = [];
    const seenCards = new Set<string>();
    for (const card of [...resolveCollection(games), ...authorCards] as CollectionCard[]) {
      if (seenCards.has(card.id)) continue;
      if (!normalize(card.title).includes(q)) continue;
      seenCards.add(card.id);
      cardItems.push({
        key: `collection-${card.id}`,
        cartId: `collection-${card.id}`,
        title: card.title,
        price: card.price,
        cover: card.cover ?? null,
        platforms: card.platforms,
        badges: card.badge ? [{ text: card.badge }] : [],
      });
    }
    if (cardItems.length) {
      out.push({ id: "collections", title: "Подборки", icon: Sparkles, items: cardItems });
    }

    // 3. Распродажа
    const saleItems: ResultItem[] = (sales ?? [])
      .filter((s) => has(s.title, s.platforms.join(" ")))
      .map((s) => ({
        key: s.id,
        cartId: s.id,
        title: s.title,
        price: s.price,
        cover: s.cover,
        platforms: s.platforms,
        badges: [{ text: "SALE", tone: "sale-badge", icon: <Tag size={10} /> }],
      }));
    if (saleItems.length) {
      out.push({ id: "sales", title: "Распродажа", icon: Tag, items: saleItems });
    }

    // 4. Самые желанные
    const wantedItems: ResultItem[] = (wanted ?? [])
      .filter((s) => has(s.title, s.platforms.join(" ")))
      .map((s) => ({
        key: `wanted-${s.id}`,
        cartId: s.id,
        title: s.title,
        price: s.price,
        cover: s.cover,
        platforms: s.platforms,
        badges: [{ text: "ЖЕЛАННОЕ", icon: <Heart size={10} /> }],
      }));
    if (wantedItems.length) {
      out.push({ id: "wanted", title: "Самые желанные", icon: Heart, items: wantedItems });
    }

    // 5. Бестселлеры
    const bestItems: ResultItem[] = (bestsellers ?? [])
      .filter((s) => has(s.title, s.platforms.join(" ")))
      .map((s) => ({
        key: `best-${s.id}`,
        cartId: s.id,
        title: s.title,
        price: s.price,
        cover: s.cover,
        platforms: s.platforms,
        badges: [{ text: "ТОП", icon: <Crown size={10} /> }],
      }));
    if (bestItems.length) {
      out.push({ id: "bestsellers", title: "Бестселлеры", icon: Crown, items: bestItems });
    }

    // 6. Все игры (прайс)
    const gameItems: ResultItem[] = games
      .filter((g) => g.search.includes(q))
      .map((g) => {
        const badges: Badge[] = [];
        if (g.isDiscount) badges.push({ text: "СКИДКА", tone: "sale-badge", icon: <Tag size={10} /> });
        if (g.isPreorder) badges.push({ text: "ПРЕДЗАКАЗ", tone: "preorder-badge" });
        if (g.isNew) badges.push({ text: "НОВИНКА", tone: "new-badge" });
        if (g.hot) badges.push({ text: "ТОП", icon: <Flame size={10} /> });
        return {
          key: `game-${g.id}`,
          cartId: `game-${g.id}`,
          title: g.title,
          price: g.price,
          cover: g.cover,
          platforms: g.platforms,
          badges,
        };
      });
    if (gameItems.length) out.push({ id: "games", title: "Все игры", icon: Gamepad2, items: gameItems });

    return out;
  }, [games, deals, sales, wanted, bestsellers, defs, searchQuery]);

  const total = groups.reduce((n, g) => n + g.items.length, 0);
  const query = searchQuery.trim();

  const toggle = (item: ResultItem) => {
    if (cartIds.has(item.cartId)) removeFromCart(item.cartId);
    else addToCart(item.cartId, item.title, item.price);
  };

  return (
    <section className="subs-section search-section" id="search-results">
      <div className="section-head">
        <div>
          <div className="section-kicker">поиск по сайту</div>
          <h2 className="section-title">
            <span
              className="ticon"
              style={{
                background: "var(--accent-soft)",
                borderColor: "rgba(0,255,157,.3)",
                color: "var(--accent)",
              }}
            >
              <Search size={22} />
            </span>
            Результаты <em>поиска</em>
          </h2>
        </div>
        <div className="countdown-pill" style={{ borderStyle: "dashed" }}>
          <Search size={15} />
          <span className="t">{total.toLocaleString("ru-RU")} найдено</span>
        </div>
      </div>

      <div className="toolbar">
        <div className="search-wrap">
          <Search size={17} />
          <input
            id="catalogSearch"
            ref={inputRef}
            className="search-input"
            type="text"
            placeholder="Найти игру"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            aria-label="Поиск по сайту"
          />
          {searchQuery && (
            <button
              className="search-clear"
              onClick={() => onSearchQueryChange("")}
              aria-label="Очистить поиск"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      {total === 0 ? (
        <div className="empty">
          <Ghost size={44} strokeWidth={1.4} />
          <h3>Ничего не найдено</h3>
          <p>По запросу «{query}» совпадений нет. Попробуйте изменить запрос — или напишите нам, и мы подберём игру под заказ.</p>
          <div style={{ marginTop: 12 }}>
            <ContactDropdown />
          </div>
        </div>
      ) : (
        <>
          <p className="collections-intro">
            Запрос «{query}»: показаны все совпадения из разделов «Скидки недели», «Подборки»,
            «Распродажа», «Самые желанные», «Бестселлеры» и «Все игры».
          </p>
          {groups.map((group) => (
            <ResultGroup
              key={group.id}
              group={group}
              cartIds={cartIds}
              onToggle={toggle}
              openCart={openCart}
              onZoom={(src, name) => setZoomed({ src, name })}
              searchQuery={searchQuery}
            />
          ))}
        </>
      )}

      <AnimatePresence>
        {zoomed && (
          <motion.div
            className="cover-zoom"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setZoomed(null)}
            role="dialog"
            aria-modal="true"
            aria-label={`Обложка: ${zoomed.name}`}
          >
            <motion.div
              className="cover-zoom-card"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.2, 0.7, 0.2, 1] }}
            >
              <img src={zoomed.src} alt={zoomed.name} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
