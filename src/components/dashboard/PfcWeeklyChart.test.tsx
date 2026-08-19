import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { PfcWeeklyChart } from "./PfcWeeklyChart";

afterEach(() => {
  cleanup();
});

describe("PfcWeeklyChart", () => {
  it("タイトルを表示し、クラッシュせずレンダリングされる", () => {
    render(<PfcWeeklyChart />);
    expect(screen.getByText("週間PFC推移")).toBeInTheDocument();
  });
});
