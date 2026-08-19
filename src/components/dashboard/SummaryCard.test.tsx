import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { SummaryCard } from "./SummaryCard";
import { MOCK_MONTHLY_SUMMARY, MOCK_WEEKLY_SUMMARY } from "@/lib/mock/dashboardData";

afterEach(() => {
  cleanup();
});

describe("SummaryCard", () => {
  it("週次・月次のサマリー文を表示する", () => {
    render(<SummaryCard />);

    expect(screen.getByText("サマリー")).toBeInTheDocument();
    expect(screen.getByText(MOCK_WEEKLY_SUMMARY)).toBeInTheDocument();
    expect(screen.getByText(MOCK_MONTHLY_SUMMARY)).toBeInTheDocument();
  });
});
