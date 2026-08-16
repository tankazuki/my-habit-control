import { describe, it, expect } from "vitest";
import { createKeyedQueue } from "./writeQueue";

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("createKeyedQueue", () => {
  it("同一キーの処理は直列化される（前のタスク完了を待ってから次が始まる）", async () => {
    const queue = createKeyedQueue();
    const order: string[] = [];
    const first = deferred<void>();

    const p1 = queue.enqueue("k", async () => {
      order.push("start-1");
      await first.promise;
      order.push("end-1");
    });
    const p2 = queue.enqueue("k", async () => {
      order.push("start-2");
    });

    await Promise.resolve();
    expect(order).toEqual(["start-1"]);

    first.resolve();
    await p1;
    await p2;

    expect(order).toEqual(["start-1", "end-1", "start-2"]);
  });

  it("異なるキーの処理は並行実行される", async () => {
    const queue = createKeyedQueue();
    const order: string[] = [];
    const a = deferred<void>();
    const b = deferred<void>();

    const pA = queue.enqueue("a", async () => {
      order.push("start-a");
      await a.promise;
      order.push("end-a");
    });
    const pB = queue.enqueue("b", async () => {
      order.push("start-b");
      await b.promise;
      order.push("end-b");
    });

    await Promise.resolve();
    expect(order).toEqual(["start-a", "start-b"]);

    b.resolve();
    await pB;
    a.resolve();
    await pA;

    expect(order).toEqual(["start-a", "start-b", "end-b", "end-a"]);
  });

  it("1件のタスク失敗は同一キーの後続タスクをブロックしない", async () => {
    const queue = createKeyedQueue();
    const err = new Error("fail-1");

    const p1 = queue.enqueue("k", async () => {
      throw err;
    });
    const p2 = queue.enqueue("k", async () => "ok-2");

    await expect(p1).rejects.toBe(err);
    await expect(p2).resolves.toBe("ok-2");
  });

  it("enqueueの戻り値は各タスク自身の結果・エラーをそのまま反映する", async () => {
    const queue = createKeyedQueue();
    const err = new Error("fail-2");

    const p1 = queue.enqueue("k", async () => "ok-1");
    const p2 = queue.enqueue("k", async () => {
      throw err;
    });
    const p3 = queue.enqueue("k", async () => "ok-3");

    await expect(p1).resolves.toBe("ok-1");
    await expect(p2).rejects.toBe(err);
    await expect(p3).resolves.toBe("ok-3");
  });

  it("同一キューを異なるキーで使い回しても互いに影響しない（別キーでの失敗が影響しない）", async () => {
    const queue = createKeyedQueue();
    const err = new Error("fail-a");

    const pA = queue.enqueue("a", async () => {
      throw err;
    });
    const pB = queue.enqueue("b", async () => "ok-b");

    await expect(pA).rejects.toBe(err);
    await expect(pB).resolves.toBe("ok-b");
  });
});
