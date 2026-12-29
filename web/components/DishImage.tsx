"use client";

import { useState } from "react";
import { dishImage } from "@/lib/images";

export default function DishImage({
  slug, imageUrl, name, className = "",
}: {
  slug: string; imageUrl: string | null; name: string; className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const initial = (name || "?").trim().charAt(0).toUpperCase();
  return (
    <span className={`dish-img ${className}`} aria-hidden="true">
      <span className="dish-img-fallback">{initial}</span>
      {!failed && (
        // Plain img: dish photos come from the API / external hosts.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={dishImage(slug, imageUrl)}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
}
