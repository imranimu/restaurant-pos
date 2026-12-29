"use client";

import { useEffect, useMemo, useState } from "react";
import { api, firstError } from "@/lib/api";
import {
  cartSubtotal, estimateDeliveryFee, estimateDiscount, money, round2,
} from "@/lib/cartLogic";
import type { Address, CartLine, Order } from "@/lib/types";
import DishImage from "./DishImage";
import { useStore } from "./Store";

export interface CheckoutResult {
  order: Order;
  paymentMethod: "card" | "cash";
}

export default function CheckoutStage({
  onPlaced, onBrowseMenu, onEditLine, requireAuth,
}: {
  onPlaced: (result: CheckoutResult) => void;
  onBrowseMenu: () => void;
  onEditLine: (line: CartLine) => void;
  requireAuth: (after: () => void, onCancel?: () => void) => void;
}) {
  const {
    cart, setQuantity, removeLine, restaurant, offers, user, showToast,
  } = useStore();

  const [type, setType] = useState<"delivery" | "pickup">("delivery");
  const [paymentMethod, setPaymentMethod] = useState<"card" | "cash">("card");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [postcode, setPostcode] = useState("");
  const [notes, setNotes] = useState("");
  const [offerCode, setOfferCode] = useState("");
  const [appliedOffer, setAppliedOffer] = useState<string>("");
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | "new" | "">("");
  const [saveAddress, setSaveAddress] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState(false);
  const [pendingSubmit, setPendingSubmit] = useState(false);
  const [addressesLoaded, setAddressesLoaded] = useState(false);

  useEffect(() => {
    if (user) {
      setName((v) => v || user.name);
      setPhone((v) => v || user.phone || "");
      api.addresses()
        .then((list) => {
          setAddressesLoaded(true);
          setAddresses(list);
          const def = list.find((a) => a.is_default) || list[0];
          if (def) {
            setSelectedAddressId(def.id);
            setAddress([def.line1, def.line2, def.city].filter(Boolean).join(", "));
            setPostcode(def.postcode);
          }
        })
        .catch(() => { setAddresses([]); setAddressesLoaded(true); });
    }
  }, [user]);

  const subtotal = cartSubtotal(cart);
  const offer = offers.find(
    (o) => o.code.toUpperCase() === appliedOffer.toUpperCase()
  );
  const discount = estimateDiscount(offer, subtotal);
  const deliveryFee =
    type === "delivery"
      ? estimateDeliveryFee(
          restaurant?.delivery_zones || [], postcode,
          restaurant?.settings?.default_delivery_fee ?? 0
        )
      : 0;
  const total = round2(Math.max(0, subtotal - discount) + deliveryFee);
  const minOrder = Number(restaurant?.settings?.min_order || 0);

  const effectiveName = name.trim() || user?.name || "";
  const effectivePhone = phone.trim() || user?.phone || "";
  const fieldErrors = useMemo(() => {
    const errors: Record<string, string> = {};
    if (!effectiveName) errors.name = "Your name is required.";
    if (!effectivePhone) errors.phone = "A phone number is required.";
    if (type === "delivery") {
      if (!address.trim()) errors.address = "Delivery address is required.";
      if (!postcode.trim()) errors.postcode = "Postcode is required.";
    }
    return errors;
  }, [effectiveName, effectivePhone, address, postcode, type]);

  function applyOffer() {
    const code = offerCode.trim();
    if (!code) return;
    const found = offers.find((o) => o.code.toUpperCase() === code.toUpperCase());
    if (!found) {
      setError(`Offer code “${code}” is not available.`);
      setAppliedOffer("");
      return;
    }
    if (subtotal < Number(found.min_order || 0)) {
      setError(`“${found.code}” needs an order over ${money(found.min_order)}.`);
      setAppliedOffer("");
      return;
    }
    setError("");
    setAppliedOffer(found.code);
    showToast(`${found.title} applied`);
  }

  function chooseAddress(value: string) {
    if (value === "new") {
      setSelectedAddressId("new");
      setAddress("");
      setPostcode("");
      return;
    }
    const found = addresses.find((a) => a.id === Number(value));
    if (!found) return;
    setSelectedAddressId(found.id);
    setAddress([found.line1, found.line2, found.city].filter(Boolean).join(", "));
    setPostcode(found.postcode);
  }

  async function placeOrder() {
    setTouched(true);
    setError("");
    if (cart.length === 0) return;
    if (Object.keys(fieldErrors).length > 0) {
      setError("Please complete the highlighted details.");
      return;
    }
    if (minOrder > 0 && subtotal < minOrder) {
      setError(`Minimum order is ${money(minOrder)}.`);
      return;
    }
    if (!restaurant) return;

    setBusy(true);
    try {
      if (type === "delivery" && saveAddress && selectedAddressId === "new") {
        try {
          await api.createAddress({
            label: "Home", line1: address.trim(), postcode: postcode.trim(),
            is_default: addresses.length === 0,
          });
        } catch { /* address save is best-effort; order still proceeds */ }
      }
      const order = await api.createOrder({
        restaurant_id: restaurant.id,
        type,
        payment_method: paymentMethod,
        customer_name: effectiveName,
        customer_phone: effectivePhone,
        customer_email: user?.email,
        address: type === "delivery" ? address.trim() : undefined,
        postcode: type === "delivery" ? postcode.trim() : undefined,
        notes: notes.trim() || undefined,
        offer_code: appliedOffer || undefined,
        items: cart.map((line) => ({
          menu_item_id: line.menu_item_id ?? undefined,
          set_meal_id: line.set_meal_id ?? undefined,
          quantity: line.quantity,
          option_ids: line.option_ids.length ? line.option_ids : undefined,
          choice_ids: line.choice_ids.length ? line.choice_ids : undefined,
          note: line.note || undefined,
        })),
      });
      onPlaced({ order, paymentMethod });
    } catch (err) {
      setError(firstError(err));
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (pendingSubmit && user && addressesLoaded) {
      setPendingSubmit(false);
      void placeOrder();
    }
    // placeOrder reads latest state; run once when auth+addresses settle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingSubmit, user, addressesLoaded]);

  if (cart.length === 0) {
    return (
      <section className="stage" aria-label="Your order">
        <div className="empty-state">
          <span className="empty-icon" aria-hidden="true">🧺</span>
          <h2>Your tray is empty</h2>
          <p>Open the menu book and choose something delicious.</p>
          <button type="button" className="btn btn-gold" onClick={onBrowseMenu}>
            Open the menu book
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="stage checkout-stage" aria-label="Your order">
      <div className="stage-head">
        <h2>Your order</h2>
        <p>Check the tray, tell us where it is going, and we will seal it.</p>
      </div>

      <div className="checkout-grid">
        <div className="receipt" aria-label="Order receipt">
          <h3>{restaurant?.name || "Shahi Handi"}</h3>
          <p className="receipt-sub">Order receipt</p>
          <ul className="receipt-lines">
            {cart.map((line) => (
              <li key={line.key}>
                <div className="receipt-line-main">
                  <span className="receipt-line-name">{line.name}</span>
                  <span className="receipt-line-total">
                    {money(line.unit_price * line.quantity)}
                  </span>
                </div>
                {line.option_labels.length > 0 && (
                  <p className="receipt-options">
                    {line.option_labels.map((o) => o.name).join(" · ")}
                  </p>
                )}
                {line.note && <p className="receipt-options">“{line.note}”</p>}
                <div className="receipt-line-actions">
                  <span className="qty-stepper qty-small">
                    <button type="button" aria-label={`Decrease ${line.name}`}
                      onClick={() => setQuantity(line.key, line.quantity - 1)}>−</button>
                    <span>{line.quantity}</span>
                    <button type="button" aria-label={`Increase ${line.name}`}
                      onClick={() => setQuantity(line.key, line.quantity + 1)}>+</button>
                  </span>
                  {line.kind === "item" && (
                    <button type="button" className="text-btn" onClick={() => onEditLine(line)}>
                      Edit options
                    </button>
                  )}
                  <button type="button" className="text-btn danger" onClick={() => removeLine(line.key)}>
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="offer-row">
            <input
              value={offerCode} onChange={(e) => setOfferCode(e.target.value)}
              placeholder="Offer code" aria-label="Offer code"
            />
            <button type="button" className="btn btn-outline" onClick={applyOffer}>
              Apply
            </button>
          </div>
          {appliedOffer && offer && (
            <p className="offer-applied">✓ {offer.title} ({offer.code})</p>
          )}

          <dl className="receipt-totals">
            <div><dt>Subtotal</dt><dd>{money(subtotal)}</dd></div>
            {discount > 0 && <div><dt>Discount</dt><dd>−{money(discount)}</dd></div>}
            <div>
              <dt>{type === "delivery" ? "Delivery" : "Pickup"}</dt>
              <dd>{type === "delivery" ? money(deliveryFee) : "Free"}</dd>
            </div>
            <div className="receipt-grand"><dt>Total</dt><dd>{money(total)}</dd></div>
          </dl>
          <p className="receipt-note">
            Final total is confirmed by the restaurant server when you order.
          </p>
        </div>

        <div className="checkout-side">
          <div className="tray" aria-label="Your tray">
            <div className="tray-inner">
              {cart.slice(0, 9).map((line) => (
                <span key={line.key} className="tray-bowl" title={`${line.name} × ${line.quantity}`}>
                  <DishImage slug={line.slug} imageUrl={line.image_url} name={line.name} />
                  {line.quantity > 1 && <em>{line.quantity}</em>}
                </span>
              ))}
            </div>
          </div>

          <form
            className="checkout-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (!user) {
                setPendingSubmit(true);
                requireAuth(() => { /* effect places order after sign-in */ }, () => setPendingSubmit(false));
              } else void placeOrder();
            }}
          >
            <div className="segmented" role="group" aria-label="Delivery or pickup">
              <button type="button" className={type === "delivery" ? "active" : ""}
                aria-pressed={type === "delivery"} onClick={() => setType("delivery")}>
                Bring it to me
              </button>
              <button type="button" className={type === "pickup" ? "active" : ""}
                aria-pressed={type === "pickup"} onClick={() => setType("pickup")}>
                I pick it up
              </button>
            </div>

            <div className="field-row">
              <label className="field">
                <span>Name</span>
                <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
                {touched && fieldErrors.name && <small className="field-error">{fieldErrors.name}</small>}
              </label>
              <label className="field">
                <span>Phone</span>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" inputMode="tel" />
                {touched && fieldErrors.phone && <small className="field-error">{fieldErrors.phone}</small>}
              </label>
            </div>

            {type === "delivery" && (
              <>
                {user && addresses.length > 0 && (
                  <label className="field">
                    <span>Saved address</span>
                    <select
                      value={String(selectedAddressId)}
                      onChange={(e) => chooseAddress(e.target.value)}
                    >
                      {addresses.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.label} — {a.line1}, {a.postcode}
                        </option>
                      ))}
                      <option value="new">Use a new address…</option>
                    </select>
                  </label>
                )}
                <label className="field">
                  <span>Address</span>
                  <input value={address} onChange={(e) => setAddress(e.target.value)} autoComplete="street-address" />
                  {touched && fieldErrors.address && <small className="field-error">{fieldErrors.address}</small>}
                </label>
                <label className="field">
                  <span>Postcode</span>
                  <input value={postcode} onChange={(e) => setPostcode(e.target.value)} autoComplete="postal-code" />
                  {touched && fieldErrors.postcode && <small className="field-error">{fieldErrors.postcode}</small>}
                </label>
                {user && selectedAddressId === "new" && (
                  <label className="check-field">
                    <input type="checkbox" checked={saveAddress}
                      onChange={(e) => setSaveAddress(e.target.checked)} />
                    Save this address for next time
                  </label>
                )}
              </>
            )}

            <label className="field">
              <span>Order notes</span>
              <input value={notes} onChange={(e) => setNotes(e.target.value)}
                placeholder="Anything the kitchen should know?" maxLength={1000} />
            </label>

            <div className="segmented" role="group" aria-label="Payment method">
              <button type="button" className={paymentMethod === "card" ? "active" : ""}
                aria-pressed={paymentMethod === "card"} onClick={() => setPaymentMethod("card")}>
                Pay by card
              </button>
              <button type="button" className={paymentMethod === "cash" ? "active" : ""}
                aria-pressed={paymentMethod === "cash"} onClick={() => setPaymentMethod("cash")}>
                Cash {type === "delivery" ? "on delivery" : "on pickup"}
              </button>
            </div>

            {!user && (
              <p className="auth-note">
                You will sign in (or create an account) to place this order — your
                tray stays exactly as it is.
              </p>
            )}
            {error && <p className="form-error" role="alert">{error}</p>}
            <button type="submit" className="btn btn-gold btn-block" disabled={busy}>
              {busy
                ? "Sending your order…"
                : paymentMethod === "card"
                  ? `Continue to payment · ${money(total)}`
                  : `Send my order · ${money(total)}`}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
