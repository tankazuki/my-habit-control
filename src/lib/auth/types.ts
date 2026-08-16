/**
 * 認証状態。requirements.md §8 の状態遷移
 * （未ログイン / ログイン中 / ログイン済み / トークン切れ・再認証が必要）に、
 * 起動直後の GIS 読み込み待ち（initializing）とクライアントID未設定（misconfigured）を加えた6状態。
 * GIS SDK やブラウザグローバルへの参照は含めず、reducer を純粋関数として保つ。
 */
export type AuthState =
  | { status: "initializing" }
  | { status: "misconfigured"; reason: string }
  | { status: "signed_out" }
  | { status: "signing_in" }
  | { status: "signed_in"; accessToken: string; expiresAt: number }
  | { status: "reauth_required" };

/** Drive層(1-2)が注入で受け取る想定の関数型。auth側の実装詳細から切り離す。 */
export type TokenProvider = () => Promise<string>;

export type AuthAction =
  | { type: "GIS_READY" }
  | { type: "GIS_LOAD_ERROR"; message: string }
  | { type: "SIGN_IN_REQUESTED" }
  | { type: "TOKEN_ACQUIRED"; accessToken: string; expiresAt: number }
  | { type: "SIGN_IN_FAILED" }
  | { type: "REAUTH_REQUIRED" }
  | { type: "SIGNED_OUT" };
