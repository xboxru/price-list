import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { CreditCard, Plus, ShoppingCart } from "lucide-react";
import { formatPrice } from "../lib/games";
import { GIFT_CARDS, type GiftCard } from "../lib/giftCards";
import { REGION_LABELS } from "../lib/subscriptions";
import { fetchCardPrices } from "../lib/adminSheet";

const ease = [0.2, 0.7, 0.2, 1] as const;

// Цены карт из Google Таблицы грузим один раз за сессию
let pricesPromise: Promise<Record<string, number> | null> | null = null;
const loadPrices = () => (pricesPromise ??= fetchCardPrices());

/** Цены из таблицы; ready=false, пока идёт загрузка (старые не показываем, чтобы не мигали) */
function useCardPrices() {
  const [state, setState] = useState<{ ready: boolean; prices: Record<string, number> }>({
    ready: false,
    prices: {},
  });

  useEffect(() => {
    let cancelled = false;
    loadPrices().then((prices) => {
      if (!cancelled) setState({ ready: true, prices: prices ?? {} });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}

function CardTile({
  card,
  index,
  price,
  priceReady,
  inCart,
  onAddToCart,
  onOpenCart,
}: {
  card: GiftCard;
  index: number;
  price: number;
  priceReady: boolean;
  inCart: boolean;
  onAddToCart: () => void;
  onOpenCart: () => void;
}) {
  return (
    <motion.article
      className="gift-card"
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.45, delay: Math.min(index, 8) * 0.05, ease }}
    >
      <div className="gift-face">
        <div className="gift-face-top">
          <span className="gift-face-brand">
            <span className="gift-brand-full">{card.brand}</span>
            <span className="gift-brand-short">PS Store</span>
          </span>
          <span className="gift-face-region">{REGION_LABELS[card.region]}</span>
        </div>
        <div className="gift-face-amount">
          {card.amount.toLocaleString("ru-RU")}
          <span>{card.currency}</span>
        </div>
      </div>

      <p className="gift-desc">{card.description}</p>

      <div className="gift-bottom">
        <div className="gift-price" style={priceReady ? undefined : { opacity: 0.35 }}>
          {priceReady ? formatPrice(price) : "…"}
        </div>
        {inCart ? (
          <button className="btn btn-ps" style={{ width: "100%" }} onClick={onOpenCart}>
            <ShoppingCart size={16} />
            <span style={{ position: "relative", top: "-1px" }}>Открыть корзину</span>
          </button>
        ) : (
          <button className="btn btn-ps" style={{ width: "100%" }} onClick={onAddToCart} disabled={!priceReady}>
            <Plus size={16} />
            <span style={{ position: "relative", top: "-1px" }}>В корзину</span>
          </button>
        )}
      </div>
    </motion.article>
  );
}

export default function GiftCards({
  cartIds,
  addToCart,
  openCart,
}: {
  cartIds: Set<string>;
  addToCart: (id: string, name: string, price: string) => void;
  openCart: () => void;
}) {
  const { ready, prices } = useCardPrices();
  const cards = useMemo(
    () =>
      GIFT_CARDS.map((c) => ({ card: c, price: prices[c.id.toLowerCase()] ?? c.price })).sort(
        (a, b) => a.card.amount - b.card.amount
      ),
    [prices]
  );

  return (
    <section className="subs-section" id="cards">
      <div className="section-head">
        <div>
          <div className="section-kicker">01 · карты пополнения</div>
          <h2 className="section-title">
            <span
              className="ticon"
              style={{ background: "rgba(0,112,209,0.15)", borderColor: "rgba(0,112,209,.3)", color: "#0070d1" }}
            >
              <CreditCard size={22} />
            </span>
            PlayStation Store <em style={{ color: "#0070d1" }}>Турция</em>
          </h2>
        </div>
      </div>

      <div className="gift-grid">
        {cards.map(({ card, price }, i) => (
          <CardTile
            key={card.id}
            card={card}
            index={i}
            price={price}
            priceReady={ready}
            inCart={cartIds.has(card.id)}
            onAddToCart={() =>
              addToCart(
                card.id,
                `Карта пополнения ${card.brand} · ${card.amount.toLocaleString("ru-RU")} ${card.currency} · ${REGION_LABELS[card.region]}`,
                formatPrice(price)
              )
            }
            onOpenCart={openCart}
          />
        ))}
      </div>

      <div className="subs-info-box" style={{ borderColor: "rgba(0,112,209,0.25)" }}>
        <p>
          <strong>PlayStation Store · {REGION_LABELS.tr}:</strong> карта пополняет кошелёк турецкого аккаунта PSN —
          номинал указан в лирах. Код активируется на вашем аккаунте.
        </p>
      </div>
    </section>
  );
}
