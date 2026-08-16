import type { AuthAction, AuthState } from "./types";

export const MISSING_CLIENT_ID_MESSAGE =
  "環境変数 NEXT_PUBLIC_GOOGLE_CLIENT_ID が設定されていません。.env.local.example を参考に .env.local を作成してください。";

/**
 * clientId の有無だけで決まる初期状態。GIS読み込み前でもクラッシュしないよう、
 * 未設定時は初手から misconfigured にする。
 */
export function createInitialAuthState(clientId: string | undefined): AuthState {
  return clientId
    ? { status: "initializing" }
    : { status: "misconfigured", reason: MISSING_CLIENT_ID_MESSAGE };
}

/**
 * GIS SDK やブラウザグローバルに依存しない純粋な状態遷移。
 * 未定義の状態×アクションの組み合わせは無視して現在の状態を返す（防御的）。
 */
export function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (state.status) {
    case "initializing":
      switch (action.type) {
        case "GIS_READY":
          return { status: "signed_out" };
        case "GIS_LOAD_ERROR":
          return { status: "misconfigured", reason: action.message };
        default:
          return state;
      }

    case "misconfigured":
      return state;

    case "signed_out":
      switch (action.type) {
        case "SIGN_IN_REQUESTED":
          return { status: "signing_in" };
        default:
          return state;
      }

    case "signing_in":
      switch (action.type) {
        case "TOKEN_ACQUIRED":
          return {
            status: "signed_in",
            accessToken: action.accessToken,
            expiresAt: action.expiresAt,
          };
        case "SIGN_IN_FAILED":
          return { status: "signed_out" };
        default:
          return state;
      }

    case "signed_in":
      switch (action.type) {
        case "TOKEN_ACQUIRED":
          return {
            status: "signed_in",
            accessToken: action.accessToken,
            expiresAt: action.expiresAt,
          };
        case "REAUTH_REQUIRED":
          return { status: "reauth_required" };
        case "SIGNED_OUT":
          return { status: "signed_out" };
        default:
          return state;
      }

    case "reauth_required":
      switch (action.type) {
        case "SIGN_IN_REQUESTED":
          return { status: "signing_in" };
        case "SIGNED_OUT":
          return { status: "signed_out" };
        default:
          return state;
      }
  }
}
