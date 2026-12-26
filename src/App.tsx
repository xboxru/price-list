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
import Wanted from "./components/Wanted";
import SalesCarousel from "./components/SalesCarousel";
import Bestsellers from "./components/Bestsellers";
import MostWanted from "./components/MostWanted";
import Marquee from "./components/Marquee";
import Navbar from "./components/Navbar";
import NotFound from "./components/NotFound";
import SiteHeader from "./components/SiteHeader";
import SearchResults from "./components/SearchResults";
import Slider from "./components/Slider";
import Subscriptions from "./components/Subscriptions";
import { ScrollTop, Toast } from "./components/Overlays";
import { useCopyToast } from "./hooks/useCopyToast";
import { Deal, Game, fallbackGames, fetchGames, gameIdFromHash, normalize, parsePrice, resolveDeals } from "./lib/games";
import { fetchAuthorDefs, fetchBestsellers, fetchSales, fetchWanted, getCachedBestsellers, getCachedSales, getCachedWanted } from "./lib/adminSheet";
import { saleIdFromHash, saleLink, type SaleItem } from "./lib/sales";

type PageId = "games" | "subs" | "cards" | "collections" | "reviews" | "sales" | "wanted" | "bestsellers";
const PAGES: PageId[] = ["games", "subs", "cards", "collections", "reviews", "sales", "wanted", "bestsellers"];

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
  // Открыта ссылка на конкретную игру (#/games?game=123) — тогда прайс показывает её, а не общий поиск
  const [sharedGame, setSharedGame] = useState(() => gameIdFromHash() !== null);
  // Фокус в поле поиска после ввода в прайсе (чтобы можно было печатать без клика)
  const [keepSearchFocus, setKeepSearchFocus] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  // Игра в распродаже из ссылки «#/sales?sale=<id>» (клик по ленте на главной)
  const [salesFocus, setSalesFocus] = useState<string | null>(() =>
    pageFromHash() === "sales" ? saleIdFromHash() : null
  );
  const setPage = useCallback((next: PageId) => {
    setPageState(next);
    setNotFound(false);
    setSharedGame(false);
    setSalesFocus(null);
    // Переход в раздел очищает поиск и показывает сам раздел
    setSearchQuery("");
    setKeepSearchFocus(false);
    const hash = next === "games" ? "" : `#/${next}`;
    if (window.location.hash !== hash) {
      window.history.pushState(null, "", hash || window.location.pathname + window.location.search);
    }
  }, []);
  useEffect(() => {
    const onNavigate = () => {
      setPageState(pageFromHash());
      setNotFound(isNotFoundHash());
      setSharedGame(gameIdFromHash() !== null);
      setSalesFocus(pageFromHash() === "sales" ? saleIdFromHash() : null);
      setKeepSearchFocus(false);
    };
    window.addEventListener("popstate", onNavigate);
    window.addEventListener("hashchange", onNavigate);
    return () => {
      window.removeEventListener("popstate", onNavigate);
      window.removeEventListener("hashchange", onNavigate);
    };
  }, []);
  const [cart, setCart] = useState<CartItem[]>([]);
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

  // Распродажа и подборки грузятся сразу при открытии сайта, параллельно с прайсом,
  // чтобы вкладка «Распродажа» и общий поиск открывались без ожидания.
  const [sales, setSales] = useState<SaleItem[] | null>(() => getCachedSales());
  useEffect(() => {
    let cancelled = false;
    fetchSales().then((list) => {
      if (!cancelled) setSales(list ?? []);
    });
    void fetchAuthorDefs();
    return () => {
      cancelled = true;
    };
  }, []);

  const [wanted, setWanted] = useState<SaleItem[] | null>(() => getCachedWanted());
  useEffect(() => {
    let cancelled = false;
    fetchWanted().then((list) => {
      if (!cancelled) setWanted(list ?? []);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const [bestsellers, setBestsellers] = useState<SaleItem[] | null>(() => getCachedBestsellers());
  useEffect(() => {
    let cancelled = false;
    fetchBestsellers().then((list) => {
      if (!cancelled) setBestsellers(list ?? []);
    });
    return () => {
      cancelled = true;
    };
  }, []);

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

  // Ввод в поле поиска на странице (живой поиск): запрос сразу идёт в общие результаты
  const liveSearchChange = useCallback((q: string) => {
    setKeepSearchFocus(true);
    setSearchQuery(q);
  }, []);
  const clearKeepSearchFocus = useCallback(() => setKeepSearchFocus(false), []);

  // Переход в распродажу из ленты на главной; с id — сразу к выбранной игре
  const openSale = useCallback((id?: string) => {
    setPageState("sales");
    setNotFound(false);
    setSharedGame(false);
    setSalesFocus(id ?? null);
    setSearchQuery("");
    setKeepSearchFocus(false);
    const hash = id ? saleLink(id) : "#/sales";
    if (window.location.hash !== hash) window.history.pushState(null, "", hash);
    if (!id) {
      window.setTimeout(
        () => document.getElementById("sales")?.scrollIntoView({ behavior: "smooth", block: "start" }),
        80
      );
    }
  }, []);

  // Переход в раздел «Самые желанные» из блока на главной
  const openWanted = useCallback(() => {
    setPageState("wanted");
    setNotFound(false);
    setSharedGame(false);
    setSearchQuery("");
    setKeepSearchFocus(false);
    const hash = "#/wanted";
    if (window.location.hash !== hash) window.history.pushState(null, "", hash);
    window.setTimeout(
      () => document.getElementById("wanted")?.scrollIntoView({ behavior: "smooth", block: "start" }),
      80
    );
  }, []);

  // Переход в категорию «Бестселлеры» из блока на главной
  const openBestsellers = useCallback(() => {
    setPageState("bestsellers");
    setNotFound(false);
    setSharedGame(false);
    setSalesFocus(null);
    setSearchQuery("");
    setKeepSearchFocus(false);
    const hash = "#/bestsellers";
    if (window.location.hash !== hash) window.history.pushState(null, "", hash);
    window.setTimeout(
      () => document.getElementById("bestsellers")?.scrollIntoView({ behavior: "smooth", block: "start" }),
      80
    );
  }, []);

  const openSearch = useCallback((query: string) => {
    const q = query.trim();
    setKeepSearchFocus(false);
    if (q) setSalesFocus(null);
    // Новый запрос поверх ссылки на игру — убираем ?game= из адреса
    if (q && gameIdFromHash() !== null) {
      setSharedGame(false);
      const hash = page === "games" ? "" : `#/${page}`;
      window.history.replaceState(
        null,
        "",
        hash || window.location.pathname + window.location.search
      );
    }
    setSearchQuery(q);
    if (q) {
      // Общие результаты поиска показываются на любой странице — просто прокручиваем к ним
      window.setTimeout(() => {
        document.getElementById("search-results")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    }
  }, [page]);

  // Активный поиск: запрос есть и это не ссылка на конкретную игру
  const searching = normalize(searchQuery).length > 0 && !sharedGame;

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

          {!notFound && !searching && <Slider games={games} cartIds={cartIds} addToCart={addToCart} openCart={openCart} />}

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

        {searching ? (
          <SearchResults
            games={games}
            deals={deals}
            sales={sales}
            wanted={wanted}
            bestsellers={bestsellers}
            searchQuery={searchQuery}
            cartIds={cartIds}
            addToCart={addToCart}
            removeFromCart={removeFromCart}
            openCart={openCart}
            onSearchQueryChange={liveSearchChange}
            autoFocus={keepSearchFocus}
            onAutoFocusDone={clearKeepSearchFocus}
          />
        ) : notFound ? (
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

            <Bestsellers
              items={bestsellers}
              cartIds={cartIds}
              addToCart={addToCart}
              removeFromCart={removeFromCart}
              openCart={openCart}
              onOpenAll={openBestsellers}
            />

            <SalesCarousel
              items={sales}
              cartIds={cartIds}
              addToCart={addToCart}
              openCart={openCart}
              onOpenSale={openSale}
              onOpenAll={() => openSale()}
            />

            <MostWanted
              items={wanted}
              cartIds={cartIds}
              addToCart={addToCart}
              removeFromCart={removeFromCart}
              openCart={openCart}
              searchQuery={searchQuery}
              onOpenAll={() => openWanted()}
            />

            <Marquee />

            <Catalog games={games} loading={loading} cartIds={cartIds} addToCart={addToCart} removeFromCart={removeFromCart} openCart={openCart} onCopy={copy} searchQuery={searchQuery} onSearchQueryChange={liveSearchChange} />
          </>
        ) : page === "collections" ? (
                      <Collections games={games} cartIds={cartIds} addToCart={addToCart} openCart={openCart} searchQuery={searchQuery} />
        ) : page === "reviews" ? (
          <Reviews />
        ) : page === "sales" ? (
          <Sales items={sales} focusId={salesFocus} cartIds={cartIds} addToCart={addToCart} removeFromCart={removeFromCart} openCart={openCart} searchQuery={searchQuery} />
        ) : page === "wanted" ? (
          <Wanted items={wanted} cartIds={cartIds} addToCart={addToCart} removeFromCart={removeFromCart} openCart={openCart} searchQuery={searchQuery} />
        ) : page === "bestsellers" ? (
          <Wanted variant="bestsellers" items={bestsellers} cartIds={cartIds} addToCart={addToCart} removeFromCart={removeFromCart} openCart={openCart} searchQuery={searchQuery} />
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
