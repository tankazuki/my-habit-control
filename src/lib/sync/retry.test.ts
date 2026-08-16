import { describe, it, expect, vi, afterEach } from "vitest";
import { z } from "zod";
import { withRetry } from "./retry";
import { DriveApiError } from "@/lib/drive";
import { ReauthRequiredError, NotAuthenticatedError } from "@/lib/auth/errors";

afterEach(() => {
  vi.useRealTimers();
});

describe("withRetry: リトライ対象エラー（429/5xx/TypeError）", () => {
  it("初回で成功した場合は待たずに1回だけoperationを呼ぶ", async () => {
    const operation = vi.fn().mockResolvedValue("ok");

    const result = await withRetry(operation);

    expect(result).toBe("ok");
    expect(operation).toHaveBeenCalledTimes(1);
  });

  it("429で1回失敗した後、1秒待ってから再試行し成功する", async () => {
    vi.useFakeTimers();
    const error = new DriveApiError("Too Many Requests", 429);
    const operation = vi.fn().mockRejectedValueOnce(error).mockResolvedValueOnce("ok");

    const promise = withRetry(operation);
    expect(operation).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1000);

    await expect(promise).resolves.toBe("ok");
    expect(operation).toHaveBeenCalledTimes(2);
  });

  it("5xx（500）でもリトライされる", async () => {
    vi.useFakeTimers();
    const error = new DriveApiError("Internal Server Error", 500);
    const operation = vi.fn().mockRejectedValueOnce(error).mockResolvedValueOnce("ok");

    const promise = withRetry(operation);
    await vi.advanceTimersByTimeAsync(1000);

    await expect(promise).resolves.toBe("ok");
    expect(operation).toHaveBeenCalledTimes(2);
  });

  it("5xx（503）でもリトライされる", async () => {
    vi.useFakeTimers();
    const error = new DriveApiError("Service Unavailable", 503);
    const operation = vi.fn().mockRejectedValueOnce(error).mockResolvedValueOnce("ok");

    const promise = withRetry(operation);
    await vi.advanceTimersByTimeAsync(1000);

    await expect(promise).resolves.toBe("ok");
    expect(operation).toHaveBeenCalledTimes(2);
  });

  it("ネットワークエラー（TypeError）でもリトライされる", async () => {
    vi.useFakeTimers();
    const error = new TypeError("Failed to fetch");
    const operation = vi.fn().mockRejectedValueOnce(error).mockResolvedValueOnce("ok");

    const promise = withRetry(operation);
    await vi.advanceTimersByTimeAsync(1000);

    await expect(promise).resolves.toBe("ok");
    expect(operation).toHaveBeenCalledTimes(2);
  });

  it("1秒→3秒→9秒の間隔で計4回試行し、それでも失敗する場合は最後のエラーで失敗する", async () => {
    vi.useFakeTimers();
    const error = new DriveApiError("Too Many Requests", 429);
    const operation = vi.fn().mockRejectedValue(error);

    const promise = withRetry(operation);
    promise.catch(() => {});

    expect(operation).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1000);
    expect(operation).toHaveBeenCalledTimes(2);

    await vi.advanceTimersByTimeAsync(3000);
    expect(operation).toHaveBeenCalledTimes(3);

    await vi.advanceTimersByTimeAsync(9000);
    expect(operation).toHaveBeenCalledTimes(4);

    await expect(promise).rejects.toBe(error);
    // 4回目の失敗後は追加の待機なしに即座に失敗する
    expect(operation).toHaveBeenCalledTimes(4);
  });
});

describe("withRetry: リトライ対象外エラー（即座に失敗）", () => {
  it("400（バリデーションエラー相当）は即座に失敗しリトライしない", async () => {
    const error = new DriveApiError("Bad Request", 400);
    const operation = vi.fn().mockRejectedValue(error);

    await expect(withRetry(operation)).rejects.toBe(error);
    expect(operation).toHaveBeenCalledTimes(1);
  });

  it("404は即座に失敗しリトライしない", async () => {
    const error = new DriveApiError("Not Found", 404);
    const operation = vi.fn().mockRejectedValue(error);

    await expect(withRetry(operation)).rejects.toBe(error);
    expect(operation).toHaveBeenCalledTimes(1);
  });

  it("ReauthRequiredErrorは即座に失敗しリトライしない", async () => {
    const error = new ReauthRequiredError();
    const operation = vi.fn().mockRejectedValue(error);

    await expect(withRetry(operation)).rejects.toBe(error);
    expect(operation).toHaveBeenCalledTimes(1);
  });

  it("NotAuthenticatedErrorは即座に失敗しリトライしない", async () => {
    const error = new NotAuthenticatedError();
    const operation = vi.fn().mockRejectedValue(error);

    await expect(withRetry(operation)).rejects.toBe(error);
    expect(operation).toHaveBeenCalledTimes(1);
  });

  it("ZodError（スキーマ検証エラー）は即座に失敗しリトライしない", async () => {
    const error = new z.ZodError([]);
    const operation = vi.fn().mockRejectedValue(error);

    await expect(withRetry(operation)).rejects.toBe(error);
    expect(operation).toHaveBeenCalledTimes(1);
  });
});
