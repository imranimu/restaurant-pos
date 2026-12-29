"use client";

import { useMemo, useRef, useState } from "react";
import {
  cartCount, cartKey, cartSubtotal, itemUnitPrice, money,
} from "@/lib/cartLogic";
import type { MenuItem } from "@/lib/types";
import DishImage from "./DishImage";
import { useStore } from "./Store";

export default function TableStage({
  onOrderTable, onBrowseMenu, onAddWithOptions,
}: {
  onOrderTable: () => void;
  onBrowseMenu: () => void;
  onAddWithOptions: (item: MenuItem) => void;
}) {
  const { cart, chapters, addLine, showToast } = useStore();
  const [rotation, setRotation] = useState(0);
  const drag = useRef<{ startX: number; startRot: number; lastX: number; lastT: number; velocity: number } | null>(null);
  const raf = useRef<number | null>(null);

  const pairings = useMemo(() => {
    const wanted = ["with-it", "sweet-and-cold"];
    const items = chapters
      .filter((c) => wanted.includes(c.slug))
      .flatMap((c) => c.items || []);
    return items;
  }, [chapters]);

  const count = cartCount(cart);
  const subtotal = cartSubtotal(cart);

  function quickAdd(item: MenuItem) {
    const groups = item.option_groups || [];
    const defaults: number[] = [];
    let needsChoice = false;
    for (const g of groups) {
      if (g.min_select >= 1) {
        const def = g.options.find((o) => o.is_default);
        if (def) defaults.push(def.id);
        else needsChoice = true;
      }
    }
    if (needsChoice) {
      onAddWithOptions(item);
      return;
    }
    const labels = groups.flatMap((g) =>
      g.options
        .filter((o) => defaults.includes(o.id))
        .map((o) => ({ group: g.name, name: o.name, price_delta: Number(o.price_delta) || 0 }))
    );
    addLine({
      key: cartKey("item", item.id, defaults, [], ""),
      kind: "item", menu_item_id: item.id, set_meal_id: null,
      name: item.name, slug: item.slug, image_url: item.image_url,
      unit_price: itemUnitPrice(item, defaults), quantity: 1,
      option_ids: defaults, choice_ids: [], option_labels: labels, note: "",
    });
    showToast(`${item.name} placed on your table`);
  }

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (raf.current) cancelAnimationFrame(raf.current);
    drag.current = {
      startX: e.clientX, startRot: rotation,
      lastX: e.clientX, lastT: performance.now(), velocity: 0,
    };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    const now = performance.now();
    const dx = e.clientX - drag.current.startX;
    drag.current.velocity =
      (e.clientX - drag.current.lastX) / Math.max(1, now - drag.current.lastT);
    drag.current.lastX = e.clientX;
    drag.current.lastT = now;
    setRotation(drag.current.startRot + dx * 0.35);
  }
  function onPointerUp() {
    if (!drag.current) return;
    let velocity = drag.current.velocity * 14; // deg per frame-ish
    drag.current = null;
    const spin = () => {
      if (Math.abs(velocity) < 0.05) return;
      setRotation((r) => r + velocity);
      velocity *= 0.94;
      raf.current = requestAnimationFrame(spin);
    };
    raf.current = requestAnimationFrame(spin);
  }

  const bowls = cart.slice(0, 10);

  return (
    <section className="stage table-stage" aria-label="Set your table">
      <div className="stage-head">
        <h2>Set your table</h2>
        <p>Choose a dish and it gets placed on the thali. Drag to turn the table.</p>
      </div>
      <div className="table-grid">
        <div className="thali-wrap">
          <div
            className="thali"
            role="img"
            aria-label={count ? `Your table with ${count} dishes` : "Your empty table"}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <div className="thali-inner" style={{ transform: `rotate(${rotation}deg)` }}>
              <span className="thali-center" aria-hidden="true">✦</span>
              {bowls.map((line, i) => {
                const angle = (i / Math.max(1, bowls.length)) * Math.PI * 2 - Math.PI / 2;
                const radius = bowls.length === 1 ? 0 : 33;
                const x = 50 + Math.cos(angle) * radius;
                const y = 50 + Math.sin(angle) * radius;
                return (
                  <span
                    key={line.key} className="thali-bowl"
                    style={{ left: `${x}%`, top: `${y}%` }}
                    title={`${line.name} × ${line.quantity}`}
                  >
                    <DishImage slug={line.slug} imageUrl={line.image_url} name={line.name} />
                    {line.quantity > 1 && <em>{line.quantity}</em>}
                  </span>
                );
              })}
              {bowls.length === 0 && (
                <span className="thali-empty">Your table is waiting…</span>
              )}
            </div>
          </div>
          <p className="drag-hint">Drag to turn the table</p>
        </div>

        <div className="pairing-panel">
          <h3>Complete the table</h3>
          <p className="pairing-sub">Salans, raita and sweets that love biryani.</p>
          <ul className="pairing-list">
            {pairings.map((item) => {
              const inOrder = cart
                .filter((l) => l.menu_item_id === item.id)
                .reduce((s, l) => s + l.quantity, 0);
              return (
                <li key={item.id}>
                  <DishImage slug={item.slug} imageUrl={item.image_url} name={item.name} className="pairing-img" />
                  <span className="pairing-info">
                    <strong>{item.name}</strong>
                    <small>{item.description}</small>
                  </span>
                  <span className="pairing-price">{money(item.price)}</span>
                  <button
                    type="button" className="add-btn"
                    onClick={() => quickAdd(item)}
                    aria-label={`Add ${item.name} to table`}
                  >
                    {inOrder > 0 ? `${inOrder} · Add +` : "Add +"}
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="table-total">
            <span>{count} {count === 1 ? "dish" : "dishes"} on the table</span>
            <strong>{money(subtotal)}</strong>
          </div>
          {count > 0 ? (
            <button type="button" className="btn btn-gold btn-block" onClick={onOrderTable}>
              Order this table · {money(subtotal)}
            </button>
          ) : (
            <button type="button" className="btn btn-gold btn-block" onClick={onBrowseMenu}>
              Open the menu book
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
