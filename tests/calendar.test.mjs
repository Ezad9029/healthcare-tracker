import test from "node:test";
import assert from "node:assert/strict";
import { today, range, addDays } from "../src/lib/calendar.ts";
test("date-only visits stay on their calendar day across time zones", () => {
  const previous = process.env.TZ;
  try {
    for (const zone of [
      "America/Los_Angeles",
      "Asia/Kolkata",
      "Pacific/Auckland",
    ]) {
      process.env.TZ = zone;
      assert.equal(today(new Date(2026, 11, 19, 0, 1)), "2026-12-19");
      assert.deepEqual(range("This Week", "2027-01-01"), [
        "2026-12-27",
        "2027-01-03",
      ]);
      assert.deepEqual(range("This Month", "2024-02-29"), [
        "2024-02-01",
        "2024-03-01",
      ]);
      assert.deepEqual(range("This Year", "2026-12-31"), [
        "2026-01-01",
        "2027-01-01",
      ]);
      assert.equal(addDays("2026-03-08", 1), "2026-03-09");
    }
  } finally {
    if (previous) process.env.TZ = previous;
    else delete process.env.TZ;
  }
});
