import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { DriveApiError } from "@/lib/drive";
import { ReauthRequiredError } from "@/lib/auth/errors";
import type { TokenProvider } from "@/lib/auth/types";
import type { DailyRecord, MonthlyHabitFile } from "@/lib/schema";

const { readMonthlyHabitFile, writeMonthlyHabitFile } = vi.hoisted(() => ({
  readMonthlyHabitFile: vi.fn(),
  writeMonthlyHabitFile: vi.fn(),
}));

vi.mock("@/lib/drive", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/drive")>();
  return {
    ...actual,
    readMonthlyHabitFile,
    writeMonthlyHabitFile,
  };
});

const { syncDailyRecord } = await import("./dailyRecordSync");

const tokenProvider: TokenProvider = vi.fn().mockResolvedValue("token-abc");

function record(date: string, overrides: Partial<DailyRecord> = {}): DailyRecord {
  return {
    date,
    exercise: { done: false },
    study: { done: false },
    side_business: { done: false },
    life_rhythm: { done: false },
    nutrition: { logged: false },
    ...overrides,
  };
}

beforeEach(() => {
  readMonthlyHabitFile.mockReset();
  writeMonthlyHabitFile.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("syncDailyRecord: 読み込み→マージ→書き込み", () => {
  it("既存レコードがない日付にupdaterを適用し、配列に新規追加して書き込む", async () => {
    readMonthlyHabitFile.mockResolvedValue([]);
    writeMonthlyHabitFile.mockResolvedValue(undefined);

    const updater = vi.fn((current: DailyRecord | undefined) => {
      expect(current).toBeUndefined();
      return record("2026-08-16", { exercise: { done: true } });
    });

    await syncDailyRecord(tokenProvider, "2026-08", "2026-08-16", updater);

    expect(writeMonthlyHabitFile).toHaveBeenCalledTimes(1);
    const [, yearMonth, records] = writeMonthlyHabitFile.mock.calls[0];
    expect(yearMonth).toBe("2026-08");
    expect(records).toEqual([record("2026-08-16", { exercise: { done: true } })]);
  });

  it("既存レコードにupdaterを適用してマージし、他の日付のレコードは変更しない", async () => {
    const other = record("2026-08-01", { study: { done: true } });
    const existing = record("2026-08-16", { exercise: { done: false } });
    readMonthlyHabitFile.mockResolvedValue([other, existing]);
    writeMonthlyHabitFile.mockResolvedValue(undefined);

    const updater = (current: DailyRecord | undefined): DailyRecord => {
      expect(current).toEqual(existing);
      return record("2026-08-16", { exercise: { done: true } });
    };

    await syncDailyRecord(tokenProvider, "2026-08", "2026-08-16", updater);

    const [, , records] = writeMonthlyHabitFile.mock.calls[0];
    expect(records).toEqual([other, record("2026-08-16", { exercise: { done: true } })]);
  });
});

describe("syncDailyRecord: リトライ対象エラーでの全体再実行", () => {
  it("readMonthlyHabitFileが429で失敗した場合、read+write全体がリトライされる", async () => {
    vi.useFakeTimers();
    const rateLimitError = new DriveApiError("Too Many Requests", 429);
    readMonthlyHabitFile.mockRejectedValueOnce(rateLimitError).mockResolvedValueOnce([]);
    writeMonthlyHabitFile.mockResolvedValue(undefined);

    const promise = syncDailyRecord(tokenProvider, "2026-08", "2026-08-16", () =>
      record("2026-08-16", { exercise: { done: true } })
    );
    promise.catch(() => {});

    await vi.advanceTimersByTimeAsync(1000);
    await promise;

    expect(readMonthlyHabitFile).toHaveBeenCalledTimes(2);
    expect(writeMonthlyHabitFile).toHaveBeenCalledTimes(1);
  });

  it("writeMonthlyHabitFileが500で失敗した場合もリトライされ、最終的に成功する", async () => {
    vi.useFakeTimers();
    const serverError = new DriveApiError("Internal Server Error", 500);
    readMonthlyHabitFile.mockResolvedValue([]);
    writeMonthlyHabitFile.mockRejectedValueOnce(serverError).mockResolvedValueOnce(undefined);

    const promise = syncDailyRecord(tokenProvider, "2026-08", "2026-08-16", () =>
      record("2026-08-16", { exercise: { done: true } })
    );
    promise.catch(() => {});

    await vi.advanceTimersByTimeAsync(1000);
    await promise;

    expect(readMonthlyHabitFile).toHaveBeenCalledTimes(2);
    expect(writeMonthlyHabitFile).toHaveBeenCalledTimes(2);
  });

  it("【最重要】書き込み失敗→リトライまでの間にDrive側で別の変更が入っていた場合、古いスナップショットを再送せず再読み込みした最新状態にupdaterを再適用する", async () => {
    vi.useFakeTimers();

    // 1回目の読み込み: study/exerciseともに未記録
    const staleRecords: MonthlyHabitFile = [record("2026-08-16")];
    // Drive側で別クライアント（例:別タブ）がstudyを完了させた後の状態
    const externallyUpdatedRecords: MonthlyHabitFile = [
      record("2026-08-16", { study: { done: true } }),
    ];

    readMonthlyHabitFile
      .mockResolvedValueOnce(staleRecords)
      .mockResolvedValueOnce(externallyUpdatedRecords);

    const serverError = new DriveApiError("Internal Server Error", 500);
    writeMonthlyHabitFile.mockRejectedValueOnce(serverError).mockResolvedValueOnce(undefined);

    // このupdaterはexerciseだけを変更し、currentの他フィールドはそのまま引き継ぐ
    const updater = (current: DailyRecord | undefined): DailyRecord => ({
      ...(current ?? record("2026-08-16")),
      exercise: { done: true },
    });

    const promise = syncDailyRecord(tokenProvider, "2026-08", "2026-08-16", updater);
    promise.catch(() => {});

    await vi.advanceTimersByTimeAsync(1000);
    await promise;

    expect(readMonthlyHabitFile).toHaveBeenCalledTimes(2);
    expect(writeMonthlyHabitFile).toHaveBeenCalledTimes(2);

    const firstWriteRecords = writeMonthlyHabitFile.mock.calls[0][2] as MonthlyHabitFile;
    expect(firstWriteRecords[0].study.done).toBe(false);
    expect(firstWriteRecords[0].exercise.done).toBe(true);

    const secondWriteRecords = writeMonthlyHabitFile.mock.calls[1][2] as MonthlyHabitFile;
    // 古いスナップショット（staleRecords）を再送していたらstudy.doneはfalseに戻ってしまうはず
    expect(secondWriteRecords[0].study.done).toBe(true);
    expect(secondWriteRecords[0].exercise.done).toBe(true);
  });
});

describe("syncDailyRecord: リトライ対象外エラーは即座に伝播する", () => {
  it("ReauthRequiredErrorはリトライされず、読み込み・書き込みとも1回だけで即座に伝播する", async () => {
    readMonthlyHabitFile.mockResolvedValue([]);
    writeMonthlyHabitFile.mockRejectedValue(new ReauthRequiredError());

    await expect(
      syncDailyRecord(tokenProvider, "2026-08", "2026-08-16", () => record("2026-08-16"))
    ).rejects.toThrow(ReauthRequiredError);

    expect(readMonthlyHabitFile).toHaveBeenCalledTimes(1);
    expect(writeMonthlyHabitFile).toHaveBeenCalledTimes(1);
  });

  it("400（バリデーションエラー相当）はリトライされず即座に伝播する", async () => {
    readMonthlyHabitFile.mockResolvedValue([]);
    writeMonthlyHabitFile.mockRejectedValue(new DriveApiError("Bad Request", 400));

    await expect(
      syncDailyRecord(tokenProvider, "2026-08", "2026-08-16", () => record("2026-08-16"))
    ).rejects.toThrow(DriveApiError);

    expect(writeMonthlyHabitFile).toHaveBeenCalledTimes(1);
  });
});
