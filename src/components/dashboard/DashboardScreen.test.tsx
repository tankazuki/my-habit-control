import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { DashboardScreen } from "./DashboardScreen";
import { CATEGORIES } from "@/lib/categories";

afterEach(() => {
  cleanup();
});

describe("DashboardScreen", () => {
  it("クラッシュせずレンダリングされ、主要セクションと全カテゴリのヒートマップ見出しを表示する", () => {
    render(<DashboardScreen />);

    expect(screen.getByText("ダッシュボード")).toBeInTheDocument();
    expect(screen.getByText("ストリーク")).toBeInTheDocument();
    expect(screen.getByText("走行距離 月間目標")).toBeInTheDocument();
    expect(screen.getByText("カテゴリ別ヒートマップ（直近35日）")).toBeInTheDocument();
    expect(screen.getByText("食事・栄養（PFC）")).toBeInTheDocument();
    expect(screen.getByText("サマリー")).toBeInTheDocument();

    for (const category of CATEGORIES) {
      // StreakSummaryGridとヒートマップカードの両方に同じラベルが出るため複数一致を許容する
      expect(screen.getAllByText(category.label).length).toBeGreaterThan(0);
    }
  });
});
