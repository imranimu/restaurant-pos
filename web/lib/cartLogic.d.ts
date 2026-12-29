export function money(value: number | string): string;
export function round2(n: number): number;
export function itemUnitPrice(item: unknown, optionIds: number[]): number;
export function setMealUnitPrice(meal: unknown, choiceIds: number[]): number;
export function validateSelection(
  groups: unknown[],
  selectedIds: number[],
  childrenKey: string
): { ok: boolean; missing: string[] };
export function cartKey(
  kind: string,
  id: number,
  optionIds: number[],
  choiceIds: number[],
  note: string
): string;
export function cartSubtotal(lines: { unit_price: number; quantity: number }[]): number;
export function cartCount(lines: { quantity: number }[]): number;
export function estimateDeliveryFee(
  zones: unknown[],
  postcode: string,
  defaultFee: number | string
): number;
export function estimateDiscount(offer: unknown, subtotal: number): number;
export function cardBrand(digits: string): string | null;
export function luhnValid(digits: string): boolean;
