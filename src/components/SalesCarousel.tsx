import { ChevronLeft, ChevronRight, Plus, ShoppingCart, Tag } from "lucide-react";
import { useEffect, useRef } from "react";
import { useGameCover } from "../hooks/useGameCover";
import { platformShortLabel } from "../lib/games";
import type { SaleItem } from "../lib/sales";

/** Сколько карточек показываем в ленте на главной */
const LIMIT = 12;

function SaleSlide({
  item,
  inCart,
  onOpen,
  onAdd,
  onOpenCart,
}: {
  item: SaleItem;
  inCart: boolean;
  onOpen: (id: string) => void;
  onAdd: () => void;
  onOpenCart: () => void;
}) {
  const { src } = useGameCover(item.title, item.cover ?? undefined);

  return (
    <article className={`sale-slide ${inCart ? "in-cart-row" : ""}`} data-sale-id={item.id}>
      <div className="sale-slide-inner">
        <button
          type="button"
          className="sale-slide-open"
          onClick={() => onOpen(item.id)}
          title={`Открыть в распродаже: ${item.title}`}
        >
          <span className="sale-slide-thumb">
            {src ? (
              <img src={src} alt="" loading="lazy" draggable={false} />
            ) : (
              <span className="sale-slide-empty" aria-hidden="true">
                {item.title.trim().charAt(0).toUpperCase()}
              </span>
            )}
            <span className="hot-badge sale-badge sale-slide-badge">
              <Tag size={10} />
              SALE
            </span>
            <span className="sale-slide-shine" aria-hidden="true" />
          </span>
          <span className="sale-slide-name">{item.title}</span>
          {item.platforms.length > 0 && (
            <span className="store-platforms sale-slide-platforms">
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
        </button>
        <div className="sale-slide-foot">
          <span className="sale-slide-price">{item.price}</span>
          {inCart ? (
            <button
              type="button"
              className="order-mini"
              onClick={onOpenCart}
              title="Открыть корзину"
              aria-label={`Открыть корзину: ${item.title}`}
            >
              <ShoppingCart size={14} />
            </button>
          ) : (
            <button
              type="button"
              className="cart-row-btn in-deal"
              onClick={onAdd}
              title="Добавить в корзину"
              aria-label={`Добавить в корзину: ${item.title}`}
            >
              <Plus size={14} />
            </button>
          )}
        </div>
        <span className="sale-slide-shade" aria-hidden="true" />
      </div>
    </article>
  );
}

/**
 * Лента распродажи на главной: 12 позиций из листа «Распродажи».
 * 3D-эффект: карточки у краёв наклоняются и уходят в глубину, центральная — ровная и крупнее.
 * Клик по карточке открывает «Распродажу» и прокручивает к этой игре.
 */
export default function SalesCarousel({
  items,
  cartIds,
  addToCart,
  openCart,
  onOpenSale,
  onOpenAll,
}: {
  items: SaleItem[] | null;
  cartIds: Set<string>;
  addToCart: (id: string, name: string, price: string) => void;
  openCart: () => void;
  onOpenSale: (id: string) => void;
  onOpenAll: () => void;
}) {
  const railRef = useRef<HTMLDivElement>(null);
  const list = items ? items.slice(0, LIMIT) : [];

  // Наклон и глубина каждой карточки зависят от её расстояния до центра ленты
  useEffect(() => {
    const rail = railRef.current;
    if (!rail || list.length === 0) return;
    let raf = 0;

    const apply = () => {
      raf = 0;
      const mid = rail.scrollLeft + rail.clientWidth / 2;
      const half = Math.max(rail.clientWidth / 2, 1);
      const slides = rail.querySelectorAll<HTMLElement>(".sale-slide");
      slides.forEach((slide) => {
        const inner = slide.querySelector<HTMLElement>(".sale-slide-inner");
        if (!inner) return;
        const center = slide.offsetLeft + slide.offsetWidth / 2;
        const t = Math.max(-1.2, Math.min(1.2, (center - mid) / half));
        const a = Math.min(1, Math.abs(t));
        inner.style.setProperty("--ry", `${(t * 26).toFixed(2)}deg`);
        inner.style.setProperty("--tz", `${(-a * 90).toFixed(1)}px`);
        inner.style.setProperty("--ty", `${(a * 6).toFixed(1)}px`);
        inner.style.setProperty("--sc", (1 - a * 0.14).toFixed(3));
        inner.style.setProperty("--dim", (a * 0.5).toFixed(3));
        slide.style.setProperty("--z", String(Math.round((1 - a) * 100)));
        slide.classList.toggle("is-center", a < 0.16);
      });
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };

    apply();
    rail.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onScroll) : null;
    ro?.observe(rail);
    return () => {
      rail.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      ro?.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [list.length]);

  if (list.length === 0) return null;

  const scrollBy = (dir: number) => {
    const rail = railRef.current;
    if (!rail) return;
    rail.scrollBy({ left: dir * Math.max(rail.clientWidth * 0.55, 230), behavior: "smooth" });
  };

  return (
    <section className="sales-rail-section" aria-label="Распродажа игр">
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
        <button type="button" className="btn btn-primary sale-all-btn" onClick={onOpenAll}>
          Смотреть всю распродажу
          <ChevronRight size={16} />
        </button>
      </div>

      <div className="sale-rail-wrap">
        <button
          type="button"
          className="sale-rail-arrow prev"
          onClick={() => scrollBy(-1)}
          aria-label="Предыдущие игры"
        >
          <ChevronLeft size={20} />
        </button>
        <div className="sale-rail" ref={railRef}>
          {list.map((item) => (
            <SaleSlide
              key={item.id}
              item={item}
              inCart={cartIds.has(item.id)}
              onOpen={onOpenSale}
              onAdd={() => addToCart(item.id, item.title, item.price)}
              onOpenCart={openCart}
            />
          ))}
        </div>
        <button
          type="button"
          className="sale-rail-arrow next"
          onClick={() => scrollBy(1)}
          aria-label="Следующие игры"
        >
          <ChevronRight size={20} />
        </button>
      </div>
    </section>
  );
}
