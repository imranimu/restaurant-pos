export interface User {
  id: number; name: string; email: string; phone: string | null;
  role: string; restaurant_id: number | null;
}
export interface RestaurantRef {
  id: number; name: string; slug: string;
  phone: string | null; address: string | null; postcode: string | null;
}
export interface RiderProfile {
  user: User;
  delivery_man: { id: number; vehicle: string | null; is_available: boolean; status: string };
  restaurant: RestaurantRef | null;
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
export interface Order {
  id: number; restaurant_id: number; order_number: string;
  type: string; status: string; payment_method: string; payment_status: string;
  subtotal: string | number; discount: string | number;
  delivery_fee: string | number; total: string | number;
  customer_name: string; customer_phone: string; customer_email: string | null;
  address: string | null; postcode: string | null; notes: string | null;
  placed_at: string; delivered_at: string | null;
  cash_collected_at: string | null; cash_to_collect?: string | number;
  items?: OrderItem[]; restaurant?: RestaurantRef;
}
export interface Assignment {
  id: number; order_id: number; restaurant_id: number; delivery_man_id: number;
  status: string; assigned_at: string | null;
  picked_up_at: string | null; delivered_at: string | null;
  order?: Order;
}
export interface AssignmentDetail {
  assignment: {
    id: number; status: string; assigned_at: string | null;
    picked_up_at: string | null; delivered_at: string | null;
  };
  order: Order;
}
export interface DaySummary {
  date: string; deliveries: number; cash_collected: number;
  delivery_fees: number; active: number;
}
export interface HistoryResponse {
  summary: DaySummary;
  assignments: Assignment[];
}
