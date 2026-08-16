import { describe, it, expect, vi } from "vitest";
import { createJsonFile, downloadFileContent, findFileId, updateJsonFileContent } from "./files";
import type { TokenProvider } from "@/lib/auth/types";

const tokenProvider: TokenProvider = vi.fn().mockResolvedValue("token-abc");

describe("findFileId", () => {
  it("ヒットした場合、最初のファイルのIDを返す", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ files: [{ id: "file-1", name: "2026-08.json" }] }), {
          status: 200,
        })
      );

    const id = await findFileId(tokenProvider, fetchImpl, "folder-1", "2026-08.json");

    expect(id).toBe("file-1");
    const [url] = fetchImpl.mock.calls[0];
    expect(String(url)).toContain(encodeURIComponent("'folder-1' in parents"));
    expect(String(url)).toContain(encodeURIComponent("name='2026-08.json'"));
  });

  it("見つからない場合はnullを返す", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify({ files: [] }), { status: 200 }));

    const id = await findFileId(tokenProvider, fetchImpl, "folder-1", "2026-08.json");

    expect(id).toBeNull();
  });

  it("ファイル名にシングルクォートを含む場合、qパラメータ内でエスケープされる", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify({ files: [] }), { status: 200 }));

    await findFileId(tokenProvider, fetchImpl, "folder-1", "it's-a-test.json");

    const [url] = fetchImpl.mock.calls[0];
    expect(String(url)).toContain(encodeURIComponent("name='it\\'s-a-test.json'"));
  });
});

describe("downloadFileContent", () => {
  it("ファイル本文をテキストとして取得する（alt=media）", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response('[{"date":"2026-08-01"}]', { status: 200 }));

    const text = await downloadFileContent(tokenProvider, fetchImpl, "file-1");

    expect(text).toBe('[{"date":"2026-08-01"}]');
    const [url] = fetchImpl.mock.calls[0];
    expect(String(url)).toContain("/files/file-1?alt=media");
  });
});

describe("createJsonFile", () => {
  it("multipart/relatedでPOSTし、作成されたファイルIDを返す", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: "file-new" }), { status: 200 }));

    const data = [{ date: "2026-08-01" }];
    const id = await createJsonFile(tokenProvider, fetchImpl, "folder-1", "2026-08.json", data);

    expect(id).toBe("file-new");
    const [url, init] = fetchImpl.mock.calls[0];
    expect(String(url)).toContain("uploadType=multipart");
    expect(init?.method).toBe("POST");
    const contentType = (init?.headers as Record<string, string>)["Content-Type"];
    expect(contentType).toMatch(/^multipart\/related; boundary=/);

    const body = init?.body as string;
    expect(body).toContain(JSON.stringify({ name: "2026-08.json", parents: ["folder-1"], mimeType: "application/json" }));
    expect(body).toContain(JSON.stringify(data));
  });
});

describe("updateJsonFileContent", () => {
  it("uploadType=mediaでPATCHし、本文をJSONとして送信する", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response("", { status: 200 }));

    const data = [{ date: "2026-08-01" }];
    await updateJsonFileContent(tokenProvider, fetchImpl, "file-1", data);

    const [url, init] = fetchImpl.mock.calls[0];
    expect(String(url)).toContain("/files/file-1?uploadType=media");
    expect(init?.method).toBe("PATCH");
    expect(init?.body).toBe(JSON.stringify(data));
    expect((init?.headers as Record<string, string>)["Content-Type"]).toBe("application/json");
  });
});
