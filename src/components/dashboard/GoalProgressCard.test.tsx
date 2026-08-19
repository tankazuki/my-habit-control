import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { GoalProgressCard } from "./GoalProgressCard";
import { MOCK_RUNNING_ACTUAL_KM, MOCK_RUNNING_GOAL_KM } from "@/lib/mock/dashboardData";

afterEach(() => {
  cleanup();
});

describe("GoalProgressCard", () => {
  it("実績/目標のkm数と達成率(%)を表示する", () => {
    render(<GoalProgressCard />);

    expect(screen.getByText("走行距離 月間目標")).toBeInTheDocument();
    expect(
      screen.getByText(
        (_, node) => node?.textContent === `${MOCK_RUNNING_ACTUAL_KM} / ${MOCK_RUNNING_GOAL_KM} km`
      )
    ).toBeInTheDocument();

    const expectedPercent = Math.min(
      100,
      Math.round((MOCK_RUNNING_ACTUAL_KM / MOCK_RUNNING_GOAL_KM) * 100)
    );
    expect(screen.getByText(`${expectedPercent}%`)).toBeInTheDocument();
  });

  it("進捗バーにアクセシブルなラベルが設定されている", () => {
    render(<GoalProgressCard />);
    expect(screen.getByLabelText("走行距離の月間目標達成率")).toBeInTheDocument();
  });
});
