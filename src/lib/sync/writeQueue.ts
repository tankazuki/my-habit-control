/**
 * キーごとに処理を直列化するキュー。同じキーへの複数呼び出しは、
 * 前の呼び出しが完了する（成功・失敗いずれでも）まで待ってから実行される。
 * 月次ファイル単位（yearMonth）でDriveへの read→merge→write 全体を直列化するために使う。
 */
export function createKeyedQueue() {
  const tails = new Map<string, Promise<void>>();

  function enqueue<T>(key: string, task: () => Promise<T>): Promise<T> {
    const previous = tails.get(key) ?? Promise.resolve();
    const run = previous.then(task, task);
    const settled = run.then(
      () => undefined,
      () => undefined
    );
    tails.set(key, settled);
    settled.then(() => {
      if (tails.get(key) === settled) {
        tails.delete(key);
      }
    });
    return run;
  }

  return { enqueue };
}

export type KeyedQueue = ReturnType<typeof createKeyedQueue>;
