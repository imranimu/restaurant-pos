"use client";

import { useMemo, useState } from "react";
import { money } from "@/lib/cartLogic";
import type { MenuItem, SetMeal } from "@/lib/types";
import DishImage from "./DishImage";
import { useStore } from "./Store";

type Filter = "all" | "veg" | "spicy";

export default function QuickList({
  onAdd, onBuild,
}: {
  onAdd: (item: MenuItem) => void;
  onBuild: (meal: SetMeal) => void;
}) {
  const { chapters, setMeals, cart } = useStore();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const items = useMemo(() => {
    const all = chapters.flatMap((c) =>
      (c.items || []).map((item) => ({ item, chapter: c.name }))
    );
    const q = query.trim().toLowerCase();
    return all.filter(({ item }) => {
      if (filter === "veg" && !item.is_veg) return false;
      if (filter === "spicy" && !item.is_spicy) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.description || "").toLowerCase().includes(q)
      );
    });
  }, [chapters, query, filter]);

  const shownMeals = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (filter !== "all") return [];
    return setMeals.filter(
      (m) => !q || m.name.toLowerCase().includes(q) ||
        (m.description || "").toLowerCase().includes(q)
    );
  }, [setMeals, query, filter]);

  return (
    <section className="quick-list" aria-label="Quick list menu">
      <div className="quick-tools">
        <label className="search-box">
          <span aria-hidden="true">⌕</span>
          <input
            value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="Search dishes…" aria-label="Search dishes"
          />
        </label>
        <div className="filter-chips" role="group" aria-label="Filter dishes">
          {(["all", "veg", "spicy"] as Filter[]).map((f) => (
            <button
              key={f} type="button"
              className={filter === f ? "active" : ""}
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
            >
              {f === "all" ? "All" : f === "veg" ? "Veg" : "Spicy"}
            </button>
          ))}
        </div>
      </div>

      {items.length === 0 && shownMeals.length === 0 && (
        <p className="empty-note">No dishes match that search.</p>
      )}

      <ul className="quick-items">
        {shownMeals.map((meal) => {
          const inOrder = cart
            .filter((l) => l.set_meal_id === meal.id)
            .reduce((s, l) => s + l.quantity, 0);
          return (
            <li key={`meal-${meal.id}`}>
              <DishImage slug="set-meal" imageUrl={meal.image_url} name={meal.name} className="quick-img" />
              <span className="quick-info">
                <strong>{meal.name} <span className="tag tag-set">Set meal</span></strong>
                <small>{meal.description}</small>
                {inOrder > 0 && <small className="in-order">{inOrder} in your order</small>}
              </span>
              <span className="quick-price">{money(meal.price)}</span>
              <button type="button" className="add-btn" onClick={() => onBuild(meal)}>
                Build +
              </button>
            </li>
          );
        })}
        {items.map(({ item, chapter }) => {
          const inOrder = cart
            .filter((l) => l.menu_item_id === item.id)
            .reduce((s, l) => s + l.quantity, 0);
          return (
            <li key={item.id}>
              <DishImage slug={item.slug} imageUrl={item.image_url} name={item.name} className="quick-img" />
              <span className="quick-info">
                <strong>
                  {item.name}
                  {item.is_veg && <span className="tag tag-veg">Veg</span>}
                  {item.is_spicy && <span className="tag tag-spicy">Spicy</span>}
                </strong>
                <small>{chapter} · {item.description}</small>
                {inOrder > 0 && <small className="in-order">{inOrder} in your order</small>}
              </span>
              <span className="quick-price">{money(item.price)}</span>
              <button type="button" className="add-btn" onClick={() => onAdd(item)}>
                Add +
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
