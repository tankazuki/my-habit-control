import { DriveApiError } from "@/lib/drive";

/** requirements.md §8: 1秒→3秒→9秒、計3回（初回+3リトライ=最大4試行） */
const RETRY_DELAYS_MS = [1_000, 3_000, 9_000] as const;

/**
 * リトライ対象は 429・5xx・ネットワークエラー（fetch自体のreject）のみ。
 * ReauthRequiredError/NotAuthenticatedError やその他の4xx（バリデーション等）はリトライしない。
 */
function isRetryableError(error: unknown): boolean {
  if (error instanceof DriveApiError) {
    return error.status === 429 || error.status >= 500;
  }
  // ブラウザのfetchはネットワークエラー時にTypeErrorでrejectする
  return error instanceof TypeError;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * operation を実行し、リトライ対象のエラーであれば指数バックオフで再試行する。
 * operation は呼ばれるたびに最初から実行される（古いスナップショットの再送はしない）。
 */
export async function withRetry<T>(operation: () => Promise<T>): Promise<T> {
  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    try {
      return await operation();
    } catch (error) {
      const isLastAttempt = attempt === RETRY_DELAYS_MS.length;
      if (!isRetryableError(error) || isLastAttempt) {
        throw error;
      }
      await delay(RETRY_DELAYS_MS[attempt]);
    }
  }
  // 到達しない（forループが必ず return か throw する）が、TypeScriptの型上必要
  throw new Error("unreachable");
}
