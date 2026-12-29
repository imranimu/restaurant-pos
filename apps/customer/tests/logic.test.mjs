import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cardBrand, cartKey, cartSubtotal, estimateDeliveryFee, estimateDiscount,
  expiryValid, formatCardNumber, itemUnitPrice, luhnValid, maskCardNumber,
  money, normaliseApiBase, setMealUnitPrice, validateSelection,
} from "./.build/logic.js";

const item = {
  price: "12.95",
  option_groups: [
    { name: "Portion", min_select: 1, max_select: 1, options: [
      { id: 1, price_delta: "0" }, { id: 2, price_delta: "4.00" } ] },
    { name: "Extras", min_select: 0, max_select: 3, options: [
      { id: 3, price_delta: "1.50" }, { id: 4, price_delta: "2.95" } ] },
  ],
};

test("item unit price includes option deltas", () => {
  assert.equal(itemUnitPrice(item, [2, 3]), 18.45);
  assert.equal(money(18.45), "£18.45");
});

test("set meal unit price includes upgrade deltas", () => {
  const meal = { price: "18.95", groups: [
    { choices: [{ id: 1, price_delta: "1.95" }, { id: 2, price_delta: "0" }] },
  ] };
  assert.equal(setMealUnitPrice(meal, [1]), 20.9);
});

test("required selection gating", () => {
  assert.equal(validateSelection(item.option_groups, [], "options").ok, false);
  assert.equal(validateSelection(item.option_groups, [1], "options").ok, true);
  assert.deepEqual(
    validateSelection(item.option_groups, [], "options").missing,
    ["Portion"]
  );
});

test("different options are different cart lines", () => {
  assert.notEqual(cartKey("item", 1, [1], [], ""), cartKey("item", 1, [2], [], ""));
  assert.equal(cartKey("item", 1, [2, 1], [], " "), cartKey("item", 1, [1, 2], [], ""));
  assert.equal(cartSubtotal([{ unit_price: 10, quantity: 2 }, { unit_price: 2.5, quantity: 1 }]), 22.5);
});

test("delivery fee by postcode prefix and discount", () => {
  const zones = [{ is_active: true, postcode_prefix: "E1", fee: "2.50" }];
  assert.equal(estimateDeliveryFee(zones, "e1 1aa", "3.95"), 2.5);
  assert.equal(estimateDeliveryFee(zones, "SW1 1AA", "3.95"), 3.95);
  const offer = { discount_type: "percent", discount_value: "10", min_order: "15" };
  assert.equal(estimateDiscount(offer, 20), 2);
  assert.equal(estimateDiscount(offer, 10), 0);
});

test("card brand, formatting, masking, luhn, expiry", () => {
  assert.equal(cardBrand("4242"), "Visa");
  assert.equal(cardBrand("5555"), "Mastercard");
  assert.equal(cardBrand("3782"), "Amex");
  assert.equal(formatCardNumber("4242424242424242"), "4242 4242 4242 4242");
  assert.equal(formatCardNumber("378282246310005"), "3782 822463 10005");
  assert.equal(maskCardNumber("4242424242424242"), "•••• •••• •••• 4242");
  assert.equal(maskCardNumber("378282246310005"), "•••• •••••• •0005");
  assert.equal(luhnValid("4242424242424242"), true);
  assert.equal(luhnValid("4242424242424241"), false);
  const future = new Date(Date.now() + 86400000 * 365);
  const mm = String(future.getMonth() + 1).padStart(2, "0");
  const yy = String(future.getFullYear()).slice(2);
  assert.equal(expiryValid(`${mm}/${yy}`), true);
  assert.equal(expiryValid("01/20"), false);
  assert.equal(expiryValid("13/30"), false);
});

test("server URL normalisation for LAN testing", () => {
  assert.equal(normaliseApiBase("192.168.1.10:8000"), "http://192.168.1.10:8000/api/v1");
  assert.equal(normaliseApiBase("http://192.168.1.10:8000/api/v1/"), "http://192.168.1.10:8000/api/v1");
  assert.equal(normaliseApiBase("http://192.168.1.10:8000"), "http://192.168.1.10:8000/api/v1");
  assert.equal(normaliseApiBase(""), null);
});
