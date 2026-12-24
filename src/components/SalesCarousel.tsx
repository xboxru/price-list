import { ChevronLeft, ChevronRight, Plus, ShoppingCart, Tag } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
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
              <Tag size={8} />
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
 * Витрина с фоном: за лентой — размытая обложка центральной игры, при листании фон меняется.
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
  const scrollRef = useRef<(dir: number) => void>(() => {});
  const onOpenSaleRef = useRef(onOpenSale);
  onOpenSaleRef.current = onOpenSale;
  const list = items ? items.slice(0, LIMIT) : [];
  // фон витрины — обложка игры, которая сейчас в центре


  // 3D-наклон карточек считается по плавно догоняющей позиции прокрутки,
  // поэтому при свайпе, колесе и стрелках карточки двигаются без рывков.
  useLayoutEffect(() => {
    const rail = railRef.current;
    if (!rail || list.length === 0) return;

    let raf = 0;
    let anim = 0;
    // кэш карточек, чтобы не искать DOM каждый кадр
    const slideData = Array.from(rail.querySelectorAll<HTMLElement>(".sale-slide")).map((slide) => ({
      slide,
      inner: slide.querySelector<HTMLElement>(".sale-slide-inner"),
    }));
    let scrollTimer = 0;
    let target = rail.scrollLeft;
    let pos = target;
    let running = false;
    let dragId: number | null = null;
    let downTarget: EventTarget | null = null;
    let dragStartX = 0;
    let dragStartScroll = 0;
    let lastX = 0;
    let lastT = 0;
    let velocity = 0;
    let moved = 0;
    let dragEndedAt = -1000;

    const apply = (scrollPos: number) => {
      const mid = scrollPos + rail.clientWidth / 2;
      const half = Math.max(rail.clientWidth / 2, 1);
      let nearestDist = Infinity;
      slideData.forEach(({ slide, inner }) => {
        if (!inner) return;
        const center = slide.offsetLeft + slide.offsetWidth / 2;
        // карточка, почти в центре, рендерится без наклона/масштаба —
        // иначе 3D-трансформ размывает текст на субпикселях
        let t = Math.max(-1.2, Math.min(1.2, (center - mid) / half));
        // центральная карточка рендерится без трансформа — текст не размывается
        if (Math.abs(t) < 0.22) t = 0;
        const a = Math.min(1, Math.abs(t));
        if (Math.abs(center - mid) < nearestDist) {
          nearestDist = Math.abs(center - mid);
        }
        const ry = (t * 22).toFixed(2);
        const tz = (-a * 84).toFixed(1);
        const ty = (a * 5).toFixed(1);
        const sc = (1 - a * 0.13).toFixed(3);
        inner.style.transform = `perspective(1200px) rotateY(${ry}deg) translate3d(0, ${ty}px, ${tz}px) scale(${sc})`;
        slide.style.zIndex = String(Math.round((1 - a) * 100));
        slide.classList.toggle("is-center", a < 0.22);
      });
    };

    const loop = () => {
      raf = 0;
      const diff = target - pos;
      if (Math.abs(diff) < 0.25) {
        pos = target;
        apply(pos);
        running = false;
        return;
      }
      // на мобильных догоняем за один кадр — без вязкости
      const factor = window.innerWidth <= 720 ? 1 : 0.16;
      pos += diff * factor;
      apply(pos);
      raf = requestAnimationFrame(loop);
    };

    // во время прокрутки отключаем подъём карточки под курсором,
    // иначе карточки под мышью дёргаются вверх и обратно
    const markScrolling = () => {
      rail.classList.add("is-scrolling");
      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(() => rail.classList.remove("is-scrolling"), 140);
    };

    const kick = () => {
      target = rail.scrollLeft;
      markScrolling();
      // в скрытой вкладке requestAnimationFrame не работает — ставим позицию сразу
      if (document.hidden) {
        pos = target;
        apply(pos);
        return;
      }
      if (!running) {
        running = true;
        raf = requestAnimationFrame(loop);
      }
    };

    const stopAnim = () => {
      if (anim) {
        cancelAnimationFrame(anim);
        anim = 0;
      }
    };

    // плавная прокрутка с easeOutQuart для стрелок и инерции после перетаскивания
    const scrollToX = (to: number) => {
      stopAnim();
      const from = rail.scrollLeft;
      const max = Math.max(0, rail.scrollWidth - rail.clientWidth);
      const end = Math.max(0, Math.min(max, to));
      const dist = Math.abs(end - from);
      if (dist < 1) return;
      if (document.hidden) {
        rail.scrollLeft = end;
        return;
      }
      const dur = Math.min(640, Math.max(280, dist * 0.55));
      const t0 = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - t0) / dur);
        const e = 1 - Math.pow(1 - p, 4);
        rail.scrollLeft = from + (end - from) * e;
        if (p < 1) anim = requestAnimationFrame(step);
        else anim = 0;
      };
      anim = requestAnimationFrame(step);
    };

    scrollRef.current = (dir: number) => {
      stopAnim();
      const step = Math.max(rail.clientWidth * 0.7, 230);
      scrollToX(rail.scrollLeft + dir * step);
    };

    // перетаскивание мышью — на телефоне работает нативный свайп
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      // не начинаем перетаскивание, если нажали на кнопку/ссылку внутри карточки
      const target = e.target as HTMLElement | null;
      // перетаскивание не начинаем только на кнопках корзины (плюс/корзина),
      // чтобы не ломать их клик; на остальных кнопках (в т.ч. открытие карточки) drag разрешён
      const cartBtn = target?.closest(".cart-row-btn, .order-mini");
      if (cartBtn) return;
      stopAnim();
      dragId = e.pointerId;
      downTarget = e.target;
      dragStartX = e.clientX;
      dragStartScroll = rail.scrollLeft;
      lastX = e.clientX;
      lastT = performance.now();
      velocity = 0;
      moved = 0;
      rail.classList.add("is-dragging");
      rail.setPointerCapture(e.pointerId);
      // preventDefault здесь гасит последующий click по карточке — не вызываем,
      // иначе переход в «Распродажу» по клику не срабатывает
    };

    const onPointerMove = (e: PointerEvent) => {
      if (dragId !== e.pointerId) return;
      const dx = e.clientX - dragStartX;
      moved = Math.max(moved, Math.abs(dx));
      const now = performance.now();
      const dt = Math.max(1, now - lastT);
      velocity = velocity * 0.6 + ((e.clientX - lastX) / dt) * 0.4;
      lastX = e.clientX;
      lastT = now;
      rail.scrollLeft = dragStartScroll - dx;
    };

    const finishDrag = (e: PointerEvent) => {
      if (dragId !== e.pointerId) return;
      dragId = null;
      rail.classList.remove("is-dragging");
      try {
        rail.releasePointerCapture(e.pointerId);
      } catch {
        // захват уже снят браузером
      }
      if (moved > 6) {
        dragEndedAt = performance.now();
        if (Math.abs(velocity) > 0.12) scrollToX(rail.scrollLeft - velocity * 240);
      } else {
        // тап по карточке (без перетаскивания) — переходим в «Распродажу»
        dragEndedAt = performance.now();
        const slide = (downTarget as HTMLElement | null)?.closest?.(".sale-slide") as HTMLElement | null;
        const id = slide?.getAttribute("data-sale-id");
        if (id) onOpenSaleRef.current(id);
      }
      downTarget = null;
    };

    // после перетаскивания клик по карточке не должен её открывать
    const onClickCapture = (e: MouseEvent) => {
      if (performance.now() - dragEndedAt < 150) {
        e.stopPropagation();
        e.preventDefault();
      }
    };

    const onResize = () => {
      stopAnim();
      target = rail.scrollLeft;
      pos = target;
      apply(pos);
    };

    // при открытии страницы центрируем 5-ю и 6-ю карточки
    if (list.length >= 6) {
      const slides = rail.querySelectorAll<HTMLElement>(".sale-slide");
      const s4 = slides[4];
      const s5 = slides[5];
      if (s4 && s5) {
        const c4 = s4.offsetLeft + s4.offsetWidth / 2;
        const c5 = s5.offsetLeft + s5.offsetWidth / 2;
        const mid = (c4 + c5) / 2;
        const desired = Math.max(0, mid - rail.clientWidth / 2);
        target = desired;
        pos = desired;
        rail.scrollLeft = desired;
      }
    }
    apply(pos);
    rail.addEventListener("scroll", kick, { passive: true });
    rail.addEventListener("pointerdown", onPointerDown);
    rail.addEventListener("pointermove", onPointerMove);
    rail.addEventListener("pointerup", finishDrag);
    rail.addEventListener("pointercancel", finishDrag);
    rail.addEventListener("click", onClickCapture, true);
    window.addEventListener("resize", onResize);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null;
    ro?.observe(rail);
    return () => {
      stopAnim();
      window.clearTimeout(scrollTimer);
      if (raf) cancelAnimationFrame(raf);
      rail.removeEventListener("scroll", kick);
      rail.removeEventListener("pointerdown", onPointerDown);
      rail.removeEventListener("pointermove", onPointerMove);
      rail.removeEventListener("pointerup", finishDrag);
      rail.removeEventListener("pointercancel", finishDrag);
      rail.removeEventListener("click", onClickCapture, true);
      window.removeEventListener("resize", onResize);
      ro?.disconnect();
    };
  }, [list.length]);

  if (list.length === 0) return null;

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
        <button
          type="button"
          className="sale-all-arrow"
          onClick={onOpenAll}
          aria-label="Смотреть всю распродажу"
          title="Смотреть всю распродажу"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="sale-rail-wrap">
        <button
          type="button"
          className="sale-rail-arrow prev"
          onClick={() => scrollRef.current(-1)}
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
          onClick={() => scrollRef.current(1)}
          aria-label="Следующие игры"
        >
          <ChevronRight size={20} />
        </button>
      </div>
    </section>
  );
}
