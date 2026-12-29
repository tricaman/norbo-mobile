import assert from "node:assert/strict";
import { test } from "node:test";
import { axisLabel } from "./axis-label.ts";

test("labels less than one unit apart keep a decimal", () => {
  assert.deepEqual(
    [27.3, 28.1, 28.9, 29.7, 30.5].map((value) => axisLabel(value, 0.8)),
    ["27.3", "28.1", "28.9", "29.7", "30.5"],
  );
});

test("labels one unit or more apart are whole numbers", () => {
  assert.deepEqual(
    [0, 50, 100, 150, 200].map((value) => axisLabel(value, 50)),
    ["0", "50", "100", "150", "200"],
  );
  assert.equal(axisLabel(27.6, 1.2), "28");
});

test("values under ten keep a decimal and thousands are shortened", () => {
  assert.equal(axisLabel(4.25, 1.5), "4.3");
  assert.equal(axisLabel(2000, 500), "2k");
});
