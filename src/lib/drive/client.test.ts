import { describe, it, expect, vi } from "vitest";
import { driveFetch } from "./client";
import { DriveApiError } from "./errors";
import { ReauthRequiredError, NotAuthenticatedError } from "@/lib/auth/errors";

describe("driveFetch", () => {
  it("正常応答時はResponseをそのまま返す", async () => {
    const tokenProvider = vi.fn().mockResolvedValue("token-abc");
    const fetchImpl = vi.fn().mockResolvedValue(new Response("ok", { status: 200 }));

    const res = await driveFetch(tokenProvider, fetchImpl, "https://example.com/api");

    expect(res.status).toBe(200);
    expect(await res.text()).toBe("ok");
  });

  it("Authorizationヘッダーにtoken providerが返したトークンを付与する", async () => {
    const tokenProvider = vi.fn().mockResolvedValue("token-abc");
    const fetchImpl = vi.fn().mockResolvedValue(new Response("ok", { status: 200 }));

    await driveFetch(tokenProvider, fetchImpl, "https://example.com/api");

    expect(fetchImpl).toHaveBeenCalledWith(
      "https://example.com/api",
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: "Bearer token-abc" }),
      })
    );
  });

  it("既存のinit.headersを保持しつつAuthorizationを追加する", async () => {
    const tokenProvider = vi.fn().mockResolvedValue("token-abc");
    const fetchImpl = vi.fn().mockResolvedValue(new Response("ok", { status: 200 }));

    await driveFetch(tokenProvider, fetchImpl, "https://example.com/api", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });

    expect(fetchImpl).toHaveBeenCalledWith("https://example.com/api", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer token-abc",
      },
    });
  });

  it("レスポンスが401の場合はReauthRequiredErrorを投げる", async () => {
    const tokenProvider = vi.fn().mockResolvedValue("expired-token");
    const fetchImpl = vi.fn().mockResolvedValue(new Response("unauthorized", { status: 401 }));

    await expect(driveFetch(tokenProvider, fetchImpl, "https://example.com/api")).rejects.toThrow(
      ReauthRequiredError
    );
  });

  it("404などその他の非ok応答はDriveApiErrorをstatus付きで投げる", async () => {
    const tokenProvider = vi.fn().mockResolvedValue("token-abc");
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response("not found", { status: 404, statusText: "Not Found" }));

    const promise = driveFetch(tokenProvider, fetchImpl, "https://example.com/api");
    await expect(promise).rejects.toThrow(DriveApiError);
    await expect(promise).rejects.toMatchObject({ status: 404 });
  });

  it("500エラーもDriveApiErrorをstatus付きで投げる", async () => {
    const tokenProvider = vi.fn().mockResolvedValue("token-abc");
    const fetchImpl = vi.fn().mockResolvedValue(new Response("server error", { status: 500 }));

    const promise = driveFetch(tokenProvider, fetchImpl, "https://example.com/api");
    await expect(promise).rejects.toThrow(DriveApiError);
    await expect(promise).rejects.toMatchObject({ status: 500 });
  });

  it("tokenProvider()がReauthRequiredErrorを投げた場合、fetchは呼ばれずそのまま伝播する", async () => {
    const tokenProvider = vi.fn().mockRejectedValue(new ReauthRequiredError());
    const fetchImpl = vi.fn();

    await expect(driveFetch(tokenProvider, fetchImpl, "https://example.com/api")).rejects.toThrow(
      ReauthRequiredError
    );
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("tokenProvider()がNotAuthenticatedErrorを投げた場合、fetchは呼ばれずそのまま伝播する", async () => {
    const tokenProvider = vi.fn().mockRejectedValue(new NotAuthenticatedError());
    const fetchImpl = vi.fn();

    await expect(driveFetch(tokenProvider, fetchImpl, "https://example.com/api")).rejects.toThrow(
      NotAuthenticatedError
    );
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("fetch自体がネットワークエラーでrejectした場合、そのまま伝播する", async () => {
    const tokenProvider = vi.fn().mockResolvedValue("token-abc");
    const networkError = new TypeError("Failed to fetch");
    const fetchImpl = vi.fn().mockRejectedValue(networkError);

    await expect(
      driveFetch(tokenProvider, fetchImpl, "https://example.com/api")
    ).rejects.toBe(networkError);
  });
});
