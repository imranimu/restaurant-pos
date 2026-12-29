import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cardBrand, cartKey, cartSubtotal, estimateDeliveryFee, estimateDiscount,
  itemUnitPrice, luhnValid, setMealUnitPrice, validateSelection,
} from "../lib/cartLogic.js";

const item = {
  price: "12.95",
  option_groups: [
    { name: "Portion", min_select: 1, max_select: 1,
      options: [{ id: 1, price_delta: "0.00" }, { id: 2, price_delta: "3.00" }] },
    { name: "Spice level", min_select: 1, max_select: 1,
      options: [{ id: 3, price_delta: 0 }, { id: 4, price_delta: 0 }] },
    { name: "Extras", min_select: 0, max_select: 4,
      options: [{ id: 5, price_delta: "1.50" }, { id: 6, price_delta: "4.00" }] },
  ],
};

const meal = {
  price: "18.95",
  groups: [
    { name: "Choose your main", min_select: 1, max_select: 1,
      choices: [{ id: 11, price_delta: 0 }, { id: 12, price_delta: "1.95" }] },
    { name: "Choose your side", min_select: 1, max_select: 1,
      choices: [{ id: 13, price_delta: 0 }] },
    { name: "Sweet or drink", min_select: 1, max_select: 1,
      choices: [{ id: 14, price_delta: 0 }, { id: 15, price_delta: "0.75" }] },
  ],
};

test("item unit price includes option deltas", () => {
  assert.equal(itemUnitPrice(item, [2, 4, 5, 6]), 21.45);
  assert.equal(itemUnitPrice(item, [1, 3]), 12.95);
});

test("set meal unit price includes choice deltas", () => {
  assert.equal(setMealUnitPrice(meal, [12, 13, 15]), 21.65);
});

test("required groups gate selection", () => {
  const missing = validateSelection(item.option_groups, [5], "options");
  assert.equal(missing.ok, false);
  assert.deepEqual(missing.missing, ["Portion", "Spice level"]);
  assert.equal(validateSelection(item.option_groups, [1, 3], "options").ok, true);
  assert.equal(validateSelection(meal.groups, [11, 13], "choices").ok, false);
  assert.equal(validateSelection(meal.groups, [11, 13, 14], "choices").ok, true);
});

test("cart key separates option combinations", () => {
  assert.notEqual(cartKey("item", 1, [1, 3], [], ""), cartKey("item", 1, [2, 3], [], ""));
  assert.equal(cartKey("item", 1, [3, 1], [], ""), cartKey("item", 1, [1, 3], [], ""));
});

test("subtotal, delivery fee and discount estimates", () => {
  assert.equal(cartSubtotal([
    { unit_price: 21.45, quantity: 2 }, { unit_price: 18.95, quantity: 1 },
  ]), 61.85);
  const zones = [
    { postcode_prefix: "E1", fee: "1.99", is_active: true },
    { postcode_prefix: "E2", fee: "2.99", is_active: true },
  ];
  assert.equal(estimateDeliveryFee(zones, "e1 2bb", 2.99), 1.99);
  assert.equal(estimateDeliveryFee(zones, "SW1A 1AA", 2.99), 2.99);
  assert.equal(estimateDiscount(
    { discount_type: "percent", discount_value: "10.00", min_order: "15.00" }, 61.85
  ), 6.19);
  assert.equal(estimateDiscount(
    { discount_type: "percent", discount_value: 10, min_order: 15 }, 10
  ), 0);
});

test("card brand + luhn for payment view", () => {
  assert.equal(cardBrand("4242424242424242"), "Visa");
  assert.equal(cardBrand("5555555555554444"), "Mastercard");
  assert.equal(cardBrand("2223003122003222"), "Mastercard");
  assert.equal(cardBrand("378282246310005"), "Amex");
  assert.equal(cardBrand("6011111111111117"), "Discover");
  assert.equal(luhnValid("4242 4242 4242 4242"), true);
  assert.equal(luhnValid("4242 4242 4242 4241"), false);
});
