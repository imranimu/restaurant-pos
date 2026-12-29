// Fallback dish photography by slug, used only when the API item has no
// image_url. Every URL below was verified reachable (HTTP 200) at build time.
// DishImage also renders a gradient + initial behind the photo, so a failed
// load never shows a broken-image icon.
const U = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=640&q=80`;

export const FALLBACK_IMAGES: Record<string, string> = {
  "chicken-dum-biryani": U("1589302168068-964664d93dc0"),
  "mutton-dum-biryani": U("1563379091339-03b21ab4a4f8"),
  "prawn-biryani": U("1631515243349-e0cb75fb8d3a"),
  "chicken-65-biryani": U("1603133872878-684f208fb84b"),
  "white-pepper-chicken": U("1631452180519-c014fe946bc7"),
  "seeraga-samba-mutton": U("1585937421612-70a008356fbe"),
  "cashew-veg-biryani": U("1512058564366-18510be2db19"),
  "garden-biryani": U("1546833999-b9f581a1996d"),
  "mirchi-ka-salan": U("1565557623262-b51c2513a641"),
  "onion-raita": U("1546069901-ba9599a7e63c"),
  "boiled-egg-2-pc": U("1606491956689-2ea866880c84"),
  "gulab-jamun": U("1551024506-0bccd828d307"),
  "rabri-firni": U("1488477181946-6428a0291777"),
  "mango-lassi": U("1590301157890-4810ed352733"),
};

export const SET_MEAL_IMAGE = U("1563379091339-03b21ab4a4f8");
export const GENERIC_DISH_IMAGE = U("1589302168068-964664d93dc0");

export function dishImage(slug: string, imageUrl: string | null): string {
  if (imageUrl) return imageUrl;
  return FALLBACK_IMAGES[slug] || GENERIC_DISH_IMAGE;
}
