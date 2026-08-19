/**
 * モック画面（見た目確認用）で共通利用する定数・ユーティリティ。
 * 実データ連携（Drive read/write）は行わず、UI確認用のダミーデータのみを扱う。
 */

/**
 * モック上の「今日」の日付。`new Date()` を使うとサーバー/クライアントの
 * 実行タイミングやタイムゾーンでSSR/CSRの描画結果がずれる（hydration mismatch）
 * リスクがあるため、固定値にする。
 */
export const MOCK_TODAY = "2026-08-19";

const WEEKDAY_LABELS_JA = ["日", "月", "火", "水", "木", "金", "土"] as const;

/**
 * "YYYY-MM-DD" を日本語表記に整形する。UTC基準で曜日を算出するため、
 * 実行環境のタイムゾーンに依存せず常に同じ結果を返す（SSR/CSR一致のため）。
 */
export function formatDateJa(dateString: string): string {
  const [year, month, day] = dateString.split("-").map(Number);
  const dow = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return `${year}年${month}月${day}日(${WEEKDAY_LABELS_JA[dow]})`;
}

/**
 * 決定論的な擬似乱数によるboolean生成（0-1の閾値probability未満ならtrue）。
 * `Math.random()` を使わないことで、モックデータがSSR/CSR間で常に一致するようにする。
 */
export function seededBool(seed: string, index: number, probability: number): boolean {
  const str = `${seed}-${index}`;
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  const normalized = (Math.abs(hash) % 100) / 100;
  return normalized < probability;
}
