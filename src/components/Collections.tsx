import { Plus, ShoppingCart, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { resolveCollection, type CollectionCard } from "../lib/collections";
import {
  AUTHOR_COLLECTIONS,
  resolveAuthorCollections,
  type AuthorCollectionDef,
} from "../lib/authorCollections";
import { fetchAuthorDefs, fetchSales, getCachedSales } from "../lib/adminSheet";
import type { SaleItem } from "../lib/sales";
import { useGameCover } from "../hooks/useGameCover";
import { normalize, platformShortLabel, type Game } from "../lib/games";
import { CoverView } from "./CoverImage";

interface CardProps {
  item: CollectionCard;
  index: number;
  inCart: boolean;
  addToCart: (id: string, name: string, price: string) => void;
  openCart: () => void;
}

function CollectionItem({ item, index, inCart, addToCart, openCart }: CardProps) {
  const key = `collection-${item.id}`;
  const { src, loading, genres } = useGameCover(item.title, item.cover);
  const meta = genres.length ? genres.join(" · ") : item.collection;

  return (
    <article
      className={`store-card store-card-fadein ${inCart ? "in-cart-row" : ""}`}
      style={{ animationDelay: `${index * 0.05}s` }}
    >
      <div className="store-thumb-wrap">
        <CoverView className="store-thumb" title={item.title} src={src} pending={loading} />
        {item.badge && <span className="store-discount">{item.badge}</span>}
      </div>

      <div className="store-body">
        <div className="store-meta" title={meta}>
          {meta}
        </div>
        <h3 className="store-title">{item.title}</h3>

        <div className="store-platforms">
          {item.platforms.map((platform) => (
            <span
              className={`store-platform ${platform === "PC" ? "platform-pc" : "platform-console"}`}
              key={platform}
            >
              <span className="pl-full">{platform}</span>
              <span className="pl-short">{platformShortLabel(platform)}</span>
            </span>
          ))}
        </div>

        <div className="store-footer">
          <span className="store-price">{item.price}</span>
          {inCart ? (
            <button className="order-mini" onClick={() => openCart()} title="Открыть корзину">
              <ShoppingCart size={14} />
            </button>
          ) : (
            <button
              className="cart-row-btn in-deal"
              onClick={() => addToCart(key, item.title, item.price)}
              title="Добавить в корзину"
            >
              <Plus size={14} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

interface CollectionsProps {
  games: Game[];
  cartIds: Set<string>;
  addToCart: (id: string, name: string, price: string) => void;
  openCart: () => void;
  searchQuery?: string;
}

const DAILY = "daily";
/** Сколько карточек показывать сразу */
const CHUNK = 30;
/** Подборка «Отличная цена» показывает игры из распродажи не дороже этой суммы (₽) */
const GREAT_PRICE_LIMIT = 1500;
const GREAT_PRICE_TITLE = /^отличная\s+цена$/i;

function saleCards(items: SaleItem[], badge: string, collection: string): CollectionCard[] {
  return items
    .filter((item) => item.priceValue <= GREAT_PRICE_LIMIT)
    .map((item) => ({
      id: item.id,
      title: item.title,
      price: item.price,
      platforms: item.platforms,
      badge,
      collection,
      cover: item.cover ?? undefined,
    }));
}

export default function Collections({ games, cartIds, addToCart, openCart, searchQuery }: CollectionsProps) {
  const daily = useMemo(() => resolveCollection(games), [games]);
  // Подборки из листа «Подборки» в Google Таблице; если листа нет — список из кода
  const [defs, setDefs] = useState<AuthorCollectionDef[] | null>(null);
  const [sales, setSales] = useState<SaleItem[] | null>(() => getCachedSales());
  useEffect(() => {
    let cancelled = false;
    fetchAuthorDefs().then((d) => {
      if (!cancelled) setDefs(d ?? AUTHOR_COLLECTIONS);
    });
    fetchSales().then((list) => {
      if (!cancelled && list) setSales(list);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const authors = useMemo(() => {
    if (!defs) return [];
    const resolved = resolveAuthorCollections(games, defs);
    const saleList = sales ?? getCachedSales() ?? [];
    return resolved
      .map((c, i) => {
        const def = defs[i];
        // «Отличная цена» — игры из листа «Распродажи» до 3000 ₽
        if (def && GREAT_PRICE_TITLE.test(def.title.trim()) && saleList.length) {
          const cards = saleCards(saleList, def.badge ?? "", def.title);
          if (cards.length) return { ...c, cards };
        }
        return c;
      })
      .filter((c) => c.cards.length > 0);
  }, [games, defs, sales]);
  const [active, setActive] = useState<string>(DAILY);

  const current = authors.find((c) => c.id === active);
  const cards = current ? current.cards : daily;
  const q = normalize(searchQuery ?? "");
  const matchingCards = q ? cards.filter((c) => normalize(c.title).includes(q)) : cards;

  const [visible, setVisible] = useState(CHUNK);
  useEffect(() => {
    setVisible(CHUNK);
  }, [active, q, cards.length]);
  const shown = Math.min(visible, matchingCards.length);
  const visibleCards = matchingCards.slice(0, shown);

  return (
    <section className="collections-section" id="collections">
      <div className="section-head">
        <div>
          <div className="section-kicker">03 · подборки от магазина</div>
          <h2 className="section-title">
            <span
              className="ticon"
              style={{
                background: "var(--accent-soft)",
                borderColor: "rgba(0,255,157,.3)",
                color: "var(--accent)",
              }}
            >
              <Sparkles size={22} />
            </span>
            Игровые <em>подборки</em>
          </h2>
        </div>
      </div>

      {authors.length > 0 && (
        <div className="collection-tabs" role="tablist" aria-label="Подборки">
          <button
            role="tab"
            aria-selected={!current}
            className={`collection-tab ${!current ? "active" : ""}`}
            onClick={() => setActive(DAILY)}
          >
            Подборка дня
          </button>
          {authors.map((c) => (
            <button
              key={c.id}
              role="tab"
              aria-selected={current?.id === c.id}
              className={`collection-tab ${current?.id === c.id ? "active" : ""}`}
              onClick={() => setActive(c.id)}
            >
              {c.title}
              <span className="collection-tab-count">{c.cards.length}</span>
            </button>
          ))}
        </div>
      )}

      {(current ? current.description : true) && (
        <p className="collections-intro">
          {current
            ? current.description
            : "Подборка дня: игры по самым низким ценам из нашего прайса. Набор обновляется каждый день."}
        </p>
      )}

      <div className="store-cards-grid">
        {cards.length === 0 && (
          <p className="collections-intro">Подборка загружается…</p>
        )}
        {visibleCards.map((item, index) => (
          <CollectionItem
            key={`${current?.id ?? DAILY}-${item.id}`}
            item={item}
            index={index}
            inCart={cartIds.has(`collection-${item.id}`)}
            addToCart={addToCart}
            openCart={openCart}
          />
        ))}
      </div>

      {shown < matchingCards.length && (
        <div className="list-more">
          <div className="sentinel-note">
            Показано {shown.toLocaleString("ru-RU")} из {matchingCards.length.toLocaleString("ru-RU")}
          </div>
          <button
            className="more-btn"
            onClick={() => setVisible((v) => Math.min(v + CHUNK, matchingCards.length))}
          >
            Показать ещё {Math.min(CHUNK, matchingCards.length - shown)}
          </button>
        </div>
      )}
    </section>
  );
}
