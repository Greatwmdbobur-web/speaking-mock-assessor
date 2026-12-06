import { test } from "node:test";
import assert from "node:assert/strict";
import { answerMetrics, cefrLevel, cefrOverall, ieltsOverall, ieltsToCefr } from "./scoring.ts";

test("IELTS overall rounds to the nearest half band, .25 and .75 up", () => {
  assert.equal(ieltsOverall([6, 6, 6, 6]), 6);
  assert.equal(ieltsOverall([6, 6, 6, 7]), 6.5); // 6.25
  assert.equal(ieltsOverall([6, 6, 7, 7]), 6.5); // 6.5
  assert.equal(ieltsOverall([6, 7, 7, 7]), 7); // 6.75
  assert.equal(ieltsOverall([5, 5, 5, 6]), 5.5); // 5.25
});

test("CEFR level cut-offs", () => {
  assert.equal(cefrLevel(75), "C1");
  assert.equal(cefrLevel(65), "C1");
  assert.equal(cefrLevel(64), "B2");
  assert.equal(cefrLevel(51), "B2");
  assert.equal(cefrLevel(50), "B1");
  assert.equal(cefrLevel(38), "B1");
  assert.equal(cefrLevel(37), "Below B1");
  assert.equal(cefrLevel(-5), "Below B1");
  assert.equal(cefrLevel(99), "C1");
});

test("CEFR overall is the rounded mean", () => {
  assert.equal(cefrOverall([50, 52, 55, 48]), 51);
});

test("IELTS to CEFR mapping", () => {
  assert.equal(ieltsToCefr(7), "C1");
  assert.equal(ieltsToCefr(6), "B2");
  assert.equal(ieltsToCefr(4.5), "B1");
});

test("answer metrics", () => {
  assert.deepEqual(answerMetrics("I live in Tashkent with my family", 6), {
    wordCount: 7,
    speakingSeconds: 6,
    wordsPerMinute: 70,
  });
  assert.equal(answerMetrics("   ", 10).wordCount, 0);
});
