import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { render, screen, cleanup, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthProvider } from "@/lib/auth/AuthContext";
import { RecordScreen } from "./RecordScreen";
import { MISSING_CLIENT_ID_MESSAGE } from "@/lib/auth/reducer";

/**
 * RecordScreenはLoginStatusを末尾に描画するため、AuthProviderでラップする必要がある。
 * GISの実連携は深入りせず、既存のLoginStatus.test.tsxと同じ方針でスモーク確認する。
 */
function renderScreen() {
  return render(
    <AuthProvider>
      <RecordScreen />
    </AuthProvider>
  );
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_GOOGLE_CLIENT_ID", "");
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe("RecordScreen: 全体のレンダリングとLoginStatusの配置", () => {
  it("クラッシュせずにレンダリングされ、末尾にLoginStatus（アカウント欄）が表示される", () => {
    renderScreen();

    expect(screen.getByText("今日の記録")).toBeInTheDocument();
    expect(screen.getByText("アカウント")).toBeInTheDocument();
    // NEXT_PUBLIC_GOOGLE_CLIENT_ID未設定時はmisconfiguredメッセージが表示される
    expect(screen.getByText(MISSING_CLIENT_ID_MESSAGE)).toBeInTheDocument();
  });

  it("5カテゴリすべてのカードが表示される", () => {
    renderScreen();

    expect(screen.getByText("運動・フィットネス")).toBeInTheDocument();
    expect(screen.getByText("資格学習")).toBeInTheDocument();
    expect(screen.getByText("ブログ・副業")).toBeInTheDocument();
    expect(screen.getByText("生活リズム・メンタル")).toBeInTheDocument();
    expect(screen.getByText("食事・栄養")).toBeInTheDocument();
  });
});

describe("RecordScreen: タップ済/未トグルの状態管理", () => {
  it("初期状態はINITIAL_TODAY_RECORDに従う（study/life_rhythmはdone、exercise/side_businessは未）", () => {
    renderScreen();

    expect(screen.getByRole("button", { name: /^資格学習/ })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByRole("button", { name: /^生活リズム・メンタル/ })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByRole("button", { name: /^ブログ・副業/ })).toHaveAttribute(
      "aria-pressed",
      "false"
    );
    expect(screen.getByRole("button", { name: "運動 済/未を切り替え" })).toHaveAttribute(
      "aria-pressed",
      "false"
    );
  });

  it("資格学習カードをタップすると済/未がトグルされる", async () => {
    const user = userEvent.setup();
    renderScreen();

    const studyCard = screen.getByRole("button", { name: /^資格学習/ });
    expect(studyCard).toHaveAttribute("aria-pressed", "true");

    await user.click(studyCard);
    expect(studyCard).toHaveAttribute("aria-pressed", "false");

    await user.click(studyCard);
    expect(studyCard).toHaveAttribute("aria-pressed", "true");
  });

  it("運動カードのトグルボタンをタップしても他カテゴリの状態は変化しない", async () => {
    const user = userEvent.setup();
    renderScreen();

    await user.click(screen.getByRole("button", { name: "運動 済/未を切り替え" }));

    expect(screen.getByRole("button", { name: "運動 済/未を切り替え" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByRole("button", { name: /^資格学習/ })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByRole("button", { name: /^ブログ・副業/ })).toHaveAttribute(
      "aria-pressed",
      "false"
    );
  });

  it("食事・栄養を記録すると記録済み表示に切り替わり、ストリーク判定に関わるloggedがtrueになる（PFC欠損があっても表示に反映される）", async () => {
    const user = userEvent.setup();
    renderScreen();

    expect(screen.getByText("記録する")).toBeInTheDocument();

    await user.click(screen.getByText("記録する"));
    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText("摂取カロリー (kcal)"), "1600");
    // P/F/Cは未入力のまま保存する
    await user.click(within(dialog).getByRole("button", { name: "保存" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText("編集")).toBeInTheDocument();
    expect(
      screen.getByText((_, node) => node?.textContent === "1600kcal / P- F- C-")
    ).toBeInTheDocument();
  });

  it("食事・栄養の全項目を未入力のまま保存すると、記録済み扱いにならない（logged: falseのまま維持される）", async () => {
    const user = userEvent.setup();
    renderScreen();

    expect(screen.getByText("記録する")).toBeInTheDocument();

    await user.click(screen.getByText("記録する"));
    const dialog = screen.getByRole("dialog");
    // 摂取カロリー・P・F・Cのいずれも入力せずに保存する
    await user.click(within(dialog).getByRole("button", { name: "保存" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    // logged: falseのままなので、依然として「記録する」ボタンラベルのまま
    expect(screen.getByText("記録する")).toBeInTheDocument();
    expect(screen.queryByText("編集")).not.toBeInTheDocument();
  });
});

describe("RecordScreen: computeNutritionLogged境界値（摂取カロリー・P・F・Cのいずれか1つでも入力があればlogged=true）", () => {
  it("P（たんぱく質）のみ入力すると記録済み扱いになる", async () => {
    const user = userEvent.setup();
    renderScreen();

    await user.click(screen.getByText("記録する"));
    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText("P (g)"), "20");
    await user.click(within(dialog).getByRole("button", { name: "保存" }));

    expect(screen.getByText("編集")).toBeInTheDocument();
    expect(
      screen.getByText((_, node) => node?.textContent === "-kcal / P20 F- C-")
    ).toBeInTheDocument();
  });

  it("F（脂質）のみ入力すると記録済み扱いになる", async () => {
    const user = userEvent.setup();
    renderScreen();

    await user.click(screen.getByText("記録する"));
    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText("F (g)"), "8");
    await user.click(within(dialog).getByRole("button", { name: "保存" }));

    expect(screen.getByText("編集")).toBeInTheDocument();
  });

  it("C（炭水化物）のみ入力すると記録済み扱いになる", async () => {
    const user = userEvent.setup();
    renderScreen();

    await user.click(screen.getByText("記録する"));
    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText("C (g)"), "30");
    await user.click(within(dialog).getByRole("button", { name: "保存" }));

    expect(screen.getByText("編集")).toBeInTheDocument();
  });

  it("摂取カロリーに明示的に0を入力すると記録済み扱いになる（0は『入力あり』として扱われる）", async () => {
    const user = userEvent.setup();
    renderScreen();

    await user.click(screen.getByText("記録する"));
    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText("摂取カロリー (kcal)"), "0");
    await user.click(within(dialog).getByRole("button", { name: "保存" }));

    // 0kcalと明示的に記録した場合、undefined（未入力）とは区別されlogged=trueになる
    expect(screen.getByText("編集")).toBeInTheDocument();
    expect(
      screen.getByText((_, node) => node?.textContent === "0kcal / P- F- C-")
    ).toBeInTheDocument();
  });

  it("Pに明示的に0を入力すると記録済み扱いになる", async () => {
    const user = userEvent.setup();
    renderScreen();

    await user.click(screen.getByText("記録する"));
    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText("P (g)"), "0");
    await user.click(within(dialog).getByRole("button", { name: "保存" }));

    expect(screen.getByText("編集")).toBeInTheDocument();
    expect(
      screen.getByText((_, node) => node?.textContent === "-kcal / P0 F- C-")
    ).toBeInTheDocument();
  });

  it("一度記録済み（logged=true）にした後、再度全項目を空にして保存するとlogged=falseに戻る", async () => {
    const user = userEvent.setup();
    renderScreen();

    // 1回目: カロリーのみ入力してlogged=trueにする
    await user.click(screen.getByText("記録する"));
    await user.type(screen.getByLabelText("摂取カロリー (kcal)"), "1500");
    await user.click(screen.getByRole("button", { name: "保存" }));
    expect(screen.getByText("編集")).toBeInTheDocument();

    // 2回目: ダイアログを開き、全項目をクリアして保存する
    await user.click(screen.getByText("編集"));
    const dialog = screen.getByRole("dialog");
    const caloriesInput = within(dialog).getByLabelText("摂取カロリー (kcal)");
    await user.clear(caloriesInput);
    await user.click(within(dialog).getByRole("button", { name: "保存" }));

    expect(screen.getByText("記録する")).toBeInTheDocument();
    expect(screen.queryByText("編集")).not.toBeInTheDocument();
  });
});
