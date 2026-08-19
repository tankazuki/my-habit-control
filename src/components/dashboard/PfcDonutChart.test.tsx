import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { PfcDonutChart } from "./PfcDonutChart";
import { MOCK_TODAY_PFC } from "@/lib/mock/dashboardData";

afterEach(() => {
  cleanup();
});

describe("PfcDonutChart", () => {
  it("タイトル・PFC凡例・摂取カロリーを表示する（クラッシュしない）", () => {
    render(<PfcDonutChart />);

    expect(screen.getByText("今日のPFC内訳")).toBeInTheDocument();
    expect(screen.getByText("たんぱく質")).toBeInTheDocument();
    expect(screen.getByText("脂質")).toBeInTheDocument();
    expect(screen.getByText("炭水化物")).toBeInTheDocument();
    expect(screen.getByText(`${MOCK_TODAY_PFC.protein_g}g`)).toBeInTheDocument();
    expect(screen.getByText(`${MOCK_TODAY_PFC.fat_g}g`)).toBeInTheDocument();
    expect(screen.getByText(`${MOCK_TODAY_PFC.carb_g}g`)).toBeInTheDocument();
    expect(
      screen.getByText(`摂取カロリー ${MOCK_TODAY_PFC.calories_intake}kcal`)
    ).toBeInTheDocument();
  });
});
