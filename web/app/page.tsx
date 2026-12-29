"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import AuthModal from "@/components/AuthModal";
import CheckoutStage, { type CheckoutResult } from "@/components/CheckoutStage";
import Header from "@/components/Header";
import MenuBook, { buildBookPages } from "@/components/MenuBook";
import PaymentStage from "@/components/PaymentStage";
import QuickList from "@/components/QuickList";
import SealedStage from "@/components/SealedStage";
import { ItemOptionsSheet, SetMealSheet } from "@/components/Sheets";
import { useStore } from "@/components/Store";
import TableStage from "@/components/TableStage";
import { API_BASE, api, firstError } from "@/lib/api";
import { cartCount, cartSubtotal, money } from "@/lib/cartLogic";
import type { CartLine, MenuItem, Order, SetMeal } from "@/lib/types";

type Stage = "menu" | "table" | "checkout" | "payment" | "sealed";

function HomeInner() {
  const store = useStore();
  const {
    loadState, loadError, reload, restaurant, chapters, setMeals, offers,
    cart, clearCart, toast, user,
  } = store;
  const searchParams = useSearchParams();

  const [stage, setStage] = useState<Stage>("menu");
  const [view, setView] = useState<"book" | "list">("book");
  const [sheetItem, setSheetItem] = useState<MenuItem | null>(null);
  const [editingLine, setEditingLine] = useState<CartLine | null>(null);
  const [sheetMeal, setSheetMeal] = useState<SetMeal | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const [payBusy, setPayBusy] = useState(false);
  const [payError, setPayError] = useState("");
  const afterAuth = useRef<(() => void) | null>(null);
  const authCancel = useRef<(() => void) | null>(null);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (searchParams.get("auth") === "login" && !user) setAuthOpen(true);
  }, [searchParams, user]);

  const pages = useMemo(
    () => buildBookPages(chapters, setMeals, offers),
    [chapters, setMeals, offers]
  );
  const allItems = useMemo(
    () => chapters.flatMap((c) => c.items || []),
    [chapters]
  );

  function go(next: Stage) {
    setStage(next);
    mainRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function requireAuth(after: () => void, onCancel?: () => void) {
    if (user) { after(); return; }
    afterAuth.current = after;
    authCancel.current = onCancel || null;
    setAuthOpen(true);
  }

  function handlePlaced({ order, paymentMethod }: CheckoutResult) {
    setPlacedOrder(order);
    clearCart();
    if (paymentMethod === "card") {
      setPayError("");
      go("payment");
    } else {
      go("sealed");
    }
  }

  async function handlePay(brand: string, last4: string) {
    if (!placedOrder) return;
    setPayBusy(true);
    setPayError("");
    try {
      const paid = await api.payDemo(placedOrder.id, brand, last4);
      setPlacedOrder(paid);
      go("sealed");
    } catch (err) {
      setPayError(firstError(err));
    } finally {
      setPayBusy(false);
    }
  }

  function editLine(line: CartLine) {
    const item = allItems.find((i) => i.id === line.menu_item_id);
    if (item) {
      setEditingLine(line);
      setSheetItem(item);
    }
  }

  const count = cartCount(cart);
  const subtotal = cartSubtotal(cart);
  const isOpen = restaurant?.settings?.is_open !== false;

  return (
    <>
      <Header onOrderClick={() => go(count > 0 ? "checkout" : "menu")} />
      <main ref={mainRef} className="page-main">
        {loadState === "loading" && (
          <div className="empty-state" role="status">
            <span className="empty-icon loading-flame" aria-hidden="true">✦</span>
            <h2>Opening the menu book…</h2>
            <p>Fetching today&apos;s chapters from the kitchen.</p>
          </div>
        )}

        {loadState === "offline" && (
          <div className="empty-state offline-state" role="alert">
            <span className="empty-icon" aria-hidden="true">🍽</span>
            <h2>The kitchen is not answering</h2>
            <p>
              We could not reach the restaurant server, so the menu cannot be
              shown. Nothing here is faked — please start the backend and try again.
            </p>
            <code>
              cd backend &amp;&amp; php artisan serve
              {"\n"}API expected at {API_BASE}
            </code>
            {loadError && <p className="offline-error">{loadError}</p>}
            <button type="button" className="btn btn-gold" onClick={reload}>
              Try again
            </button>
          </div>
        )}

        {loadState === "ready" && (
          <>
            <section className="hero">
              <p className="hero-kicker">
                {restaurant?.address}
                {restaurant?.postcode ? `, ${restaurant.postcode}` : ""}
                {restaurant?.phone ? ` · ${restaurant.phone}` : ""}
              </p>
              <h1>{restaurant?.name}</h1>
              <p className="hero-tagline">
                {restaurant?.description ||
                  "The menu, as it should be — a book placed in your hands."}
              </p>
              <p className={`open-badge ${isOpen ? "open" : "closed"}`}>
                {isOpen ? "● Open now — the coals are lit" : "● Currently closed"}
              </p>
            </section>

            <nav className="stage-nav" aria-label="Order stages">
              <button type="button" className={stage === "menu" ? "active" : ""}
                onClick={() => go("menu")}>Menu Book</button>
              <button type="button" className={stage === "table" ? "active" : ""}
                onClick={() => go("table")}>Your Table</button>
              <button type="button" className={stage === "checkout" ? "active" : ""}
                onClick={() => go("checkout")}>
                Your Order{count > 0 ? ` (${count})` : ""}
              </button>
              {(stage === "payment" || stage === "sealed") && (
                <span className="stage-nav-current">
                  {stage === "payment" ? "Payment" : "Sealed"}
                </span>
              )}
            </nav>

            {stage === "menu" && (
              <section className="stage menu-stage" aria-label="Menu">
                <div className="view-toggle" role="group" aria-label="Menu view">
                  <button type="button" className={view === "book" ? "active" : ""}
                    aria-pressed={view === "book"} onClick={() => setView("book")}>
                    📖 Menu book
                  </button>
                  <button type="button" className={view === "list" ? "active" : ""}
                    aria-pressed={view === "list"} onClick={() => setView("list")}>
                    ☰ Quick list
                  </button>
                </div>
                {view === "book" ? (
                  <MenuBook
                    pages={pages}
                    onAdd={(item) => { setEditingLine(null); setSheetItem(item); }}
                    onBuild={setSheetMeal}
                  />
                ) : (
                  <QuickList
                    onAdd={(item) => { setEditingLine(null); setSheetItem(item); }}
                    onBuild={setSheetMeal}
                  />
                )}
                {count > 0 && (
                  <div className="menu-cta">
                    <button type="button" className="btn btn-outline" onClick={() => go("table")}>
                      Set your table
                    </button>
                    <button type="button" className="btn btn-gold" onClick={() => go("checkout")}>
                      Review order · {money(subtotal)}
                    </button>
                  </div>
                )}
              </section>
            )}

            {stage === "table" && (
              <TableStage
                onOrderTable={() => go("checkout")}
                onBrowseMenu={() => go("menu")}
                onAddWithOptions={(item) => { setEditingLine(null); setSheetItem(item); }}
              />
            )}

            {stage === "checkout" && (
              <CheckoutStage
                onPlaced={handlePlaced}
                onBrowseMenu={() => go("menu")}
                onEditLine={editLine}
                requireAuth={requireAuth}
              />
            )}

            {stage === "payment" && placedOrder && (
              <PaymentStage
                order={placedOrder}
                onPay={handlePay}
                onBack={() => go("sealed")}
                busy={payBusy}
                error={payError}
              />
            )}

            {stage === "sealed" && placedOrder && (
              <SealedStage
                order={placedOrder}
                onNewOrder={() => { setPlacedOrder(null); go("menu"); }}
              />
            )}
          </>
        )}
      </main>

      <footer className="site-footer">
        <p>
          {restaurant?.name || "Shahi Handi"} · {restaurant?.tagline || "Biryani & Caterer"}
          {restaurant?.phone ? ` · ${restaurant.phone}` : ""}
        </p>
        <p className="footer-note">
          Prices in GBP (£). Card payment is a demo in this phase — only the card
          brand and last 4 digits are ever recorded.
        </p>
      </footer>

      {count > 0 && stage !== "checkout" && stage !== "payment" && stage !== "sealed" && (
        <button type="button" className="tray-bar" onClick={() => go("checkout")}>
          <span>🧺 {count} {count === 1 ? "dish" : "dishes"}</span>
          <strong>{money(subtotal)} · Review order</strong>
        </button>
      )}

      {sheetItem && (
        <ItemOptionsSheet
          item={sheetItem}
          editing={editingLine}
          onClose={() => { setSheetItem(null); setEditingLine(null); }}
        />
      )}
      {sheetMeal && (
        <SetMealSheet meal={sheetMeal} onClose={() => setSheetMeal(null)} />
      )}
      {authOpen && (
        <AuthModal
          onClose={() => { setAuthOpen(false); afterAuth.current = null; authCancel.current?.(); authCancel.current = null; }}
          onSuccess={() => {
            const after = afterAuth.current;
            afterAuth.current = null;
            authCancel.current = null;
            if (after) setTimeout(after, 50);
          }}
        />
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="empty-state"><h2>Opening the menu book…</h2></div>}>
      <HomeInner />
    </Suspense>
  );
}
