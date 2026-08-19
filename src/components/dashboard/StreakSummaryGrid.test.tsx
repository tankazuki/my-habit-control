import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { StreakSummaryGrid } from "./StreakSummaryGrid";
import { MOCK_STREAKS } from "@/lib/mock/streaks";
import { CATEGORIES } from "@/lib/categories";

afterEach(() => {
  cleanup();
});

describe("StreakSummaryGrid", () => {
  it("全カテゴリのラベルとストリーク日数を表示する", () => {
    render(<StreakSummaryGrid />);

    for (const category of CATEGORIES) {
      expect(screen.getByText(category.label)).toBeInTheDocument();
      expect(screen.getByText(String(MOCK_STREAKS[category.id]))).toBeInTheDocument();
    }
  });
});
