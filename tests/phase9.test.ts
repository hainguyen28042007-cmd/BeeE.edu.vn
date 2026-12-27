import test from "node:test";
import assert from "node:assert/strict";
import { estimateBandFromScore } from "../src/lib/grading";

test("estimateBandFromScore maps raw score to highest matching band", () => {
  const table = JSON.stringify([
    { minScore: 30, band: 7.0 },
    { minScore: 35, band: 8.0 },
    { minScore: 23, band: 6.0 },
    { minScore: 15, band: 5.0 },
  ]);

  assert.equal(estimateBandFromScore(36, table), 8.0);
  assert.equal(estimateBandFromScore(30, table), 7.0);
  assert.equal(estimateBandFromScore(25, table), 6.0);
  assert.equal(estimateBandFromScore(10, table), null);
  assert.equal(estimateBandFromScore(20, null), null);
  assert.equal(estimateBandFromScore(20, "invalid-json"), null);
});
