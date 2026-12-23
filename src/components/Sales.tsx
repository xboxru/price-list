import { motion } from "framer-motion";
import { ChevronDown, Plus, ShoppingCart, Tag } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { fetchSales } from "../lib/adminSheet";
import type { SaleItem } from "../lib/sales";
import { useGameCover } from "../hooks/useGameCover";
import { platformShortLabel } from "../lib/games";

const CHUNK = 60;
const ease = [0.2, 0.7, 0.2, 1] as const;

function SaleRow({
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
  const { src } = useGameCover(item.title, item.cover ?? undefined);

  return (
    <div
      className={`row ${inCart ? "in-cart-row" : ""}`}
      onClick={() => (inCart ? openCart() : addToCart(item.id, item.title, item.price))}
      title={inCart ? "Открыть корзину" : "Добавить в корзину"}
    >
      <span className="row-idx">{String(index + 1).padStart(4, "0")}</span>
      {src ? (
        <span className="row-cover">
          <img src={src} alt="" loading="lazy" />
        </span>
      ) : (
        <span className="row-cover row-cover-empty" aria-hidden="true">
          <span className="row-cover-initial">{item.title.trim().charAt(0).toUpperCase()}</span>
        </span>
      )}
      <span className="row-name">
        <span className="row-badges">
          <span className="hot-badge sale-badge">
            <Tag size={10} />
            SALE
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
  const [visible, setVisible] = useState(CHUNK);

  useEffect(() => {
    let cancelled = false;
    fetchSales().then((list) => {
      if (!cancelled) setItems(list ?? []);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setVisible(CHUNK);
  }, [items?.length]);

  const chunks = useMemo(() => {
    const out: SaleItem[][] = [];
    const list = (items ?? []).slice(0, visible);
    for (let i = 0; i < list.length; i += CHUNK) out.push(list.slice(i, i + CHUNK));
    return out;
  }, [items, visible]);

  const total = items?.length ?? 0;
  const shown = Math.min(visible, total);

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
        {total > 0 && (
          <div className="countdown-pill" style={{ borderStyle: "dashed" }}>
            <Tag size={15} />
            <span className="t">{total.toLocaleString("ru-RU")} позиций</span>
          </div>
        )}
      </div>

      {items === null ? (
        <div className="rows">
          {Array.from({ length: 10 }).map((_, i) => (
            <div className="skel-row" key={i} style={{ opacity: 1 - i * 0.05 }} />
          ))}
        </div>
      ) : total === 0 ? (
        <p className="collections-intro">Список распродажи пока пуст.</p>
      ) : (
        <div className="rows">
          {chunks.map((chunk, ci) => (
            <motion.div
              key={`${ci}-${chunk[0]?.id ?? 0}`}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "120px" }}
              transition={{ duration: 0.45, ease }}
              style={{ display: "flex", flexDirection: "column", gap: 4 }}
            >
              {chunk.map((item, ri) => (
                <SaleRow
                  key={item.id}
                  item={item}
                  index={ci * CHUNK + ri}
                  inCart={cartIds.has(item.id)}
                  addToCart={addToCart}
                  openCart={openCart}
                />
              ))}
            </motion.div>
          ))}
        </div>
      )}

      {items !== null && total > 0 && (
        <div className="list-more">
          {shown < total ? (
            <>
              <div className="sentinel-note">
                Показано {shown.toLocaleString("ru-RU")} из {total.toLocaleString("ru-RU")}
              </div>
              <button
                className="more-btn"
                onClick={() => setVisible((v) => Math.min(v + CHUNK, total))}
              >
                Показать ещё {Math.min(CHUNK, total - shown)}
                <ChevronDown size={16} />
              </button>
            </>
          ) : (
            <div className="sentinel-note">Конец списка</div>
          )}
        </div>
      )}
    </section>
  );
}
