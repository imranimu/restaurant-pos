import assert from "node:assert/strict";
import test from "node:test";
import {
  addDaysISO, cashToCollect, formatDateLabel, isActiveStatus, isCod,
  mapsUrl, money, newAssignmentIds, nextAction, normaliseApiBase,
  paymentBadge, statusLabel, summariseDay, telUrl, todayISO,
} from "./.build/logic.js";

test("status flow advances one step at a time", () => {
  assert.equal(nextAction("assigned").status, "picked_up");
  assert.equal(nextAction("picked_up").status, "on_its_way");
  assert.equal(nextAction("on_its_way").status, "delivered");
  assert.equal(nextAction("delivered"), null);
  assert.equal(nextAction("cancelled"), null);
  assert.equal(isActiveStatus("assigned"), true);
  assert.equal(isActiveStatus("delivered"), false);
  assert.equal(statusLabel("on_its_way"), "On its way");
});

test("cash to collect only for unpaid COD", () => {
  const cod = { payment_method: "cash", payment_status: "cash_on_delivery", total: "24.50", cash_collected_at: null };
  assert.equal(isCod(cod), true);
  assert.equal(cashToCollect(cod), 24.5);
  assert.equal(paymentBadge(cod), "Collect cash £24.50");
  assert.equal(cashToCollect({ ...cod, cash_collected_at: "2026-12-29T20:00:00Z" }), 0);
  assert.equal(paymentBadge({ ...cod, cash_collected_at: "x" }), "Cash collected");
  const card = { payment_method: "card", payment_status: "paid", total: 30, cash_collected_at: null };
  assert.equal(cashToCollect(card), 0);
  assert.equal(paymentBadge(card), "Paid by card");
  // Server-provided cash_to_collect wins.
  assert.equal(cashToCollect({ ...cod, cash_to_collect: "10.00" }), 10);
});

test("dates: today, add days, labels", () => {
  const now = new Date(2026, 11, 29, 21, 0, 0);
  assert.equal(todayISO(now), "2026-12-29");
  assert.equal(addDaysISO("2026-12-29", -1), "2026-12-28");
  assert.equal(addDaysISO("2026-12-31", 1), "2027-01-01");
  assert.equal(formatDateLabel("2026-12-29", now), "Today");
  assert.equal(formatDateLabel("2026-12-28", now), "Yesterday");
});

test("day summary counts delivered, cash and fees for the date", () => {
  const assignments = [
    { status: "delivered", delivered_at: "2026-12-29T19:00:00Z",
      order: { payment_method: "cash", payment_status: "paid", total: 24.5, delivery_fee: 1.99, cash_collected_at: "2026-12-29T19:00:00Z" } },
    { status: "delivered", delivered_at: "2026-12-29T20:00:00Z",
      order: { payment_method: "card", payment_status: "paid", total: 30, delivery_fee: 2.99, cash_collected_at: null } },
    { status: "delivered", delivered_at: "2026-12-28T20:00:00Z",
      order: { payment_method: "cash", payment_status: "paid", total: 99, delivery_fee: 9.99, cash_collected_at: "2026-12-28T20:00:00Z" } },
    { status: "assigned", delivered_at: null, order: null },
  ];
  assert.deepEqual(summariseDay(assignments, "2026-12-29"), {
    deliveries: 2, cash_collected: 24.5, delivery_fees: 4.98,
  });
});

test("new assignment highlight diff", () => {
  assert.deepEqual(newAssignmentIds([1, 2], [2, 3, 4]), [3, 4]);
  assert.deepEqual(newAssignmentIds([], [1]), [1]);
  assert.deepEqual(newAssignmentIds([1], [1]), []);
});

test("server URL normalisation and external links", () => {
  assert.equal(normaliseApiBase("192.168.1.10:8000"), "http://192.168.1.10:8000/api/v1");
  assert.equal(normaliseApiBase("http://192.168.1.10:8000/api/v1/"), "http://192.168.1.10:8000/api/v1");
  assert.equal(normaliseApiBase(""), null);
  assert.ok(mapsUrl("10 Demo Road, London", "E1 2BB", "android").includes("google.com/maps"));
  assert.ok(mapsUrl("10 Demo Road", "E1 2BB", "ios").includes("maps.apple.com"));
  assert.equal(telUrl("07123 456 789"), "tel:07123456789");
  assert.equal(money("12.9"), "£12.90");
});
