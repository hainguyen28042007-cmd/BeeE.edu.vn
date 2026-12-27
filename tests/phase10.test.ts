import test from "node:test";
import assert from "node:assert/strict";
import {
  computeNextLeitnerState,
  diffDictationWords,
  parseCsvLines,
} from "../src/lib/srs";

test("computeNextLeitnerState advances boxes and resets on wrong answer", () => {
  const now = new Date("2026-12-27T00:00:00Z");

  const r1 = computeNextLeitnerState(1, true, now);
  assert.equal(r1.box, 2);
  assert.equal(
    r1.nextReviewAt.getTime(),
    now.getTime() + 2 * 24 * 60 * 60 * 1000
  );

  const rMax = computeNextLeitnerState(5, true, now);
  assert.equal(rMax.box, 5);
  assert.equal(
    rMax.nextReviewAt.getTime(),
    now.getTime() + 14 * 24 * 60 * 60 * 1000
  );

  const rReset = computeNextLeitnerState(4, false, now);
  assert.equal(rReset.box, 1);
  assert.equal(
    rReset.nextReviewAt.getTime(),
    now.getTime() + 1 * 24 * 60 * 60 * 1000
  );
});

test("diffDictationWords compares words ignoring case and punctuation", () => {
  const res = diffDictationWords(
    "Parks reduce stress.",
    "parks reduce"
  );
  assert.equal(res.accuracy, 67);
  assert.equal(res.tokens[0].status, "correct");
  assert.equal(res.tokens[1].status, "correct");
  assert.equal(res.tokens[2].status, "missing");

  const res2 = diffDictationWords("Hello world", "Hello word");
  assert.equal(res2.accuracy, 50);
  assert.equal(res2.tokens[1].status, "wrong");
  assert.equal(res2.tokens[1].actualWord, "word");
});

test("parseCsvLines handles quoted fields containing commas", () => {
  const rows = parseCsvLines('word,phonetic,"meaning, alt",example\nfoo,/f/,"a, b",hi');
  assert.equal(rows.length, 2);
  assert.equal(rows[1][2], "a, b");
});
