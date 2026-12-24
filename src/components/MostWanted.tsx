import { ChevronRight, Heart, Plus, ShoppingCart } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { SaleItem } from "../lib/sales";
import { useGameCover } from "../hooks/useGameCover";
import { platformShortLabel } from "../lib/games";

const CHUNK = 10;

interface MostWantedProps {
  items: SaleItem[] | null;
  cartIds: Set<string>;
  addToCart: (id: string, name: string, price: string) => void;
  removeFromCart: (id: string) => void;
  openCart: () => void;
  searchQuery?: string;
  onOpenAll?: () => void;
}

export default function MostWanted({ items, cartIds, addToCart, removeFromCart, openCart, searchQuery, onOpenAll }: MostWantedProps) {
  const q = (searchQuery ?? "").trim().toLowerCase().replace(/ё/g, "е");
  const filtered = useMemo(() => {
    const list = items ?? [];
    if (!q) return list;
    return list.filter((it) => it.title.toLowerCase().replace(/ё/g, "е").includes(q));
  }, [items, q]);

  const [visible, setVisible] = useState(CHUNK);
  useEffect(() => { setVisible(CHUNK); }, [searchQuery, items]);

  if (items !== null && filtered.length === 0 && !q) return null;

  const shown = Math.min(visible, filtered.length);

  return (
    <section className="collections-section wanted-section" id="wanted">
      <div className="section-head">
        <div>
          <div className="section-kicker">самые желанные</div>
          <h2 className="section-title">
            <span
              className="ticon"
              style={{
                background: "rgba(255, 92, 184, 0.15)",
                borderColor: "rgba(255, 92, 184, .35)",
                color: "#ff5cb8",
              }}
            >
              <Heart size={22} />
            </span>
            Самые <em style={{ color: "#ff5cb8" }}>желанные</em> игры
          </h2>
        </div>
        {onOpenAll && (
          <button
            type="button"
            className="sale-all-arrow"
            onClick={onOpenAll}
            aria-label="Смотреть все самые желанные игры"
            title="Смотреть все самые желанные игры"
            style={{ marginLeft: "auto" }}
          >
            <ChevronRight size={18} />
          </button>
        )}
      </div>

      {items === null ? (
        <div className="rows">
          {Array.from({ length: 6 }).map((_, i) => (
            <div className="skel-row" key={i} style={{ opacity: 1 - i * 0.08 }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <p className="collections-intro">Список пока пуст.</p>
      ) : (
        <>
          <div className="rows">
            {filtered.slice(0, visible).map((item, index) => (
              <WantedRow
                key={item.id}
                item={item}
                index={index}
                inCart={cartIds.has(item.id)}
                onAdd={() => addToCart(item.id, item.title, item.price)}
                onRemove={() => removeFromCart(item.id)}
                onOpenCart={openCart}
              />
            ))}
          </div>
          {shown < filtered.length && (
            <div className="list-more">
              <div className="sentinel-note">
                Показано {shown.toLocaleString("ru-RU")} из {filtered.length.toLocaleString("ru-RU")}
              </div>
              <button
                className="more-btn"
                onClick={() => setVisible((v) => Math.min(v + CHUNK, filtered.length))}
              >
                Показать ещё {Math.min(CHUNK, filtered.length - shown)}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function WantedRow({
  item,
  index,
  inCart,
  onAdd,
  onRemove,
  onOpenCart,
}: {
  item: SaleItem;
  index: number;
  inCart: boolean;
  onAdd: () => void;
  onRemove: () => void;
  onOpenCart: () => void;
}) {
  const { src } = useGameCover(item.title, item.cover ?? undefined);

  return (
    <div
      className={`row ${inCart ? "in-cart-row" : ""}`}
      onClick={() => (inCart ? onRemove() : onAdd())}
      title={inCart ? "Убрать из корзины" : "Добавить в корзину"}
    >
      <span className="row-idx">{String(index + 1).padStart(4, "0")}</span>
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
        <span className="row-badges">
          <span className="hot-badge" style={{ background: "linear-gradient(135deg,#ff8ac8,#ff5cb8)", color: "#fff" }}>
            <Heart size={10} />
            ХИТ
          </span>
        </span>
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
