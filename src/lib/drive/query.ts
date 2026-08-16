/** Drive APIの `q` パラメータに埋め込む文字列値をエスケープする */
export function escapeDriveQueryValue(value: string): string {
  return value.replace(/[\\']/g, "\\$&");
}
