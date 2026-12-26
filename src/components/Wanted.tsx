import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Crown, Flame, Heart, Plus, ShoppingCart } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { SaleItem } from "../lib/sales";
import { useGameCover } from "../hooks/useGameCover";
import { platformShortLabel } from "../lib/games";

const CHUNK = 60;
const ease = [0.2, 0.7, 0.2, 1] as const;

function WantedRow({
  item,
  index,
  inCart,
  highlight,
  addToCart,
  removeFromCart,
  openCart,
  onZoom,
  nameOpen,
  onToggleName,
  isBest,
}: {
  item: SaleItem;
  index: number;
  inCart: boolean;
  highlight?: boolean;
  isBest?: boolean;
  addToCart: (id: string, name: string, price: string) => void;
  removeFromCart: (id: string) => void;
  openCart: () => void;
  onZoom: (src: string, name: string) => void;
  nameOpen: boolean;
  onToggleName: (id: string, e: React.MouseEvent<HTMLSpanElement>) => void;
}) {
  const { src } = useGameCover(item.title, item.cover ?? undefined);

  return (
    <div
      className={`row ${inCart ? "in-cart-row" : ""} ${highlight ? "shared-hit" : ""}`}
      data-sale-id={item.id}
      onClick={() => (inCart ? removeFromCart(item.id) : addToCart(item.id, item.title, item.price))}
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
        <span className="row-badges">
          {isBest ? (
            <span className="hot-badge" style={{ background: "linear-gradient(135deg,#ffe08a,#ffbe3c)", color: "#17130c" }}>
              <Crown size={10} />
              ТОП
            </span>
          ) : (
            <span className="hot-badge" style={{ background: "linear-gradient(135deg,#ff8ac8,#ff5cb8)", color: "#fff" }}>
              <Heart size={10} />
              ХИТ
            </span>
          )}
        </span>
        <span
          className={`row-name-text ${nameOpen ? "expanded" : ""}`}
          onClick={(e) => onToggleName(item.id, e)}
        >
          {item.title}
        </span>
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

export default function Wanted({
  items,
  cartIds,
  addToCart,
  removeFromCart,
  openCart,
  searchQuery,
  variant = "wanted",
}: {
  items: SaleItem[] | null;
  cartIds: Set<string>;
  addToCart: (id: string, name: string, price: string) => void;
  removeFromCart: (id: string) => void;
  openCart: () => void;
  searchQuery?: string;
  /** «bestsellers» — страница категории «Бестселлеры» в золотом стиле */
  variant?: "wanted" | "bestsellers";
}) {
  const isBest = variant === "bestsellers";
  const accentColor = isBest ? "#ffbe3c" : "#ff5cb8";
  const [visible, setVisible] = useState(CHUNK);
  const [zoomed, setZoomed] = useState<{ src: string; name: string } | null>(null);
  const [expandedNames, setExpandedNames] = useState<Set<string>>(new Set());
  const query = searchQuery ?? "";

  useEffect(() => {
    if (!zoomed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomed(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomed]);

  useEffect(() => {
    setVisible(CHUNK);
  }, [searchQuery]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/ё/g, "е");
    const list = items ?? [];
    if (!q) return list;
    return list.filter((it) => it.title.toLowerCase().replace(/ё/g, "е").includes(q));
  }, [items, searchQuery]);

  useEffect(() => {
    setVisible(CHUNK);
  }, [filtered.length]);

  const toggleName = (id: string, e: React.MouseEvent<HTMLSpanElement>) => {
    const el = e.currentTarget;
    const isOpen = expandedNames.has(id);
    if (!isOpen && el.scrollHeight <= el.clientHeight + 1) return;
    e.stopPropagation();
    setExpandedNames((prev) => {
      const next = new Set(prev);
      if (isOpen) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const chunks = useMemo(() => {
    const out: SaleItem[][] = [];
    const list = filtered.slice(0, visible);
    for (let i = 0; i < list.length; i += CHUNK) out.push(list.slice(i, i + CHUNK));
    return out;
  }, [filtered, visible]);

  const total = filtered.length;
  const shown = Math.min(visible, total);

  return (
    <section className={`subs-section wanted-section ${isBest ? "best-page-section" : ""}`} id={isBest ? "bestsellers" : "wanted"}>
      <div className="section-head">
        <div>
          <div className="section-kicker">{isBest ? "бестселлеры" : "самые желанные"}</div>
          <h2 className="section-title">
            <span
              className="ticon"
              style={{
                background: isBest ? "rgba(255, 190, 60, 0.14)" : "rgba(255, 92, 184, 0.15)",
                borderColor: isBest ? "rgba(255, 190, 60, .35)" : "rgba(255, 92, 184, .35)",
                color: accentColor,
              }}
            >
              {isBest ? <Flame size={22} /> : <Heart size={22} />}
            </span>
            {isBest ? (
              <em style={{ color: accentColor }}>Бестселлеры</em>
            ) : (
              <>
                Самые <em style={{ color: accentColor }}>желанные</em> игры
              </>
            )}
          </h2>
        </div>
        {total > 0 && (
          <div
            className="countdown-pill"
            style={{ borderStyle: "dashed", ...(isBest ? { borderColor: "rgba(255, 190, 60, 0.35)", color: "#ffbe3c" } : {}) }}
          >
            {isBest ? <Crown size={15} /> : <Heart size={15} />}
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
        <p className="collections-intro">Список пока пуст.</p>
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
                <WantedRow
                  key={item.id}
                  item={item}
                  index={ci * CHUNK + ri}
                  inCart={cartIds.has(item.id)}
                  addToCart={addToCart}
                  removeFromCart={removeFromCart}
                  openCart={openCart}
                  onZoom={(src, name) => setZoomed({ src, name })}
                  nameOpen={expandedNames.has(item.id)}
                  onToggleName={toggleName}
                  isBest={isBest}
                />
              ))}
            </motion.div>
          ))}
        </div>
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
              transition={{ duration: 0.2, ease }}
            >
              <img src={zoomed.src} alt={zoomed.name} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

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
