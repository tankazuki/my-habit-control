import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ExerciseCard } from "./ExerciseCard";
import type { ExerciseRecord } from "@/lib/schema";

afterEach(() => {
  cleanup();
});

function renderCard(
  record: ExerciseRecord,
  overrides?: Partial<{ streak: number; onToggleDone: () => void; onSaveValues: (v: unknown) => void }>
) {
  const onToggleDone = overrides?.onToggleDone ?? vi.fn();
  const onSaveValues = overrides?.onSaveValues ?? vi.fn();
  const streak = overrides?.streak ?? 12;
  render(
    <ExerciseCard record={record} streak={streak} onToggleDone={onToggleDone} onSaveValues={onSaveValues} />
  );
  return { onToggleDone, onSaveValues };
}

describe("ExerciseCard: 済/未トグル", () => {
  it("done=falseのときトグルボタンのaria-pressedはfalse", () => {
    renderCard({ done: false });
    expect(screen.getByRole("button", { name: "運動 済/未を切り替え" })).toHaveAttribute(
      "aria-pressed",
      "false"
    );
  });

  it("done=trueのときトグルボタンのaria-pressedはtrue", () => {
    renderCard({ done: true });
    expect(screen.getByRole("button", { name: "運動 済/未を切り替え" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("トグルボタンをタップするとonToggleDoneが1回呼ばれる", async () => {
    const user = userEvent.setup();
    const { onToggleDone, onSaveValues } = renderCard({ done: false });
    await user.click(screen.getByRole("button", { name: "運動 済/未を切り替え" }));
    expect(onToggleDone).toHaveBeenCalledTimes(1);
    expect(onSaveValues).not.toHaveBeenCalled();
  });
});

describe("ExerciseCard: 編集ボタンとトグルボタンの誤タップ防止", () => {
  it("編集(鉛筆)ボタンをタップしてもonToggleDoneは呼ばれない（ダイアログが開くのみ）", async () => {
    const user = userEvent.setup();
    const { onToggleDone } = renderCard({ done: false });

    await user.click(screen.getByRole("button", { name: "運動の数値を入力" }));

    expect(onToggleDone).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("編集ボタンとトグルボタンは別要素として独立しており、互いのハンドラを共有しない", () => {
    renderCard({ done: false });
    const editButton = screen.getByRole("button", { name: "運動の数値を入力" });
    const toggleButton = screen.getByRole("button", { name: "運動 済/未を切り替え" });
    expect(editButton).not.toBe(toggleButton);
  });
});

describe("ExerciseCard: 数値入力ダイアログの保存", () => {
  it("走行距離・消費カロリーを入力して保存すると数値としてonSaveValuesに渡り、ダイアログが閉じる", async () => {
    const user = userEvent.setup();
    const { onSaveValues } = renderCard({ done: false });

    await user.click(screen.getByRole("button", { name: "運動の数値を入力" }));
    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText("走行距離 (km)"), "5.2");
    await user.type(within(dialog).getByLabelText("消費カロリー (kcal)"), "300");
    await user.click(within(dialog).getByRole("button", { name: "保存" }));

    expect(onSaveValues).toHaveBeenCalledWith({
      running_distance_km: 5.2,
      calories_burned: 300,
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("数値未入力のまま保存するとundefinedとしてonSaveValuesに渡る", async () => {
    const user = userEvent.setup();
    const { onSaveValues } = renderCard({ done: false });

    await user.click(screen.getByRole("button", { name: "運動の数値を入力" }));
    await user.click(screen.getByRole("button", { name: "保存" }));

    expect(onSaveValues).toHaveBeenCalledWith({
      running_distance_km: undefined,
      calories_burned: undefined,
    });
  });

  it("ダイアログを開くと既存の値がinputに反映される", async () => {
    const user = userEvent.setup();
    renderCard({ done: true, running_distance_km: 8, calories_burned: 450 });

    await user.click(screen.getByRole("button", { name: "運動の数値を入力" }));

    expect(screen.getByLabelText("走行距離 (km)")).toHaveValue(8);
    expect(screen.getByLabelText("消費カロリー (kcal)")).toHaveValue(450);
  });

  it("非数値文字は入力欄に反映されない", async () => {
    const user = userEvent.setup();
    renderCard({ done: false });

    await user.click(screen.getByRole("button", { name: "運動の数値を入力" }));
    const distanceInput = screen.getByLabelText("走行距離 (km)") as HTMLInputElement;
    await user.type(distanceInput, "abc");

    expect(distanceInput.value).toBe("");
  });

  // reviewer判断によりtodo化: 現状の実装ではmin={0}はHTML上のヒントに留まり、実値のクランプ/
  // バリデーションは行われないため負数がそのままonSaveValuesへ渡ってしまう。Phase 2で
  // src/lib/schema.ts のZodバリデーション（exerciseRecordSchemaのmin(0)制約）を保存経路に
  // 接続した後、下記の元テスト本体を復活させ「負数は保存されない/エラーになる」ことを検証する。
  // it.todoは説明文のみ許容（実装関数を渡すとvitestがエラーになる）なため、
  // 元のテスト本体は削除せずコメントとして残す。
  //
  // it("負数を入力すると（min=0のHTML属性はあるが）そのままonSaveValuesへ渡ってしまう", async () => {
  //   const user = userEvent.setup();
  //   const { onSaveValues } = renderCard({ done: false });
  //
  //   await user.click(screen.getByRole("button", { name: "運動の数値を入力" }));
  //   await user.type(screen.getByLabelText("走行距離 (km)"), "-5");
  //   await user.click(screen.getByRole("button", { name: "保存" }));
  //
  //   expect(onSaveValues).toHaveBeenCalledWith(
  //     expect.objectContaining({ running_distance_km: -5 })
  //   );
  // });
  it.todo("負数を入力すると（min=0のHTML属性はあるが）そのままonSaveValuesへ渡ってしまう");
});

describe("ExerciseCard: 表示のフォールバック", () => {
  it("値が両方未設定のときは数値行自体を表示しない", () => {
    renderCard({ done: false });
    expect(screen.queryByText(/km/)).not.toBeInTheDocument();
    expect(screen.queryByText(/kcal/)).not.toBeInTheDocument();
  });

  it("距離のみ設定されている場合、カロリー側は「-」表示になる", () => {
    renderCard({ done: true, running_distance_km: 5 });
    expect(screen.getByText((_, node) => node?.textContent === "5km / -")).toBeInTheDocument();
  });

  it("カロリーのみ設定されている場合、距離側は「-」表示になる", () => {
    renderCard({ done: true, calories_burned: 300 });
    expect(screen.getByText((_, node) => node?.textContent === "- / 300kcal")).toBeInTheDocument();
  });
});
