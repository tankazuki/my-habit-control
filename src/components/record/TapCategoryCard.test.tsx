import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TapCategoryCard } from "./TapCategoryCard";

afterEach(() => {
  cleanup();
});

describe("TapCategoryCard", () => {
  it("カテゴリ名とストリーク日数を表示する", () => {
    render(
      <TapCategoryCard categoryId="study" done={false} streak={5} onToggle={() => {}} />
    );

    expect(screen.getByText("資格学習")).toBeInTheDocument();
    expect(screen.getByText("🔥5日")).toBeInTheDocument();
  });

  it("done=falseのときaria-pressed=falseになる", () => {
    render(
      <TapCategoryCard categoryId="study" done={false} streak={5} onToggle={() => {}} />
    );

    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "false");
  });

  it("done=trueのときaria-pressed=trueになる", () => {
    render(
      <TapCategoryCard categoryId="study" done={true} streak={5} onToggle={() => {}} />
    );

    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "true");
  });

  it("カード全体をタップするとonToggleが1回呼ばれる", async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    render(
      <TapCategoryCard categoryId="side_business" done={false} streak={3} onToggle={onToggle} />
    );

    await user.click(screen.getByRole("button"));

    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it("categoryIdごとに正しいラベルを表示する（life_rhythm）", () => {
    render(
      <TapCategoryCard categoryId="life_rhythm" done={false} streak={21} onToggle={() => {}} />
    );

    expect(screen.getByText("生活リズム・メンタル")).toBeInTheDocument();
    expect(screen.getByText("🔥21日")).toBeInTheDocument();
  });
});
