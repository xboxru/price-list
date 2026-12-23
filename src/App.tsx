import { MotionConfig } from "framer-motion";
import { RefreshCw, Unplug } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import Background from "./components/Background";
import Cart, { CartItem } from "./components/Cart";
import Catalog from "./components/Catalog";
import Collections from "./components/Collections";
import Deals from "./components/Deals";
import GiftCards from "./components/GiftCards";
import Footer from "./components/Footer";
import Header from "./components/Header";
import HowToOrder from "./components/HowToOrder";
import Reviews from "./components/Reviews";
import Sales from "./components/Sales";
import Marquee from "./components/Marquee";
import Navbar from "./components/Navbar";
import NotFound from "./components/NotFound";
import SiteHeader from "./components/SiteHeader";
import Slider from "./components/Slider";
import Subscriptions from "./components/Subscriptions";
import { ScrollTop, Toast } from "./components/Overlays";
import { useCopyToast } from "./hooks/useCopyToast";
import { Deal, Game, fallbackGames, fetchGames, parsePrice, resolveDeals } from "./lib/games";

type PageId = "games" | "subs" | "cards" | "collections" | "reviews" | "sales";
const PAGES: PageId[] = ["games", "subs", "cards", "collections", "reviews", "sales"];

/**
 * Путь из адреса: «#/collections» → collections, «#/games?game=123» → games.
 * Слэш внутри пути («#/games/foo») даёт «games/foo» — такого раздела нет.
 */
function routeFromHash(): string | null {
  const route = window.location.hash
    .replace(/^#\/?/, "")
    .split("?")[0]
    .replace(/\/+$/, "");
  return route || null;
}

/** Вкладка из адреса: «#/collections» → collections; без хэша — главная («Игры Xbox») */
function pageFromHash(): PageId {
  const route = routeFromHash() as PageId | null;
  return route && PAGES.includes(route) ? route : "games";
}

/** Неизвестный адрес («#/asdf», «#/games/foo») → страница 404 */
function isNotFoundHash(): boolean {
  const route = routeFromHash();
  return !!route && !PAGES.includes(route as PageId);
}

/**
 * Вид шапки:
 *  "two-tier" — двухъярусная: справочная строка, поиск/корзина/связь, меню разделов
 *  "classic"  — прежняя: верхняя панель, большой блок с заголовком и вкладки под слайдером
 */
const HEADER_STYLE: "two-tier" | "classic" = "two-tier";

export default function App() {
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  // Текущая вкладка хранится в адресе (#/collections, #/subs, #/reviews), поэтому
  // после перезагрузки страницы остаёмся на ней, а кнопка «Назад» возвращает на прошлую вкладку
  const [page, setPageState] = useState<PageId>(pageFromHash);
  const [notFound, setNotFound] = useState(isNotFoundHash);
  const setPage = useCallback((next: PageId) => {
    setPageState(next);
    setNotFound(false);
    const hash = next === "games" ? "" : `#/${next}`;
    if (window.location.hash !== hash) {
      window.history.pushState(null, "", hash || window.location.pathname + window.location.search);
    }
  }, []);
  useEffect(() => {
    const onNavigate = () => {
      setPageState(pageFromHash());
      setNotFound(isNotFoundHash());
    };
    window.addEventListener("popstate", onNavigate);
    window.addEventListener("hashchange", onNavigate);
    return () => {
      window.removeEventListener("popstate", onNavigate);
      window.removeEventListener("hashchange", onNavigate);
    };
  }, []);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [cartOpenSignal, setCartOpenSignal] = useState(0);
  // Вид прайса: «grid» — плитка (по умолчанию на телефоне и десктопе),
  // «list» — один в ряд. Выбор запоминается, чтобы не переключать при каждом входе.
  const [view, setView] = useState<"list" | "grid">(() => {
    try {
      return localStorage.getItem("xpbox:view:v2") === "list" ? "list" : "grid";
    } catch {
      return "grid";
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("xpbox:view:v2", view);
    } catch {
      /* приватный режим: просто не запоминаем */
    }
  }, [view]);

  const toggleView = useCallback(() => setView((v) => (v === "grid" ? "list" : "grid")), []);
  const { toast, copy: rawCopy } = useCopyToast();

  const copy = useCallback(
    (text: string, message?: string) => {
      rawCopy(text, message);
    },
    [rawCopy]
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchGames();
      setGames(data);
      setOffline(false);
    } catch {
      setGames((prev) => (prev.length ? prev : fallbackGames()));
      setOffline(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const deals: Deal[] = useMemo(() => resolveDeals(games), [games]);

  // ── Корзина ──
  const cartIds = useMemo(() => new Set(cart.map((i) => i.id)), [cart]);

  const addToCart = useCallback((id: string, name: string, price: string) => {
    setCart((prev) => {
      if (prev.some((i) => i.id === id)) return prev;
      return [...prev, { id, name, price }];
    });
  }, []);

  const removeFromCart = useCallback((id: string) => {
    setCart((prev) => {
      const next = prev.filter((i) => i.id !== id);
      if (next.length === 0) setCartOpenSignal(0); // сброс сигнала как при очистке
      return next;
    });
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setCartOpenSignal(0);
  }, []);

  const cartTotal = useMemo(() => cart.reduce((sum, i) => sum + parsePrice(i.price), 0), [cart]);

  const openCart = useCallback(() => {
    setCartOpenSignal((n) => n + 1);
  }, []);

  const openSearch = useCallback((query: string) => {
    const q = query.trim();
    setSearchQuery(q);
    if (q) {
      // Поиск работает на всех страницах со списками игр; вне них открываем главный прайс
      if (page !== "games" && page !== "sales" && page !== "collections") {
        setPage("games");
      }
      window.setTimeout(() => {
        window.dispatchEvent(new CustomEvent("catalog-search", { detail: q }));
        const input = document.getElementById("catalogSearch") as HTMLInputElement | null;
        if (input) {
          input.scrollIntoView({ behavior: "smooth", block: "center" });
          window.setTimeout(() => input.focus(), 250);
        }
      }, 80);
    } else {
      window.dispatchEvent(new CustomEvent("catalog-search", { detail: "" }));
    }
  }, [page]);

  return (
    <MotionConfig reducedMotion="user">
      <div className={`app-wrapper ${view === "grid" ? "view-grid" : ""}`}>
        <Background />
        {HEADER_STYLE === "classic" && <Navbar currentPage={page} setPage={setPage} onSearch={openSearch} />}

        <div className="shell" style={{ paddingTop: HEADER_STYLE === "classic" ? "60px" : "0" }}>
          {HEADER_STYLE === "two-tier" ? (
            <SiteHeader
              page={page}
              setPage={setPage}
              onSearch={openSearch}
              searchQuery={searchQuery}
              total={games.length}
              cartCount={cart.length}
              cartTotal={cartTotal}
              openCart={openCart}
              view={view}
              onToggleView={toggleView}
            />
          ) : (
            <Header total={games.length} />
          )}

          {!notFound && <Slider games={games} cartIds={cartIds} addToCart={addToCart} openCart={openCart} />}

        {HEADER_STYLE === "classic" && (
        <div className="nav-tabs">
          <button
            className={`nav-tab ${page === "games" ? "active" : ""}`}
            onClick={() => setPage("games")}
          >
            Игры Xbox
          </button>
          <button
            className={`nav-tab ${page === "collections" ? "active" : ""}`}
            onClick={() => setPage("collections")}
          >
            Подборки
          </button>
          <button
            className={`nav-tab ${page === "subs" ? "active" : ""}`}
            onClick={() => setPage("subs")}
          >
            Подписки
          </button>
          <button
            className={`nav-tab ${page === "cards" ? "active" : ""}`}
            onClick={() => setPage("cards")}
          >
            Карты пополнения
          </button>
          <button
            className={`nav-tab ${page === "reviews" ? "active" : ""}`}
            onClick={() => setPage("reviews")}
          >
            Отзывы
          </button>
        </div>
        )}

        {notFound ? (
          <NotFound onNavigate={setPage} />
        ) : page === "games" ? (
          <>
            {offline && (
              <div className="net-error" role="alert">
                <Unplug size={18} />
                <span>Не удалось обновить прайс — показана сохранённая копия цен.</span>
                <button onClick={load}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <RefreshCw size={13} /> Повторить
                  </span>
                </button>
              </div>
            )}

            {!loading && deals.length > 0 && (
              <Deals deals={deals} cartIds={cartIds} addToCart={addToCart} removeFromCart={removeFromCart} openCart={openCart} searchQuery={searchQuery} />
            )}

            <Marquee />

            <Catalog games={games} loading={loading} cartIds={cartIds} addToCart={addToCart} removeFromCart={removeFromCart} openCart={openCart} onCopy={copy} searchQuery={searchQuery} onSearchQueryChange={setSearchQuery} />
          </>
        ) : page === "collections" ? (
                      <Collections games={games} cartIds={cartIds} addToCart={addToCart} openCart={openCart} searchQuery={searchQuery} />
        ) : page === "reviews" ? (
          <Reviews />
        ) : page === "sales" ? (
          <Sales cartIds={cartIds} addToCart={addToCart} removeFromCart={removeFromCart} openCart={openCart} searchQuery={searchQuery} />
        ) : page === "cards" ? (
          <GiftCards cartIds={cartIds} addToCart={addToCart} openCart={openCart} />
        ) : (
          <Subscriptions cartIds={cartIds} addToCart={addToCart} openCart={openCart} />
        )}

                {!notFound && <HowToOrder />}
      </div>

      <div className="shell">
        <Footer />
      </div>

      <Toast toast={toast} />
      <Cart items={cart} onRemove={removeFromCart} onClear={clearCart} onCopy={copy} openSignal={cartOpenSignal} />
      <ScrollTop />
      </div>
    </MotionConfig>
  );
}
