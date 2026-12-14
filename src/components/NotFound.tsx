import { Gamepad2, RotateCcw, Send, Trophy } from "lucide-react";
import { TG_PM } from "../lib/games";

type Target = "games" | "collections" | "subs" | "cards" | "reviews";

interface NotFoundProps {
  onNavigate: (page: Target) => void;
}

/** Адрес, по которому не нашлось страницы: «#/asdf?x=1» → «asdf» */
function badPath() {
  try {
    const hash = window.location.hash.replace(/^#\/?/, "");
    return decodeURI(hash.split("?")[0] || "");
  } catch {
    return "";
  }
}

const MORE: { label: string; page: Target }[] = [
  { label: "Игры Xbox", page: "games" },
  { label: "Подборки", page: "collections" },
  { label: "Подписки", page: "subs" },
  { label: "Карты пополнения", page: "cards" },
];

export default function NotFound({ onNavigate }: NotFoundProps) {
  const path = badPath();

  return (
    <section className="nf">
      <div className="nf-hero">
        <span className="nf-tag">
          <RotateCcw size={12} aria-hidden />
          ошибка 0x80070490 · контент недоступен
        </span>

        <div className="nf-digits" aria-label="Ошибка 404">
          <span aria-hidden>4</span>
          <span className="nf-digit" aria-hidden>
            <Gamepad2 size={64} strokeWidth={2.2} />
          </span>
          <span aria-hidden>4</span>
        </div>

        <h1 className="nf-title">
          Эта страница <em>вышла из игры</em>
        </h1>
        <p className="nf-text">
          Мы проверили каталог, подборки и полку со скидками — страницы там нет.
          Возможно, ссылка устарела или в адресе опечатка.
        </p>

        {path && (
          <p className="nf-path">
            <span>адрес</span>
            <code>/{path}</code>
          </p>
        )}

        <div className="nf-actions">
          <button className="btn btn-primary" onClick={() => onNavigate("games")}>
            <Gamepad2 size={16} />
            В каталог игр
          </button>
          <a className="btn btn-ghost" href={TG_PM} target="_blank" rel="noreferrer">
            <Send size={16} />
            Спросить в Telegram
          </a>
        </div>

        <div className="nf-ach">
          <Trophy size={15} aria-hidden />
          <span>
            <b>Достижение получено</b> 20G · «Туда не ходи, там пусто»
          </span>
        </div>
      </div>

      <div className="nf-more">
        <span className="nf-more-kicker">зато точно есть здесь</span>
        <div className="nf-links">
          {MORE.map((m) => (
            <button key={m.page} onClick={() => onNavigate(m.page)}>
              {m.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
