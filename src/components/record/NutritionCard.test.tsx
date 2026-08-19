import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NutritionCard } from "./NutritionCard";
import type { NutritionRecord } from "@/lib/schema";

afterEach(() => {
  cleanup();
});

function renderCard(record: NutritionRecord, streak = 8, onSave = vi.fn()) {
  render(<NutritionCard record={record} streak={streak} onSave={onSave} />);
  return { onSave };
}

describe("NutritionCard: 未記録/記録済みの表示", () => {
  it("logged=falseのとき「記録する」ボタンラベルで、数値行は表示されない", () => {
    renderCard({ logged: false });
    expect(screen.getByText("記録する")).toBeInTheDocument();
    expect(screen.queryByText(/kcal/)).not.toBeInTheDocument();
  });

  it("logged=trueのとき「編集」ボタンラベルで、PFCと摂取カロリーが表示される", () => {
    renderCard({ logged: true, calories_intake: 1850, protein_g: 110, fat_g: 55, carb_g: 210 });
    expect(screen.getByText("編集")).toBeInTheDocument();
    expect(
      screen.getByText((_, node) => node?.textContent === "1850kcal / P110 F55 C210")
    ).toBeInTheDocument();
  });

  it("logged=trueだが数値が一部欠損している場合は「-」にフォールバックする（ストリークはloggedのみで継続扱い）", () => {
    renderCard({ logged: true, calories_intake: 1200 });
    expect(
      screen.getByText((_, node) => node?.textContent === "1200kcal / P- F- C-")
    ).toBeInTheDocument();
  });

  it("ストリークバッジを表示する", () => {
    renderCard({ logged: false }, 8);
    expect(screen.getByText("🔥8日")).toBeInTheDocument();
  });
});

describe("NutritionCard: ダイアログの開閉と保存", () => {
  it("カードをタップするとダイアログが開く", async () => {
    const user = userEvent.setup();
    renderCard({ logged: false });

    await user.click(screen.getByText("記録する"));

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("食事・栄養の記録")).toBeInTheDocument();
  });

  it("既存の値がある場合、ダイアログを開くとinputに反映される", async () => {
    const user = userEvent.setup();
    renderCard({ logged: true, calories_intake: 1850, protein_g: 110, fat_g: 55, carb_g: 210 });

    await user.click(screen.getByText("編集"));

    expect(screen.getByLabelText("摂取カロリー (kcal)")).toHaveValue(1850);
    expect(screen.getByLabelText("P (g)")).toHaveValue(110);
    expect(screen.getByLabelText("F (g)")).toHaveValue(55);
    expect(screen.getByLabelText("C (g)")).toHaveValue(210);
  });

  it("全項目を入力して保存すると数値としてonSaveに渡り、ダイアログが閉じる", async () => {
    const user = userEvent.setup();
    const { onSave } = renderCard({ logged: false });

    await user.click(screen.getByText("記録する"));
    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText("摂取カロリー (kcal)"), "1800");
    await user.type(within(dialog).getByLabelText("P (g)"), "100");
    await user.type(within(dialog).getByLabelText("F (g)"), "50");
    await user.type(within(dialog).getByLabelText("C (g)"), "220");
    await user.click(within(dialog).getByRole("button", { name: "保存" }));

    expect(onSave).toHaveBeenCalledWith({
      calories_intake: 1800,
      protein_g: 100,
      fat_g: 50,
      carb_g: 220,
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("PFCが一部未入力のまま保存すると、その項目はundefinedとしてonSaveに渡る（logged自体はtrueにできる）", async () => {
    const user = userEvent.setup();
    const { onSave } = renderCard({ logged: false });

    await user.click(screen.getByText("記録する"));
    await user.type(screen.getByLabelText("摂取カロリー (kcal)"), "1500");
    // P/F/Cは未入力のまま保存
    await user.click(screen.getByRole("button", { name: "保存" }));

    expect(onSave).toHaveBeenCalledWith({
      calories_intake: 1500,
      protein_g: undefined,
      fat_g: undefined,
      carb_g: undefined,
    });
  });

  it("すべて未入力のまま保存するとonSaveにすべてundefinedで渡る（logged判定はNutritionCardの責務外）", async () => {
    // NutritionCardのonSaveは値のみ（Omit<NutritionRecord, "logged">）を渡す契約であり、
    // 「全項目未入力ならlogged: falseにする」判定は呼び出し側（RecordScreen）の責務。
    // その判定自体の検証は RecordScreen.test.tsx で行う（このテストは payload の形のみを保証する）。
    const user = userEvent.setup();
    const { onSave } = renderCard({ logged: false });

    await user.click(screen.getByText("記録する"));
    await user.click(screen.getByRole("button", { name: "保存" }));

    expect(onSave).toHaveBeenCalledWith({
      calories_intake: undefined,
      protein_g: undefined,
      fat_g: undefined,
      carb_g: undefined,
    });
  });

  it("非数値文字は入力欄に反映されない", async () => {
    const user = userEvent.setup();
    renderCard({ logged: false });

    await user.click(screen.getByText("記録する"));
    const caloriesInput = screen.getByLabelText("摂取カロリー (kcal)") as HTMLInputElement;
    await user.type(caloriesInput, "xyz");

    expect(caloriesInput.value).toBe("");
  });

  it("小数を入力できる（P/F/Cはstep=0.1）", async () => {
    const user = userEvent.setup();
    const { onSave } = renderCard({ logged: false });

    await user.click(screen.getByText("記録する"));
    await user.type(screen.getByLabelText("P (g)"), "12.5");
    await user.click(screen.getByRole("button", { name: "保存" }));

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ protein_g: 12.5 })
    );
  });
});
