import { describe, it, expect, vi } from "vitest";
import { z } from "zod";
import {
  readGoalsFile,
  readMonthlyHabitFile,
  writeGoalsFile,
  writeMonthlyHabitFile,
} from "./habitFiles";
import type { TokenProvider } from "@/lib/auth/types";
import type { DailyRecord, GoalsFile } from "@/lib/schema";

const tokenProvider: TokenProvider = vi.fn().mockResolvedValue("token-abc");

const folderFoundResponse = () =>
  new Response(JSON.stringify({ files: [{ id: "folder-1", name: "habits" }] }), { status: 200 });

const validRecord: DailyRecord = {
  date: "2026-08-16",
  exercise: { done: true, running_distance_km: 5.2, calories_burned: 480 },
  study: { done: true },
  side_business: { done: false },
  life_rhythm: { done: true },
  nutrition: { logged: true, calories_intake: 1850, protein_g: 110, fat_g: 55, carb_g: 210 },
};

const validGoals: GoalsFile = {
  "2026-08": { running_distance_goal_km: 80 },
};

describe("readMonthlyHabitFile", () => {
  it("月次ファイルが存在しない場合は空配列を返す", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(folderFoundResponse())
      .mockResolvedValueOnce(new Response(JSON.stringify({ files: [] }), { status: 200 }));

    const result = await readMonthlyHabitFile(tokenProvider, "2026-08", fetchImpl);

    expect(result).toEqual([]);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("月次ファイル名がyearMonthから正しく組み立てられる（2026-08 -> 2026-08.json）", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(folderFoundResponse())
      .mockResolvedValueOnce(new Response(JSON.stringify({ files: [] }), { status: 200 }));

    await readMonthlyHabitFile(tokenProvider, "2026-08", fetchImpl);

    const [findUrl] = fetchImpl.mock.calls[1];
    expect(String(findUrl)).toContain(encodeURIComponent("name='2026-08.json'"));
  });

  it("ファイルが存在する場合、スキーマ検証込みでパースして返す", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(folderFoundResponse())
      .mockResolvedValueOnce(new Response(JSON.stringify({ files: [{ id: "file-1" }] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify([validRecord]), { status: 200 }));

    const result = await readMonthlyHabitFile(tokenProvider, "2026-08", fetchImpl);

    expect(result).toEqual([validRecord]);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it("不正なJSON文字列が返ってきた場合、パースエラーが伝播する", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(folderFoundResponse())
      .mockResolvedValueOnce(new Response(JSON.stringify({ files: [{ id: "file-1" }] }), { status: 200 }))
      .mockResolvedValueOnce(new Response("{not valid json", { status: 200 }));

    await expect(readMonthlyHabitFile(tokenProvider, "2026-08", fetchImpl)).rejects.toThrow(SyntaxError);
  });

  it("スキーマに適合しないデータの場合、ZodErrorが伝播する", async () => {
    const invalidRecord = { date: "2026-08-16", exercise: { done: "yes" } };
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(folderFoundResponse())
      .mockResolvedValueOnce(new Response(JSON.stringify({ files: [{ id: "file-1" }] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify([invalidRecord]), { status: 200 }));

    await expect(readMonthlyHabitFile(tokenProvider, "2026-08", fetchImpl)).rejects.toThrow(z.ZodError);
  });

  it("同一dateが重複するデータの場合、ZodErrorが伝播する（一意性検証）", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(folderFoundResponse())
      .mockResolvedValueOnce(new Response(JSON.stringify({ files: [{ id: "file-1" }] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify([validRecord, validRecord]), { status: 200 }));

    await expect(readMonthlyHabitFile(tokenProvider, "2026-08", fetchImpl)).rejects.toThrow(z.ZodError);
  });
});

describe("readGoalsFile", () => {
  it("goals.jsonが存在しない場合は空オブジェクトを返す", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(folderFoundResponse())
      .mockResolvedValueOnce(new Response(JSON.stringify({ files: [] }), { status: 200 }));

    const result = await readGoalsFile(tokenProvider, fetchImpl);

    expect(result).toEqual({});
  });

  it("ファイルが存在する場合、スキーマ検証込みでパースして返す", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(folderFoundResponse())
      .mockResolvedValueOnce(new Response(JSON.stringify({ files: [{ id: "goals-1" }] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(validGoals), { status: 200 }));

    const result = await readGoalsFile(tokenProvider, fetchImpl);

    expect(result).toEqual(validGoals);
  });

  it("キーがYYYY-MM形式でない場合、ZodErrorが伝播する", async () => {
    const invalidGoals = { "2026-8": { running_distance_goal_km: 80 } };
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(folderFoundResponse())
      .mockResolvedValueOnce(new Response(JSON.stringify({ files: [{ id: "goals-1" }] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(invalidGoals), { status: 200 }));

    await expect(readGoalsFile(tokenProvider, fetchImpl)).rejects.toThrow(z.ZodError);
  });

  it("目標値が負の場合、ZodErrorが伝播する", async () => {
    const invalidGoals = { "2026-08": { running_distance_goal_km: -1 } };
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(folderFoundResponse())
      .mockResolvedValueOnce(new Response(JSON.stringify({ files: [{ id: "goals-1" }] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(invalidGoals), { status: 200 }));

    await expect(readGoalsFile(tokenProvider, fetchImpl)).rejects.toThrow(z.ZodError);
  });
});

describe("writeMonthlyHabitFile", () => {
  it("ファイルが未存在の場合、multipart POSTで新規作成する", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(folderFoundResponse())
      .mockResolvedValueOnce(new Response(JSON.stringify({ files: [] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: "file-new" }), { status: 200 }));

    await writeMonthlyHabitFile(tokenProvider, "2026-08", [validRecord], fetchImpl);

    expect(fetchImpl).toHaveBeenCalledTimes(3);
    const [createUrl, createInit] = fetchImpl.mock.calls[2];
    expect(String(createUrl)).toContain("uploadType=multipart");
    expect(createInit?.method).toBe("POST");
  });

  it("ファイルが既存の場合、uploadType=mediaのPATCHで更新する", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(folderFoundResponse())
      .mockResolvedValueOnce(new Response(JSON.stringify({ files: [{ id: "file-1" }] }), { status: 200 }))
      .mockResolvedValueOnce(new Response("", { status: 200 }));

    await writeMonthlyHabitFile(tokenProvider, "2026-08", [validRecord], fetchImpl);

    expect(fetchImpl).toHaveBeenCalledTimes(3);
    const [updateUrl, updateInit] = fetchImpl.mock.calls[2];
    expect(String(updateUrl)).toContain("uploadType=media");
    expect(String(updateUrl)).toContain("/files/file-1");
    expect(updateInit?.method).toBe("PATCH");
  });

  it("不正なデータの場合、fetchを一切呼ばずにZodErrorを投げる", async () => {
    const fetchImpl = vi.fn();
    const invalidRecords = [{ date: "2026/08/16" }] as unknown as DailyRecord[];

    await expect(
      writeMonthlyHabitFile(tokenProvider, "2026-08", invalidRecords, fetchImpl)
    ).rejects.toThrow(z.ZodError);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("重複したdateを含むレコードの場合、fetchを呼ばずにZodErrorを投げる", async () => {
    const fetchImpl = vi.fn();

    await expect(
      writeMonthlyHabitFile(tokenProvider, "2026-08", [validRecord, validRecord], fetchImpl)
    ).rejects.toThrow(z.ZodError);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe("writeGoalsFile", () => {
  it("ファイルが未存在の場合、multipart POSTで新規作成する", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(folderFoundResponse())
      .mockResolvedValueOnce(new Response(JSON.stringify({ files: [] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: "goals-new" }), { status: 200 }));

    await writeGoalsFile(tokenProvider, validGoals, fetchImpl);

    const [createUrl, createInit] = fetchImpl.mock.calls[2];
    expect(String(createUrl)).toContain("uploadType=multipart");
    expect(createInit?.method).toBe("POST");
  });

  it("ファイルが既存の場合、uploadType=mediaのPATCHで更新する", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(folderFoundResponse())
      .mockResolvedValueOnce(new Response(JSON.stringify({ files: [{ id: "goals-1" }] }), { status: 200 }))
      .mockResolvedValueOnce(new Response("", { status: 200 }));

    await writeGoalsFile(tokenProvider, validGoals, fetchImpl);

    const [updateUrl, updateInit] = fetchImpl.mock.calls[2];
    expect(String(updateUrl)).toContain("uploadType=media");
    expect(updateInit?.method).toBe("PATCH");
  });

  it("不正なデータの場合、fetchを一切呼ばずにZodErrorを投げる", async () => {
    const fetchImpl = vi.fn();
    const invalidGoals = { "2026-08": { running_distance_goal_km: -5 } } as unknown as GoalsFile;

    await expect(writeGoalsFile(tokenProvider, invalidGoals, fetchImpl)).rejects.toThrow(z.ZodError);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
