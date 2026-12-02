import { describe, expect, it } from "vitest";
import { parseStepParam, urlWithStep } from "@/lib/quiz-step";

describe("parseStepParam (?step= mirror)", () => {
  it("accepts integers inside 0..4", () => {
    expect(parseStepParam("0", 4)).toBe(0);
    expect(parseStepParam("3", 4)).toBe(3);
    expect(parseStepParam("4", 4)).toBe(4);
    expect(parseStepParam(" 2 ", 4)).toBe(2);
  });

  it("rejects absent, empty, out-of-range and non-integer values", () => {
    expect(parseStepParam(null, 4)).toBeNull();
    expect(parseStepParam("", 4)).toBeNull();
    expect(parseStepParam("5", 4)).toBeNull();
    expect(parseStepParam("-1", 4)).toBeNull();
    expect(parseStepParam("2.5", 4)).toBeNull();
    expect(parseStepParam("abc", 4)).toBeNull();
  });
});

describe("urlWithStep (?step= mirror URL)", () => {
  it("sets step and preserves every other param", () => {
    expect(urlWithStep("https://specwise.test/quiz?s=abc&step=1", 3)).toBe(
      "https://specwise.test/quiz?s=abc&step=3",
    );
  });

  it("removes step at 0 and leaves other params intact", () => {
    expect(urlWithStep("https://specwise.test/quiz?s=abc&step=2", 0)).toBe(
      "https://specwise.test/quiz?s=abc",
    );
  });
});
