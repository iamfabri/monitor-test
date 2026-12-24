import assert from "node:assert/strict";
import { test } from "node:test";
import summary from "../summary.js";

const labels = { ok: "OK", problem: "Problem", skipped: "Not checked" };

test("the report lists the screen and every test", () => {
  const text = summary.formatSummary(["Dead pixels", "Ghosting", "Geometry"], ["ok", "problem"], [["Refresh rate", "180 Hz"]], labels);
  assert.equal(text, "Refresh rate: 180 Hz\nDead pixels: OK\nGhosting: Problem\nGeometry: Not checked");
});
