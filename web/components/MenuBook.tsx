"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { money } from "@/lib/cartLogic";
import type { MenuChapter, MenuItem, Offer, SetMeal } from "@/lib/types";
import DishImage from "./DishImage";
import { useStore } from "./Store";

export interface BookPage {
  key: string;
  title: string;
  description: string | null;
  items: MenuItem[];
  setMeals?: SetMeal[];
  offers?: Offer[];
}

function useIsMobile() {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 820px)");
    const update = () => setMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return mobile;
}

function DishRow({
  item, onAdd,
}: {
  item: MenuItem; onAdd: (item: MenuItem) => void;
}) {
  const { cart } = useStore();
  const inOrder = cart
    .filter((l) => l.menu_item_id === item.id)
    .reduce((s, l) => s + l.quantity, 0);
  return (
    <article className="dish-row">
      <DishImage slug={item.slug} imageUrl={item.image_url} name={item.name} className="dish-photo" />
      <div className="dish-info">
        <h4>
          {item.name}
          {item.is_veg && <span className="tag tag-veg">Veg</span>}
          {item.is_spicy && <span className="tag tag-spicy">Spicy</span>}
        </h4>
        {item.description && <p>{item.description}</p>}
        <div className="dish-meta">
          <strong>{money(item.price)}</strong>
          {inOrder > 0 && <span className="in-order">{inOrder} in your order</span>}
        </div>
      </div>
      <button type="button" className="add-btn" onClick={() => onAdd(item)} aria-label={`Add ${item.name}`}>
        Add +
      </button>
    </article>
  );
}

function SetMealRow({
  meal, onBuild,
}: {
  meal: SetMeal; onBuild: (meal: SetMeal) => void;
}) {
  const { cart } = useStore();
  const inOrder = cart
    .filter((l) => l.set_meal_id === meal.id)
    .reduce((s, l) => s + l.quantity, 0);
  const saving =
    meal.saving != null
      ? Number(meal.saving)
      : meal.compare_at_price != null
        ? Number(meal.compare_at_price) - Number(meal.price)
        : null;
  return (
    <article className="dish-row">
      <DishImage slug="set-meal" imageUrl={meal.image_url} name={meal.name} className="dish-photo" />
      <div className="dish-info">
        <h4>{meal.name}<span className="tag tag-set">Set meal</span></h4>
        {meal.description && <p>{meal.description}</p>}
        <div className="dish-meta">
          <strong>{money(meal.price)}</strong>
          {meal.compare_at_price != null && <s>{money(meal.compare_at_price)}</s>}
          {saving != null && saving > 0 && <span className="saving-badge">Save {money(saving)}</span>}
          {inOrder > 0 && <span className="in-order">{inOrder} in your order</span>}
        </div>
      </div>
      <button type="button" className="add-btn" onClick={() => onBuild(meal)} aria-label={`Build ${meal.name}`}>
        Build +
      </button>
    </article>
  );
}

function PageHalf({
  page, half, onAdd, onBuild,
}: {
  page: BookPage;
  half: "left" | "right" | "all";
  onAdd: (item: MenuItem) => void;
  onBuild: (meal: SetMeal) => void;
}) {
  const items = page.items || [];
  const meals = page.setMeals || [];
  const midItems = Math.ceil(items.length / 2);
  const midMeals = Math.ceil(meals.length / 2);
  const shownItems = half === "all" ? items : half === "left" ? items.slice(0, midItems) : items.slice(midItems);
  const shownMeals = half === "all" ? meals : half === "left" ? meals.slice(0, midMeals) : meals.slice(midMeals);
  const showOffers = half !== "left" && (page.offers?.length || 0) > 0;
  const empty = shownItems.length === 0 && shownMeals.length === 0 && !showOffers;

  return (
    <div className={`book-page book-page-${half}`}>
      {half !== "right" && (
        <div className="book-page-head">
          <h3>{page.title}</h3>
          {page.description && <p>{page.description}</p>}
        </div>
      )}
      <div className="book-dishes">
        {shownItems.map((item) => (
          <DishRow key={item.id} item={item} onAdd={onAdd} />
        ))}
        {shownMeals.map((meal) => (
          <SetMealRow key={meal.id} meal={meal} onBuild={onBuild} />
        ))}
        {showOffers &&
          page.offers!.map((offer) => (
            <article key={offer.id} className="offer-card">
              <h4>{offer.title}</h4>
              {offer.description && <p>{offer.description}</p>}
              <p>
                Use code <strong className="offer-code">{offer.code}</strong>
                {Number(offer.min_order) > 0 && <> on orders over {money(offer.min_order)}</>}
              </p>
            </article>
          ))}
        {empty && (
          <p className="book-empty">
            {half === "right"
              ? "Turn the page for the next chapter."
              : "This chapter is being prepared in the kitchen."}
          </p>
        )}
      </div>
      <span className="book-page-ornament" aria-hidden="true">✦ ✦ ✦</span>
    </div>
  );
}

export default function MenuBook({
  pages, onAdd, onBuild,
}: {
  pages: BookPage[];
  onAdd: (item: MenuItem) => void;
  onBuild: (meal: SetMeal) => void;
}) {
  const [current, setCurrent] = useState(0);
  const [flip, setFlip] = useState<{ from: number; to: number; dir: "next" | "prev" } | null>(null);
  const pending = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMobile = useIsMobile();

  const safeCurrent = Math.min(current, Math.max(0, pages.length - 1));

  function goTo(target: number) {
    if (target === safeCurrent || target < 0 || target >= pages.length) return;
    if (flip) {
      pending.current = target; // queue latest request, never stick
      return;
    }
    const dir = target > safeCurrent ? "next" : "prev";
    setFlip({ from: safeCurrent, to: target, dir });
    timer.current = setTimeout(() => {
      setCurrent(target);
      setFlip(null);
      const queued = pending.current;
      pending.current = null;
      if (queued != null && queued !== target) {
        // start queued flip on next tick
        setTimeout(() => {
          setFlip({ from: target, to: queued, dir: queued > target ? "next" : "prev" });
          timer.current = setTimeout(() => {
            setCurrent(queued);
            setFlip(null);
          }, 680);
        }, 30);
      }
    }, 680);
  }

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const activeIndex = flip ? flip.to : safeCurrent;
  const fromPage = pages[flip ? flip.from : safeCurrent];
  const toPage = pages[flip ? flip.to : safeCurrent];

  const chaptersNav = useMemo(
    () => pages.map((p, i) => ({ ...p, index: i })),
    [pages]
  );

  if (!fromPage) return null;

  return (
    <div className="book-wrap">
      <nav className="chapter-nav" aria-label="Menu chapters">
        {chaptersNav.map((p) => (
          <button
            key={p.key} type="button"
            className={p.index === activeIndex ? "active" : ""}
            aria-current={p.index === activeIndex ? "page" : undefined}
            onClick={() => goTo(p.index)}
          >
            {p.title}
          </button>
        ))}
      </nav>

      <div className="book" aria-live="polite">
        {isMobile ? (
          <div
            key={`${toPage.key}-${flip ? "flipping" : "still"}`}
            className={`book-mobile-page ${flip ? `flip-mobile-${flip.dir}` : ""}`}
          >
            <PageHalf page={toPage} half="all" onAdd={onAdd} onBuild={onBuild} />
          </div>
        ) : (
          <>
            {/* Base spread under the turning leaf */}
            <PageHalf
              page={flip && flip.dir === "prev" ? toPage : fromPage}
              half="left" onAdd={onAdd} onBuild={onBuild}
            />
            <div className="book-spine" aria-hidden="true" />
            <PageHalf
              page={flip && flip.dir === "next" ? toPage : fromPage}
              half="right" onAdd={onAdd} onBuild={onBuild}
            />
            {flip && (
              <div className={`book-leaf leaf-${flip.dir}`} aria-hidden="true">
                <div className="leaf-face leaf-front">
                  <PageHalf
                    page={fromPage}
                    half={flip.dir === "next" ? "right" : "left"}
                    onAdd={onAdd} onBuild={onBuild}
                  />
                </div>
                <div className="leaf-face leaf-back">
                  <PageHalf
                    page={toPage}
                    half={flip.dir === "next" ? "left" : "right"}
                    onAdd={onAdd} onBuild={onBuild}
                  />
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <div className="book-controls">
        <button type="button" onClick={() => goTo(activeIndex - 1)} disabled={activeIndex === 0}>
          ← Previous page
        </button>
        <span>{pages[activeIndex]?.title} · {activeIndex + 1} / {pages.length}</span>
        <button
          type="button" onClick={() => goTo(activeIndex + 1)}
          disabled={activeIndex >= pages.length - 1}
        >
          Next page →
        </button>
      </div>
    </div>
  );
}

export function buildBookPages(
  chapters: MenuChapter[], setMeals: SetMeal[], offers: Offer[]
): BookPage[] {
  const pages: BookPage[] = chapters.map((chapter) => ({
    key: `chapter-${chapter.id}`,
    title: chapter.name,
    description: chapter.description,
    items: chapter.items || [],
    offers: chapter.slug === "offers" ? offers : undefined,
  }));
  if (setMeals.length > 0) {
    pages.push({
      key: "set-meals",
      title: "Set Meals",
      description: "Choose your main, side and sweet — the table, composed.",
      items: [],
      setMeals,
    });
  }
  // Offers chapter with no dishes still shows offer cards; if the API has no
  // offers chapter, append one so active offers are visible in the book.
  if (offers.length > 0 && !chapters.some((c) => c.slug === "offers")) {
    pages.push({
      key: "offers", title: "Offers",
      description: "Current offers from the kitchen.", items: [], offers,
    });
  }
  return pages;
}
