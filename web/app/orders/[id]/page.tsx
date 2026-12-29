"use client";

import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import Header from "@/components/Header";
import { useStore } from "@/components/Store";
import { api, firstError } from "@/lib/api";
import { money } from "@/lib/cartLogic";
import type { Order } from "@/lib/types";
import { STATUS_LABEL } from "@/lib/status";

const FLOW = ["new", "accepted", "preparing", "sealed", "on_its_way", "delivered"];

export default function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { user, authReady, toast } = useStore();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await api.order(Number(id));
      setOrder(res);
      setError("");
    } catch (err) {
      setError(firstError(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (authReady && user) load();
    if (authReady && !user) setLoading(false);
  }, [authReady, user, load]);

  // Live-ish status: poll while the order is still moving.
  useEffect(() => {
    if (!order || ["delivered", "cancelled"].includes(order.status)) return;
    const timer = setInterval(load, 20000);
    return () => clearInterval(timer);
  }, [order, load]);

  const flowIndex = order ? FLOW.indexOf(order.status) : -1;
  const payment = order?.payments?.[order.payments.length - 1];

  return (
    <>
      <Header />
      <main className="page-main">
        <section className="stage" aria-label="Order detail">
          <div className="stage-head">
            <Link href="/orders" className="back-link">← My orders</Link>
            <h2>{order ? `Order ${order.order_number}` : "Order"}</h2>
          </div>

          {loading && <div className="empty-state" role="status"><h3>Fetching your order…</h3></div>}
          {!loading && !user && (
            <div className="empty-state">
              <h3>Sign in to view this order</h3>
              <Link href="/?auth=login" className="btn btn-gold">Sign in</Link>
            </div>
          )}
          {!loading && user && error && (
            <div className="empty-state" role="alert">
              <h3>Could not load this order</h3>
              <p>{error}</p>
              <button type="button" className="btn btn-gold" onClick={load}>Try again</button>
            </div>
          )}

          {order && (
            <div className="order-detail-grid">
              <div className="receipt">
                <h3>{order.restaurant?.name || "Shahi Handi"}</h3>
                <p className="receipt-sub">
                  {new Date(order.placed_at || order.created_at).toLocaleString("en-GB")}
                  {" · "}{order.type === "delivery" ? "Delivery" : "Pickup"}
                </p>
                <ul className="receipt-lines">
                  {(order.items || []).map((item) => (
                    <li key={item.id}>
                      <div className="receipt-line-main">
                        <span className="receipt-line-name">
                          {item.name_snapshot} <small>× {item.quantity}</small>
                        </span>
                        <span className="receipt-line-total">{money(item.line_total)}</span>
                      </div>
                      {item.options_snapshot && item.options_snapshot.length > 0 && (
                        <p className="receipt-options">
                          {item.options_snapshot.map((o) => o.name).join(" · ")}
                        </p>
                      )}
                      {item.note && <p className="receipt-options">“{item.note}”</p>}
                    </li>
                  ))}
                </ul>
                <dl className="receipt-totals">
                  <div><dt>Subtotal</dt><dd>{money(order.subtotal)}</dd></div>
                  {Number(order.discount) > 0 && (
                    <div><dt>Discount</dt><dd>−{money(order.discount)}</dd></div>
                  )}
                  <div>
                    <dt>{order.type === "delivery" ? "Delivery" : "Pickup"}</dt>
                    <dd>{Number(order.delivery_fee) > 0 ? money(order.delivery_fee) : "Free"}</dd>
                  </div>
                  <div className="receipt-grand"><dt>Total</dt><dd>{money(order.total)}</dd></div>
                </dl>
                <p className="sealed-meta">
                  {order.payment_status === "paid" && payment
                    ? `Paid by ${payment.brand || "card"} •••• ${payment.last4 || ""}`
                    : order.payment_method === "cash"
                      ? "Cash on delivery/pickup"
                      : "Payment pending"}
                </p>
                {order.address && (
                  <p className="sealed-meta">
                    Deliver to {order.address}
                    {order.postcode ? `, ${order.postcode}` : ""}
                  </p>
                )}
              </div>

              <div className="tracking-panel">
                <div className="orders-toolbar">
                  <h3>Status</h3>
                  <button type="button" className="btn btn-outline" onClick={load}>
                    ↻ Refresh
                  </button>
                </div>
                {order.status === "cancelled" ? (
                  <p className="status-chip status-cancelled">Cancelled</p>
                ) : (
                  <ol className="status-flow">
                    {FLOW.map((step, i) => (
                      <li key={step} className={i <= flowIndex ? "done" : ""}>
                        <span className="status-dot" aria-hidden="true" />
                        {STATUS_LABEL[step]}
                      </li>
                    ))}
                  </ol>
                )}
                {(order.status_history || []).length > 0 && (
                  <>
                    <h4>History</h4>
                    <ul className="status-history">
                      {order.status_history!.map((h) => (
                        <li key={h.id}>
                          <strong>{STATUS_LABEL[h.to_status] || h.to_status}</strong>
                          <small>
                            {new Date(h.created_at).toLocaleString("en-GB", {
                              day: "numeric", month: "short",
                              hour: "2-digit", minute: "2-digit",
                            })}
                            {h.note ? ` · ${h.note}` : ""}
                          </small>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                <p className="secure-note">
                  Status refreshes automatically every 20 seconds while your
                  order is on its way.
                </p>
              </div>
            </div>
          )}
        </section>
      </main>
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
