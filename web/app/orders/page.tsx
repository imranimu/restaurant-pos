"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import AuthModal from "@/components/AuthModal";
import Header from "@/components/Header";
import { useStore } from "@/components/Store";
import { api, firstError } from "@/lib/api";
import { money } from "@/lib/cartLogic";
import type { Order } from "@/lib/types";
import { STATUS_LABEL } from "@/lib/status";

export default function OrdersPage() {
  const { user, authReady, toast } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [authOpen, setAuthOpen] = useState(false);

  const load = useCallback(async () => {
    setState("loading");
    try {
      const res = await api.myOrders();
      setOrders(res.data || []);
      setState("ready");
    } catch (err) {
      setError(firstError(err));
      setState("error");
    }
  }, []);

  useEffect(() => {
    if (authReady && user) load();
  }, [authReady, user, load]);

  return (
    <>
      <Header />
      <main className="page-main">
        <section className="stage" aria-label="My orders">
          <div className="stage-head">
            <h2>My orders</h2>
            <p>Every sealed box, remembered.</p>
          </div>

          {authReady && !user && (
            <div className="empty-state">
              <span className="empty-icon" aria-hidden="true">🧾</span>
              <h3>Sign in to see your orders</h3>
              <p>Your order history lives with your account.</p>
              <button type="button" className="btn btn-gold" onClick={() => setAuthOpen(true)}>
                Sign in
              </button>
            </div>
          )}

          {user && state === "loading" && (
            <div className="empty-state" role="status"><h3>Fetching your orders…</h3></div>
          )}
          {user && state === "error" && (
            <div className="empty-state" role="alert">
              <h3>Could not load orders</h3>
              <p>{error}</p>
              <button type="button" className="btn btn-gold" onClick={load}>Try again</button>
            </div>
          )}
          {user && state === "ready" && orders.length === 0 && (
            <div className="empty-state">
              <span className="empty-icon" aria-hidden="true">🍽</span>
              <h3>No orders yet</h3>
              <p>The menu book is waiting for its first chapter with you.</p>
              <Link href="/" className="btn btn-gold">Open the menu book</Link>
            </div>
          )}
          {user && state === "ready" && orders.length > 0 && (
            <>
              <div className="orders-toolbar">
                <span>{orders.length} {orders.length === 1 ? "order" : "orders"}</span>
                <button type="button" className="btn btn-outline" onClick={load}>
                  ↻ Refresh
                </button>
              </div>
              <ul className="orders-list">
                {orders.map((order) => (
                  <li key={order.id}>
                    <Link href={`/orders/${order.id}`} className="order-card">
                      <span className="order-card-main">
                        <strong>{order.order_number}</strong>
                        <small>
                          {new Date(order.placed_at || order.created_at).toLocaleString("en-GB", {
                            day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
                          })}
                          {" · "}{order.type === "delivery" ? "Delivery" : "Pickup"}
                          {" · "}{(order.items || []).reduce((s, i) => s + i.quantity, 0)} items
                        </small>
                        <small className="order-card-items">
                          {(order.items || []).map((i) => i.name_snapshot).join(", ")}
                        </small>
                      </span>
                      <span className="order-card-side">
                        <strong>{money(order.total)}</strong>
                        <span className={`status-chip status-${order.status}`}>
                          {STATUS_LABEL[order.status] || order.status}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </main>
      {authOpen && <AuthModal onClose={() => setAuthOpen(false)} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
