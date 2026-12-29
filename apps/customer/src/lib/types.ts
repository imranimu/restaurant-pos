export interface RestaurantSetting {
  id: number; restaurant_id: number; currency: string; timezone: string;
  min_order: string | number; default_delivery_fee: string | number;
  is_open: boolean; accepts_delivery: boolean; accepts_pickup: boolean;
  theme_primary: string | null; theme_accent: string | null;
}
export interface OpeningHour {
  id: number; day_of_week: number; opens_at: string; closes_at: string; is_closed: boolean;
}
export interface DeliveryZone {
  id: number; name: string; postcode_prefix: string; fee: string | number;
  min_order: string | number; estimated_minutes: number; is_active: boolean;
}
export interface Restaurant {
  id: number; name: string; slug: string; tagline: string | null;
  description: string | null; logo_url: string | null; cover_url: string | null;
  phone: string | null; email: string | null; address: string | null;
  postcode: string | null; is_active: boolean;
  settings?: RestaurantSetting | null;
  opening_hours?: OpeningHour[];
  delivery_zones?: DeliveryZone[];
}
export interface ItemOption {
  id: number; item_option_group_id: number; name: string;
  price_delta: string | number; is_default: boolean; is_available: boolean; sort_order: number;
}
export interface ItemOptionGroup {
  id: number; menu_item_id: number; name: string;
  min_select: number; max_select: number; sort_order: number; options: ItemOption[];
}
export interface MenuItem {
  id: number; restaurant_id: number; menu_chapter_id: number; name: string;
  slug: string; description: string | null; price: string | number;
  image_url: string | null; is_veg: boolean; is_spicy: boolean;
  is_available: boolean; sort_order: number; option_groups?: ItemOptionGroup[];
}
export interface MenuChapter {
  id: number; restaurant_id: number; name: string; slug: string;
  description: string | null; sort_order: number; is_active: boolean; items: MenuItem[];
}
export interface SetMealChoice {
  id: number; set_meal_group_id: number; menu_item_id: number | null; name: string;
  price_delta: string | number; is_available: boolean; sort_order: number;
}
export interface SetMealGroup {
  id: number; set_meal_id: number; name: string;
  min_select: number; max_select: number; sort_order: number; choices: SetMealChoice[];
}
export interface SetMeal {
  id: number; restaurant_id: number; name: string; description: string | null;
  price: string | number; compare_at_price: string | number | null;
  image_url: string | null; is_active: boolean; sort_order: number;
  saving?: number | null; groups: SetMealGroup[];
}
export interface Offer {
  id: number; restaurant_id: number; title: string; code: string;
  description: string | null; discount_type: "percent" | "fixed";
  discount_value: string | number; min_order: string | number; is_active: boolean;
}
export interface User {
  id: number; name: string; email: string; phone: string | null;
  role: string; restaurant_id: number | null;
}
export interface Address {
  id: number; user_id: number; label: string; line1: string; line2: string | null;
  city: string | null; postcode: string; notes: string | null; is_default: boolean;
}
export interface OrderItemOption {
  id: number; group_name: string; option_name: string; price_delta: string | number;
}
export interface OrderItem {
  id: number; menu_item_id: number | null; set_meal_id: number | null;
  name_snapshot: string; unit_price: string | number; quantity: number;
  line_total: string | number;
  options_snapshot: { group: string; name: string; price_delta: number }[] | null;
  note: string | null; options?: OrderItemOption[];
}
export interface OrderStatusHistory {
  id: number; from_status: string | null; to_status: string; note: string | null; created_at: string;
}
export interface Payment {
  id: number; provider: string; method: string; status: string;
  amount: string | number; currency: string; brand: string | null; last4: string | null;
}
export interface Order {
  id: number; restaurant_id: number; customer_id: number; order_number: string;
  type: "delivery" | "pickup"; status: string; payment_method: string; payment_status: string;
  subtotal: string | number; discount: string | number; delivery_fee: string | number;
  total: string | number; offer_code: string | null;
  customer_name: string; customer_phone: string; customer_email: string | null;
  address: string | null; postcode: string | null; notes: string | null;
  placed_at: string; delivered_at: string | null; created_at: string;
  items?: OrderItem[]; status_history?: OrderStatusHistory[]; payments?: Payment[];
  restaurant?: { id: number; name: string; slug: string };
}
export interface CartOptionLabel { group: string; name: string; price_delta: number }
export interface CartLine {
  key: string;
  kind: "item" | "set_meal";
  menu_item_id: number | null;
  set_meal_id: number | null;
  name: string;
  slug: string;
  image_url: string | null;
  unit_price: number; // client estimate; server recalculates
  quantity: number;
  option_ids: number[];
  choice_ids: number[];
  option_labels: CartOptionLabel[];
  note: string;
}
