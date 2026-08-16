import { describe, it, expect, vi } from "vitest";
import { ensureHabitsFolder, HABITS_FOLDER_NAME } from "./folder";
import type { TokenProvider } from "@/lib/auth/types";

const tokenProvider: TokenProvider = vi.fn().mockResolvedValue("token-abc");

describe("ensureHabitsFolder", () => {
  it("habitsフォルダが既に存在する場合はそのIDを返し、作成は呼ばれない", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ files: [{ id: "folder-1", name: HABITS_FOLDER_NAME }] }), {
          status: 200,
        })
      );

    const id = await ensureHabitsFolder(tokenProvider, fetchImpl);

    expect(id).toBe("folder-1");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(init?.method ?? "GET").toBe("GET");
    expect(String(url)).toContain(encodeURIComponent("name='habits'"));
    expect(String(url)).toContain(
      encodeURIComponent("mimeType='application/vnd.google-apps.folder'")
    );
  });

  it("habitsフォルダが存在しない場合は作成し、作成呼び出しが1回だけ発生する", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ files: [] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: "folder-new" }), { status: 200 }));

    const id = await ensureHabitsFolder(tokenProvider, fetchImpl);

    expect(id).toBe("folder-new");
    expect(fetchImpl).toHaveBeenCalledTimes(2);

    const [createUrl, createInit] = fetchImpl.mock.calls[1];
    expect(createInit?.method).toBe("POST");
    expect(String(createUrl)).toContain("/files?fields=id");
    expect(JSON.parse(createInit?.body as string)).toEqual({
      name: HABITS_FOLDER_NAME,
      mimeType: "application/vnd.google-apps.folder",
    });
  });

  it("files配列が省略されたレスポンスでもnull扱いとなり作成が呼ばれる", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: "folder-new" }), { status: 200 }));

    const id = await ensureHabitsFolder(tokenProvider, fetchImpl);

    expect(id).toBe("folder-new");
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("検索リクエストが403などで失敗した場合はDriveApiErrorが伝播し、作成は呼ばれない", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response("forbidden", { status: 403 }));

    await expect(ensureHabitsFolder(tokenProvider, fetchImpl)).rejects.toThrow();
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});
