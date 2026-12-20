import { AnimatePresence, motion } from "framer-motion";
import { BadgeCheck, ChevronDown, Copy, HelpCircle, ShoppingCart } from "lucide-react";
import { useState } from "react";
import { FAQ } from "../lib/faq";

const STEPS = [
  {
    icon: ShoppingCart,
    title: "Выберите игру",
    text: "Нажмите на игру в каталоге — игра добавится в корзину",
  },
  {
    icon: Copy,
    title: "Оформите заказ",
    text: "Нажмите скопировать список, заказать и свяжитесь с нами удобным способом",
  },
  {
    icon: BadgeCheck,
    title: "Получите игру",
    text: "Оплатите и получите игру на свой аккаунт",
  },
];

const ease = [0.2, 0.7, 0.2, 1] as const;

export default function HowToOrder() {
  /* открыт может быть только один вопрос: при открытии следующего
     предыдущий закрывается */
  const [openFaq, setOpenFaq] = useState<string | null>(null);

  return (
    <section className="howto" id="howto">
      <div className="section-head">
        <div>
          <div className="section-kicker">как заказать</div>
          <h2 className="section-title">
            <span
              className="ticon"
              style={{
                background: "var(--accent-soft)",
                borderColor: "rgba(0,255,157,.3)",
                color: "var(--accent)",
              }}
            >
              <HelpCircle size={22} />
            </span>
            Заказ за <em>3 шага</em>
          </h2>
        </div>
      </div>

      <div className="howto-steps">
        {STEPS.map((step, i) => (
          <motion.article
            key={step.title}
            className="howto-step"
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.45, delay: i * 0.08, ease }}
          >
            <span className="howto-num">{String(i + 1).padStart(2, "0")}</span>
            <span className="howto-icon">
              <step.icon size={20} />
            </span>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
          </motion.article>
        ))}
      </div>

      <div className="faq" id="faq">
        <h3 className="faq-title">Частые вопросы</h3>
        {FAQ.map((item) => {
          const isOpen = openFaq === item.question;
          return (
            <div className={`faq-item ${isOpen ? "open" : ""}`} key={item.question}>
              <button
                type="button"
                className="faq-q"
                onClick={() => setOpenFaq(isOpen ? null : item.question)}
                aria-expanded={isOpen}
              >
                <span>{item.question}</span>
                <ChevronDown size={18} />
              </button>
              {/* высота анимируется, чтобы блок ниже не прыгал при переключении */}
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    className="faq-a"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.24, ease }}
                  >
                    {item.answer && <p>{item.answer}</p>}
                    {item.points && (
                      <ul className="faq-list">
                        {item.points.map((pt) => (
                          <li key={pt}>{pt}</li>
                        ))}
                      </ul>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}
