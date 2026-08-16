import { describe, it, expect } from "vitest";
import { CATEGORIES, CATEGORY_MAP, getCategory, type CategoryId } from "./categories";

describe("CATEGORIES", () => {
  it("5カテゴリで構成される", () => {
    expect(CATEGORIES.length).toBe(5);
  });

  it("idに重複がない", () => {
    const ids = CATEGORIES.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("要件定義§2の5カテゴリすべてが存在する", () => {
    const ids = CATEGORIES.map((c) => c.id).sort();
    expect(ids).toEqual(
      ["exercise", "life_rhythm", "nutrition", "side_business", "study"].sort()
    );
  });
});

describe("CATEGORY_MAP / getCategory", () => {
  it("CATEGORIESの全idがCATEGORY_MAPから引ける", () => {
    for (const category of CATEGORIES) {
      expect(CATEGORY_MAP[category.id]).toEqual(category);
    }
  });

  it("CATEGORIESの全idがgetCategoryから引ける", () => {
    for (const category of CATEGORIES) {
      expect(getCategory(category.id)).toEqual(category);
    }
  });

  it("CATEGORY_MAPのキー数とCATEGORIESの件数が一致する", () => {
    expect(Object.keys(CATEGORY_MAP).length).toBe(CATEGORIES.length);
  });
});

describe("recordingMode（要件定義§2準拠）", () => {
  const expected: Record<CategoryId, string> = {
    exercise: "tap_and_value",
    study: "tap",
    side_business: "tap",
    life_rhythm: "tap",
    nutrition: "value",
  };

  it.each(Object.entries(expected))(
    "%s の recordingMode は %s",
    (id, mode) => {
      expect(getCategory(id as CategoryId).recordingMode).toBe(mode);
    }
  );

  it("tap_and_valueはexerciseのみ", () => {
    const matches = CATEGORIES.filter((c) => c.recordingMode === "tap_and_value");
    expect(matches.map((c) => c.id)).toEqual(["exercise"]);
  });

  it("valueはnutritionのみ", () => {
    const matches = CATEGORIES.filter((c) => c.recordingMode === "value");
    expect(matches.map((c) => c.id)).toEqual(["nutrition"]);
  });

  it("tapはstudy/side_business/life_rhythmの3つ", () => {
    const matches = CATEGORIES.filter((c) => c.recordingMode === "tap").map(
      (c) => c.id
    );
    expect(matches.sort()).toEqual(
      ["study", "side_business", "life_rhythm"].sort()
    );
  });
});

describe("color", () => {
  it.each(["cssVar", "value", "bg", "bgSoft", "text", "border", "ring"] as const)(
    "%s が5カテゴリ間で重複していない",
    (key) => {
      const values = CATEGORIES.map((c) => c.color[key]);
      expect(new Set(values).size).toBe(values.length);
    }
  );
});
