import { AnimatePresence, motion } from "framer-motion";
import { Flame, Plus, ShoppingCart, Sparkles, Timer } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useCountdown } from "../hooks/useCountdown";
import { CoverView } from "./CoverImage";
import { useGameCover } from "../hooks/useGameCover";
import { Deal, formatPrice, isoWeek, normalize, platformShortLabel } from "../lib/games";

interface DealsProps {
  deals: Deal[];
  cartIds: Set<string>;
  addToCart: (id: string, name: string, price: string) => void;
  removeFromCart: (id: string) => void;
  openCart: () => void;
  searchQuery?: string;
}

const ease = [0.2, 0.7, 0.2, 1] as const;

type ZoomTarget = { src: string; name: string };

/** Обложка, по клику открывающая увеличение */
function ZoomCover({
  title,
  cover,
  loading,
  onZoom,
}: {
  title: string;
  cover?: string;
  loading?: "lazy" | "eager";
  onZoom: (target: ZoomTarget) => void;
}) {
  const { src, loading: pending } = useGameCover(title, cover);
  return (
    <button
      type="button"
      className="deal-cover"
      onClick={(e) => {
        e.stopPropagation();
        if (src) onZoom({ src, name: title });
      }}
      disabled={!src}
      title={src ? "Увеличить обложку" : undefined}
      aria-label={`Увеличить обложку: ${title}`}
    >
      <CoverView title={title} src={src} pending={pending} loading={loading} />
    </button>
  );
}

/** Жанры игры из индекса обложек; пока не загрузились — нейтральная подпись */
function DealVibe({ title, fallback }: { title: string; fallback: string }) {
  const { genres } = useGameCover(title);
  return <>{genres.length ? genres.join(" · ") : fallback}</>;
}

/** Платформы бейджами, как в подборках */
function Platforms({ platforms, className = "" }: { platforms: string[]; className?: string }) {
  if (!platforms.length) return null;
  return (
    <div className={`store-platforms ${className}`}>
      {platforms.map((platform) => (
        <span
          className={`store-platform ${platform === "PC" ? "platform-pc" : "platform-console"}`}
          key={platform}
        >
          <span className="pl-full">{platform}</span>
          <span className="pl-short">{platformShortLabel(platform)}</span>
        </span>
      ))}
    </div>
  );
}

export default function Deals({ deals, cartIds, addToCart, removeFromCart, openCart, searchQuery }: DealsProps) {
  const cd = useCountdown();
  const [zoomed, setZoomed] = useState<ZoomTarget | null>(null);

  useEffect(() => {
    if (!zoomed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomed(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomed]);

  const filteredDeals = useMemo(() => {
    const q = normalize(searchQuery ?? "");
    if (!q) return deals;
    return deals.filter((d) => normalize(d.game.title).includes(q) || normalize(d.game.name).includes(q));
  }, [deals, searchQuery]);

  const { spotlight, cards, maxDiscount } = useMemo(() => {
    if (filteredDeals.length === 0) return { spotlight: undefined, cards: [], maxDiscount: 0 };
    const idx = isoWeek() % filteredDeals.length;
    const spot = filteredDeals[idx];
    return {
      spotlight: spot,
      cards: filteredDeals.filter((d) => d !== spot),
      maxDiscount: Math.round(Math.max(...filteredDeals.map((d) => d.discount)) * 100),
    };
  }, [filteredDeals]);

  if (!spotlight) return null;

  // повторное нажатие по позиции снимает её из корзины
  const toggleDeal = (d: Deal) => {
    const id = `deal-${d.game.id}`;
    if (cartIds.has(id)) removeFromCart(id);
    else addToCart(id, d.game.title, d.salePrice);
  };

  const spotInCart = cartIds.has(`deal-${spotlight.game.id}`);

  return (
    <section className="deals-section" id="deals">
      <div className="section-head">
        <div>
          <div className="section-kicker">01 · горячие предложения</div>
          <h2 className="section-title">
            <span className="ticon">
              <Flame size={22} />
            </span>
            Скидки <em>недели</em>
          </h2>
        </div>
        <div className="countdown-pill" title="В понедельник подборка обновится">
          <Timer size={16} />
          До обновления
          <span className="t">{cd.label}</span>
        </div>
      </div>

      <div className="deals-grid" key={spotlight.game.id}>
        {/* ── SPOTLIGHT ── */}
        <article className="deal-spot deals-fadein">
          <div className="art">
            <ZoomCover
              title={spotlight.game.name}
              cover={spotlight.cover}
              loading="eager"
              onZoom={setZoomed}
            />
          </div>
          <div className="deal-spot-body">
            <span className="discount-badge wide pulse">
              <Sparkles size={15} />
              −{Math.round(spotlight.discount * 100)}% СДЕЛКА НЕДЕЛИ
            </span>
            <h3>{spotlight.game.title}</h3>
            <Platforms platforms={spotlight.game.platforms} className="deal-platforms" />
            <div className="deal-vibe">
              <Sparkles size={14} />
              <DealVibe title={spotlight.game.name} fallback={spotlight.vibe} />
            </div>
            <div className="deal-price-row">
              <span className="price-old">{spotlight.basePrice}</span>
              <span className="price-new">{spotlight.salePrice}</span>
              <span className="price-save">
                Выгода {formatPrice(spotlight.baseValue - spotlight.saleValue)}
              </span>
            </div>
            <div className="btn-row">
              {spotInCart ? (
                <button className="btn btn-primary" onClick={openCart}>
                  <ShoppingCart size={16} />
                  <span>Открыть корзину</span>
                </button>
              ) : (
                <button className="btn btn-primary" onClick={() => toggleDeal(spotlight)}>
                  <Plus size={16} />
                  <span>В корзину</span>
                </button>
              )}
            </div>
          </div>
        </article>

        {/* ── SIDE CARDS ── */}
        <div className="deal-cards">
          {cards.map((deal, i) => (
            <DealCard
              key={deal.game.id}
              deal={deal}
              index={i}
              inCart={cartIds.has(`deal-${deal.game.id}`)}
              onToggle={() => toggleDeal(deal)}
              onOpenCart={openCart}
              onZoom={setZoomed}
            />
          ))}
        </div>
      </div>

      {maxDiscount > 0 && (
        <p style={{ marginTop: 16, fontSize: 12.5, color: "var(--muted)", fontWeight: 600, textAlign: "right" }}>
          * цены со скидкой действуют до конца недели — успейте заказать
        </p>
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
    </section>
  );
}

function DealCard({
  deal,
  index,
  inCart,
  onToggle,
  onOpenCart,
  onZoom,
}: {
  deal: Deal;
  index: number;
  inCart: boolean;
  onToggle: () => void;
  onOpenCart: () => void;
  onZoom: (target: ZoomTarget) => void;
}) {
  return (
    <article
      className={`deal-card deals-fadein-side ${inCart ? "in-cart-row" : ""}`}
      style={{ animationDelay: `${0.05 + index * 0.06}s` }}
      onClick={onToggle}
      title={inCart ? "Убрать из корзины" : "Добавить в корзину"}
    >
      <div className="deal-thumb">
        <span className="discount-badge off">−{Math.round(deal.discount * 100)}%</span>
        <ZoomCover title={deal.game.name} cover={deal.cover} onZoom={onZoom} />
      </div>
      <div className="deal-info">
        <h4>{deal.game.title}</h4>
        <Platforms platforms={deal.game.platforms} />
        <div className="vibe">
          <DealVibe title={deal.game.name} fallback={deal.vibe} />
        </div>
      </div>
      <div className="deal-side">
        <span className="old">{deal.basePrice}</span>
        <span className="new">{deal.salePrice}</span>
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
          <span className="cart-row-btn in-deal" title="Добавить в корзину">
            <Plus size={14} />
          </span>
        )}
      </div>
    </article>
  );
}
