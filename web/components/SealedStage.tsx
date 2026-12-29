"use client";

import Link from "next/link";
import { money } from "@/lib/cartLogic";
import type { Order } from "@/lib/types";
import { useStore } from "./Store";

const STATUS_LABEL: Record<string, string> = {
  new: "Received by the kitchen",
  accepted: "Accepted",
  preparing: "Preparing",
  sealed: "Sealed",
  on_its_way: "On its way",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export default function SealedStage({
  order, onNewOrder,
}: {
  order: Order; onNewOrder: () => void;
}) {
  const { restaurant } = useStore();
  const payment = order.payments?.[order.payments.length - 1];
  const stamp =
    order.status === "delivered" ? "Delivered"
    : order.type === "pickup" ? "Sealed for pickup"
    : "On its way";

  return (
    <section className="stage sealed-stage" aria-label="Order confirmed">
      <div className="sealed-grid">
        <div className="receipt sealed-receipt">
          <h3>Sealed.</h3>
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
            Order <strong>{order.order_number}</strong> ·{" "}
            {STATUS_LABEL[order.status] || order.status}
          </p>
          <p className="sealed-meta">
            {order.payment_status === "paid" && payment
              ? `Paid by ${payment.brand || "card"} •••• ${payment.last4 || ""}`
              : order.payment_method === "cash"
                ? `Cash ${order.type === "delivery" ? "on delivery" : "on pickup"} — please keep ${money(order.total)} ready.`
                : "Payment pending."}
          </p>
          <span className="stamp" aria-hidden="true">{stamp}</span>
          <div className="sealed-actions">
            <button type="button" className="btn btn-gold" onClick={onNewOrder}>
              Start a new order
            </button>
            <Link href={`/orders/${order.id}`} className="btn btn-outline">
              Track this order
            </Link>
          </div>
        </div>

        <div className="sealed-box" aria-hidden="true">
          <div className="sealed-box-inner">
            <span className="sealed-flame">✦</span>
            <strong>{restaurant?.name || "Shahi Handi"}</strong>
            <small>{restaurant?.tagline || "Biryani & Caterer"}</small>
            <span className="sealed-ribbon" />
            <span className="wax-seal">✦</span>
          </div>
        </div>
      </div>
    </section>
  );
}
