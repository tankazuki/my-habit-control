import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { HeatmapCalendar } from "./HeatmapCalendar";

afterEach(() => {
  cleanup();
});

describe("HeatmapCalendar", () => {
  it("日数分のマスを描画し、titleに日付と記録有無を表示する", () => {
    const days = [
      { date: "2026-08-17", done: true },
      { date: "2026-08-18", done: false },
      { date: "2026-08-19", done: true },
    ];

    const { container } = render(<HeatmapCalendar categoryId="exercise" days={days} />);

    const cells = container.querySelectorAll("[title]");
    expect(cells).toHaveLength(3);
    expect(cells[0]).toHaveAttribute("title", "2026-08-17: 記録あり");
    expect(cells[1]).toHaveAttribute("title", "2026-08-18: 記録なし");
    expect(cells[2]).toHaveAttribute("title", "2026-08-19: 記録あり");
  });

  it("記録なしの日はカテゴリ配色ではなくbg-mutedになる", () => {
    const { container } = render(
      <HeatmapCalendar categoryId="exercise" days={[{ date: "2026-08-19", done: false }]} />
    );

    const cell = container.querySelector("[title]");
    expect(cell).toHaveClass("bg-muted");
    expect(cell).not.toHaveClass("bg-category-exercise");
  });

  it("記録ありの日はカテゴリ配色クラスが付く", () => {
    const { container } = render(
      <HeatmapCalendar categoryId="exercise" days={[{ date: "2026-08-19", done: true }]} />
    );

    const cell = container.querySelector("[title]");
    expect(cell).toHaveClass("bg-category-exercise");
  });

  it("0日分（空配列）でもクラッシュしない", () => {
    const { container } = render(<HeatmapCalendar categoryId="exercise" days={[]} />);
    expect(container.querySelectorAll("[title]")).toHaveLength(0);
  });
});
