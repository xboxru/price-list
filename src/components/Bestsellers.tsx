import { ChevronDown, ChevronRight, Crown, Flame, Plus, ShoppingCart } from "lucide-react";
import { useEffect, useState } from "react";
import type { SaleItem } from "../lib/sales";
import { useGameCover } from "../hooks/useGameCover";
import { platformShortLabel } from "../lib/games";

/** Сколько строк списка показываем под пьедесталом */
const CHUNK = 7;
/** Сколько мест на пьедестале */
const PODIUM = 3;

interface BestsellersProps {
  items: SaleItem[] | null;
  cartIds: Set<string>;
  addToCart: (id: string, name: string, price: string) => void;
  removeFromCart: (id: string) => void;
  openCart: () => void;
  /** Переход в полную категорию «Бестселлеры» */
  onOpenAll?: () => void;
}

/**
 * «Бестселлеры» на главной: топ-3 на пьедестале (первое место выше и в золоте),
 * остальные — списком ниже, как в «Самых желанных».
 * Список берётся из листа «Бестселлеры» (см. src/lib/adminSheet.ts).
 */
export default function Bestsellers({ items, cartIds, addToCart, removeFromCart, openCart, onOpenAll }: BestsellersProps) {
  const [visible, setVisible] = useState(CHUNK);
  useEffect(() => {
    setVisible(CHUNK);
  }, [items]);

  if (items !== null && items.length === 0) return null;

  const list = items ?? [];
  const podium = list.slice(0, PODIUM);
  const rest = list.slice(PODIUM);

  return (
    <section className="collections-section best-section" id="bestsellers">
      <div className="section-head">
        <div>
          <div className="section-kicker">бестселлеры</div>
          <h2 className="section-title">
            <span
              className="ticon"
              style={{
                background: "rgba(255, 190, 60, 0.14)",
                borderColor: "rgba(255, 190, 60, .35)",
                color: "#ffbe3c",
              }}
            >
              <Flame size={22} />
            </span>
            <em style={{ color: "#ffbe3c" }}>Бестселлеры</em>
          </h2>
        </div>
        {onOpenAll && (
          <div className="best-head-right">
            <button
              type="button"
              className="sale-all-arrow"
              onClick={onOpenAll}
              aria-label="Смотреть все бестселлеры"
              title="Смотреть все бестселлеры"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </div>

      {items === null ? (
        <div className="best-podium">
          {[0, 1, 2].map((i) => (
            <div className="best-card best-card-skel" key={i} />
          ))}
        </div>
      ) : (
        <>
          <div className="best-podium">
            {podium.map((item, i) => (
              <BestCard
                key={item.id}
                item={item}
                rank={i + 1}
                inCart={cartIds.has(item.id)}
                onAdd={() => addToCart(item.id, item.title, item.price)}
                onRemove={() => removeFromCart(item.id)}
                onOpenCart={openCart}
              />
            ))}
          </div>

          {rest.length > 0 && (
            <>
              <div className="rows best-list">
                {rest.slice(0, visible).map((item, i) => (
                  <BestRow
                    key={item.id}
                    item={item}
                    rank={PODIUM + i + 1}
                    inCart={cartIds.has(item.id)}
                    onAdd={() => addToCart(item.id, item.title, item.price)}
                    onRemove={() => removeFromCart(item.id)}
                    onOpenCart={openCart}
                  />
                ))}
              </div>
              <div className="list-more">
                {visible < rest.length ? (
                  <>
                    <div className="sentinel-note">
                      Показано {Math.min(visible, rest.length).toLocaleString("ru-RU")} из {rest.length.toLocaleString("ru-RU")}
                    </div>
                    <button
                      className="more-btn"
                      onClick={() => setVisible((v) => Math.min(v + CHUNK, rest.length))}
                    >
                      Показать ещё {Math.min(CHUNK, rest.length - visible)}
                      <ChevronDown size={16} />
                    </button>
                  </>
                ) : (
                  <div className="sentinel-note">Конец списка</div>
                )}
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}

/** Карточка пьедестала:№1 — золото и выше, №2 — серебро, №3 — бронза */
function BestCard({
  item,
  rank,
  inCart,
  onAdd,
  onRemove,
  onOpenCart,
}: {
  item: SaleItem;
  rank: number;
  inCart: boolean;
  onAdd: () => void;
  onRemove: () => void;
  onOpenCart: () => void;
}) {
  const { src } = useGameCover(item.title, item.cover ?? undefined);

  return (
    <article
      className={`best-card rank-${rank} ${inCart ? "in-cart-row" : ""}`}
      data-rank={rank}
      onClick={() => (inCart ? onRemove() : onAdd())}
      title={inCart ? "Убрать из корзины" : "Добавить в корзину"}
    >
      <div className="best-card-cover">
        {src ? (
          <img src={src} alt="" loading="lazy" draggable={false} />
        ) : (
          <span className="best-card-empty" aria-hidden="true">
            {item.title.trim().charAt(0).toUpperCase()}
          </span>
        )}
        <span className="best-rank">
          <Crown size={12} />№{rank}
        </span>
      </div>
      <div className="best-card-body">
        <div className="best-card-name">{item.title}</div>
        {item.genres && item.genres.length > 0 && (
          <div className="best-card-genres">{item.genres.join(" · ")}</div>
        )}
        {item.platforms.length > 0 && (
          <span className="store-platforms best-card-platforms">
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
        <div className="best-card-foot">
          <span className="best-card-price">{item.price}</span>
          {inCart ? (
            <button
              type="button"
              className="order-mini"
              onClick={(e) => {
                e.stopPropagation();
                onOpenCart();
              }}
              title="Открыть корзину"
            >
              <ShoppingCart size={15} />
            </button>
          ) : (
            <button
              type="button"
              className="cart-row-btn"
              onClick={(e) => {
                e.stopPropagation();
                onAdd();
              }}
              title="Добавить в корзину"
            >
              <Plus size={15} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

/** Строка списка для мест ниже пьедестала */
function BestRow({
  item,
  rank,
  inCart,
  onAdd,
  onRemove,
  onOpenCart,
}: {
  item: SaleItem;
  rank: number;
  inCart: boolean;
  onAdd: () => void;
  onRemove: () => void;
  onOpenCart: () => void;
}) {
  const { src } = useGameCover(item.title, item.cover ?? undefined);

  return (
    <div
      className={`row best-row ${inCart ? "in-cart-row" : ""}`}
      onClick={() => (inCart ? onRemove() : onAdd())}
      title={inCart ? "Убрать из корзины" : "Добавить в корзину"}
    >
      <span className="row-idx best-row-idx">{String(rank).padStart(2, "0")}</span>
      {src ? (
        <span className="row-cover" style={{ overflow: "hidden" }}>
          <img src={src} alt="" loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </span>
      ) : (
        <span className="row-cover row-cover-empty" aria-hidden="true">
          <span className="row-cover-initial">{item.title.trim().charAt(0).toUpperCase()}</span>
        </span>
      )}
      <span className="row-name">
        <span className="row-name-text">{item.title}</span>
        {item.genres && item.genres.length > 0 && (
          <span className="row-genres">{item.genres.join(" · ")}</span>
        )}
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
            onOpenCart();
          }}
          title="Открыть корзину"
        >
          <ShoppingCart size={14} />
        </button>
      ) : (
        <button
          type="button"
          className="cart-row-btn"
          onClick={(e) => {
            e.stopPropagation();
            onAdd();
          }}
          title="Добавить в корзину"
        >
          <Plus size={14} />
        </button>
      )}
    </div>
  );
}
