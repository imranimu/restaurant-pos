"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { cardBrand, luhnValid, money } from "@/lib/cartLogic";
import type { Order } from "@/lib/types";

function groupNumber(digits: string, brand: string | null): string {
  if (brand === "Amex") {
    return [digits.slice(0, 4), digits.slice(4, 10), digits.slice(10, 15)]
      .filter(Boolean).join(" ");
  }
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

function maskedNumber(digits: string, brand: string | null): string {
  const last4 = digits.slice(-4).padStart(4, "•");
  if (brand === "Amex") return `•••• •••••• •${last4.slice(-3)}`;
  return `•••• •••• •••• ${last4}`;
}

export default function PaymentStage({
  order, onPay, onBack, busy, error,
}: {
  order: Order;
  onPay: (brand: string, last4: string) => void;
  onBack: () => void;
  busy: boolean;
  error: string;
}) {
  const [number, setNumber] = useState("");
  const [holder, setHolder] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [cvcVisible, setCvcVisible] = useState(false);
  const [numberFocused, setNumberFocused] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [touched, setTouched] = useState(false);
  const revealTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const digits = number.replace(/\D/g, "");
  const brand = cardBrand(digits);
  const last4 = digits.slice(-4);

  const expiryValid = useMemo(() => {
    const m = expiry.match(/^(\d{2})\/(\d{2})$/);
    if (!m) return false;
    const month = Number(m[1]);
    const year = 2000 + Number(m[2]);
    if (month < 1 || month > 12) return false;
    const now = new Date();
    return year > now.getFullYear() ||
      (year === now.getFullYear() && month >= now.getMonth() + 1);
  }, [expiry]);

  const numberValid = luhnValid(digits);
  const holderValid = holder.trim().length >= 2;
  const cvcValid = /^\d{3,4}$/.test(cvc);
  const allValid = numberValid && holderValid && expiryValid && cvcValid;

  function reveal() {
    setRevealed(true);
    if (revealTimer.current) clearTimeout(revealTimer.current);
    revealTimer.current = setTimeout(() => setRevealed(false), 5000);
  }
  function hide() {
    setRevealed(false);
    if (revealTimer.current) clearTimeout(revealTimer.current);
  }
  useEffect(() => () => {
    if (revealTimer.current) clearTimeout(revealTimer.current);
  }, []);

  function handleNumber(value: string) {
    const d = value.replace(/\D/g, "").slice(0, 19);
    setNumber(groupNumber(d, cardBrand(d)));
  }
  function handleExpiry(value: string) {
    const d = value.replace(/\D/g, "").slice(0, 4);
    setExpiry(d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d);
  }

  const printedNumber = digits
    ? revealed
      ? groupNumber(digits.padEnd(brand === "Amex" ? 15 : 16, "•"), brand)
      : maskedNumber(digits, brand)
    : brand === "Amex"
      ? "•••• •••••• •••••"
      : "•••• •••• •••• ••••";

  return (
    <section className="stage payment-stage" aria-label="Payment">
      <div className="stage-head">
        <button type="button" className="back-link" onClick={onBack}>← Order summary</button>
        <h2>Payment</h2>
        <p className="secure-banner">
          <span aria-hidden="true">🔒</span> Secure checkout — card details are
          encrypted in transit and never stored. Demo payment: no real charge is taken.
        </p>
      </div>

      <div className="payment-grid">
        <div className="card-preview-wrap">
          <div className={`pay-card ${flipped ? "flipped" : ""} brand-${(brand || "generic").toLowerCase()}`}>
            <div className="pay-card-face pay-card-front">
              <div className="pay-card-top">
                <span className="pay-card-chip" aria-hidden="true" />
                <span className="pay-card-brand">{brand || "CARD"}</span>
              </div>
              <p className="pay-card-number">{printedNumber}</p>
              <div className="pay-card-bottom">
                <span>
                  <small>Card holder</small>
                  <strong>{holder.trim().toUpperCase() || "YOUR NAME"}</strong>
                </span>
                <span>
                  <small>Expires</small>
                  <strong>{expiry || "MM/YY"}</strong>
                </span>
              </div>
            </div>
            <div className="pay-card-face pay-card-back">
              <div className="pay-card-stripe" aria-hidden="true" />
              <div className="pay-card-signature">
                <span>{holder.trim().toUpperCase() || "YOUR NAME"}</span>
                <strong aria-label="CVC hidden">{"•".repeat(Math.max(3, cvc.length))}</strong>
              </div>
              <p className="pay-card-back-note">
                {brand || "Card"} {last4 ? `•••• ${last4}` : ""} · CVC is never printed
                or stored.
              </p>
            </div>
          </div>
          <button
            type="button" className="reveal-btn"
            onClick={() => (revealed ? hide() : reveal())}
            aria-label={revealed ? "Hide card number" : "Show card number briefly"}
            aria-pressed={revealed}
          >
            <span aria-hidden="true">{revealed ? "🙈" : "👁"}</span>
            {revealed ? "Hide number" : "Show number"}
          </button>
          <p className="secure-note">
            Secure view is on: only the last 4 digits stay visible, and a revealed
            number hides itself again after 5 seconds.
          </p>
        </div>

        <form
          className="payment-form"
          onSubmit={(e) => {
            e.preventDefault();
            setTouched(true);
            if (allValid && brand) onPay(brand, last4);
          }}
        >
          <label className="field">
            <span>Card number</span>
            <input
              inputMode="numeric" autoComplete="cc-number" placeholder="1234 5678 9012 3456"
              value={numberFocused || revealed || !digits ? number : maskedNumber(digits, brand)}
              onChange={(e) => handleNumber(e.target.value)}
              onFocus={() => setNumberFocused(true)}
              onBlur={() => setNumberFocused(false)}
              aria-invalid={touched && !numberValid}
            />
            {touched && !numberValid && <small className="field-error">Enter a valid card number.</small>}
          </label>
          <label className="field">
            <span>Name on card</span>
            <input
              autoComplete="cc-name" placeholder="As printed on the card"
              value={holder} onChange={(e) => setHolder(e.target.value)}
              aria-invalid={touched && !holderValid}
            />
            {touched && !holderValid && <small className="field-error">Enter the card holder name.</small>}
          </label>
          <div className="field-row">
            <label className="field">
              <span>Expiry</span>
              <input
                inputMode="numeric" autoComplete="cc-exp" placeholder="MM/YY"
                value={expiry} onChange={(e) => handleExpiry(e.target.value)}
                aria-invalid={touched && !expiryValid}
              />
              {touched && !expiryValid && <small className="field-error">Use a future MM/YY date.</small>}
            </label>
            <label className="field">
              <span>CVC</span>
              <span className="cvc-wrap">
                <input
                  type={cvcVisible ? "text" : "password"}
                  inputMode="numeric" autoComplete="cc-csc" placeholder="•••"
                  value={cvc}
                  onChange={(e) => setCvc(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  onFocus={() => { setFlipped(true); hide(); }}
                  onBlur={() => setFlipped(false)}
                  aria-invalid={touched && !cvcValid}
                />
                <button
                  type="button" className="cvc-eye"
                  onClick={() => setCvcVisible((v) => !v)}
                  aria-label={cvcVisible ? "Hide CVC" : "Show CVC"}
                  aria-pressed={cvcVisible}
                >
                  {cvcVisible ? "🙈" : "👁"}
                </button>
              </span>
              {touched && !cvcValid && <small className="field-error">3–4 digits on the back.</small>}
            </label>
          </div>

          <div className="payment-summary">
            <span>Order {order.order_number}</span>
            <strong>{money(order.total)}</strong>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="btn btn-gold btn-block" disabled={busy}>
            {busy ? "Processing…" : `Pay ${money(order.total)} securely`}
          </button>
          <p className="secure-note">
            Demo only — try 4242 4242 4242 4242 with any future expiry. Only the
            card brand and last 4 digits are sent to the restaurant.
          </p>
        </form>
      </div>
    </section>
  );
}
