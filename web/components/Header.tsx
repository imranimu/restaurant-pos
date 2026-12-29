"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { cartCount, cartSubtotal, money } from "@/lib/cartLogic";
import { useStore } from "./Store";

export default function Header({
  onOrderClick,
}: {
  onOrderClick?: () => void;
}) {
  const { restaurant, user, cart, logout, showToast } = useStore();
  const router = useRouter();
  const count = cartCount(cart);
  const subtotal = cartSubtotal(cart);

  async function handleLogout() {
    await logout();
    showToast("Signed out. See you soon.");
    router.push("/");
  }

  return (
    <header className="site-header">
      <Link href="/" className="brand">
        <span className="brand-mark" aria-hidden="true">✦</span>
        <span className="brand-text">
          <strong>{restaurant?.name || "Shahi Handi"}</strong>
          <small>{restaurant?.tagline || "Biryani & Caterer"}</small>
        </span>
      </Link>
      <nav className="site-nav" aria-label="Main">
        <Link href="/">Menu Book</Link>
        <Link href="/orders">My Orders</Link>
        {user ? (
          <>
            <span className="nav-user">Hello, {user.name.split(" ")[0]}</span>
            <button type="button" className="nav-link-btn" onClick={handleLogout}>
              Sign out
            </button>
          </>
        ) : (
          <Link href="/?auth=login">Sign in</Link>
        )}
      </nav>
      <button
        type="button"
        className="order-pill"
        onClick={onOrderClick}
        aria-label={`Your order, ${count} items, ${money(subtotal)}`}
      >
        <span className="order-pill-icon" aria-hidden="true">🧺</span>
        <span className="order-pill-text">
          {count > 0 ? `${count} · ${money(subtotal)}` : "Your order"}
        </span>
      </button>
    </header>
  );
}
