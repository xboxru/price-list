import { Plus, ShoppingCart, Tag } from "lucide-react";
import { useEffect, useState } from "react";
import { fetchSales } from "../lib/adminSheet";
import type { SaleItem } from "../lib/sales";
import { useGameCover } from "../hooks/useGameCover";
import { platformShortLabel } from "../lib/games";
import { CoverView } from "./CoverImage";

function SaleCard({
  item,
  index,
  inCart,
  addToCart,
  openCart,
}: {
  item: SaleItem;
  index: number;
  inCart: boolean;
  addToCart: (id: string, name: string, price: string) => void;
  openCart: () => void;
}) {
  const { src, loading } = useGameCover(item.title, item.cover ?? undefined);

  return (
    <article
      className={`store-card store-card-fadein ${inCart ? "in-cart-row" : ""}`}
      style={{ animationDelay: `${index * 0.05}s` }}
    >
      <div className="store-thumb-wrap">
        <CoverView className="store-thumb" title={item.title} src={src} pending={loading} />
        <span className="store-discount">SALE</span>
      </div>

      <div className="store-body">
        <div className="store-meta">Распродажа</div>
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
              onClick={() => addToCart(item.id, item.title, item.price)}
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

export default function Sales({
  cartIds,
  addToCart,
  openCart,
}: {
  cartIds: Set<string>;
  addToCart: (id: string, name: string, price: string) => void;
  openCart: () => void;
}) {
  // Распродажа из листа «Распродажи» Google Таблицы; null — ещё грузится или таблица недоступна
  const [items, setItems] = useState<SaleItem[] | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetchSales().then((list) => {
      if (!cancelled) setItems(list ?? []);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="subs-section sales-section" id="sales">
      <div className="section-head">
        <div>
          <div className="section-kicker">распродажа</div>
          <h2 className="section-title">
            <span
              className="ticon"
              style={{
                background: "rgba(255,46,85,0.15)",
                borderColor: "rgba(255,46,85,.35)",
                color: "#ff2e55",
              }}
            >
              <Tag size={22} />
            </span>
            Распродажа <em style={{ color: "#ff2e55" }}>игр</em>
          </h2>
        </div>
      </div>

      {items === null ? (
        <p className="collections-intro">Распродажа загружается…</p>
      ) : items.length === 0 ? (
        <p className="collections-intro">Список распродажи пока пуст.</p>
      ) : (
        <div className="store-cards-grid">
          {items.map((item, index) => (
            <SaleCard
              key={item.id}
              item={item}
              index={index}
              inCart={cartIds.has(item.id)}
              addToCart={addToCart}
              openCart={openCart}
            />
          ))}
        </div>
      )}
    </section>
  );
}
