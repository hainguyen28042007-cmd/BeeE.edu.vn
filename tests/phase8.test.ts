import test from "node:test";
import assert from "node:assert/strict";
import { isAnswerCorrect } from "../src/lib/grading";

test("isAnswerCorrect handles MULTI_SELECT regardless of order or duplicates", () => {
  assert.equal(isAnswerCorrect("MULTI_SELECT", "0|2", "2|0"), true);
  assert.equal(isAnswerCorrect("MULTI_SELECT", "0|2", "0|2|2"), true);
  assert.equal(isAnswerCorrect("MULTI_SELECT", "0|2", "0|1"), false);
  assert.equal(isAnswerCorrect("MULTI_SELECT", "0|2", "0"), false);
});

test("isAnswerCorrect handles TRUE_FALSE_NOT_GIVEN and YES_NO_NOT_GIVEN", () => {
  assert.equal(isAnswerCorrect("TRUE_FALSE_NOT_GIVEN", "TRUE", "true"), true);
  assert.equal(isAnswerCorrect("TRUE_FALSE_NOT_GIVEN", "NOT GIVEN", " not given "), true);
  assert.equal(isAnswerCorrect("TRUE_FALSE_NOT_GIVEN", "FALSE", "TRUE"), false);

  assert.equal(isAnswerCorrect("YES_NO_NOT_GIVEN", "YES", "Yes"), true);
  assert.equal(isAnswerCorrect("YES_NO_NOT_GIVEN", "NO", "NOT GIVEN"), false);
});

test("isAnswerCorrect handles MATCHING with case-insensitivity and alternatives", () => {
  assert.equal(isAnswerCorrect("MATCHING", "Paragraph B|B", "b"), true);
  assert.equal(isAnswerCorrect("MATCHING", "Paragraph B|B", " paragraph b "), true);
  assert.equal(isAnswerCorrect("MATCHING", "Paragraph B|B", "C"), false);
});
