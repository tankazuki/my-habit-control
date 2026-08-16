"use client";

import Script from "next/script";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from "react";
import { authReducer, createInitialAuthState } from "./reducer";
import type { AuthAction, AuthState, TokenProvider } from "./types";
import {
  DRIVE_FILE_SCOPE,
  type GisTokenClient,
  type GisTokenErrorResponse,
  type GisTokenResponse,
} from "./gis";
import { NotAuthenticatedError, ReauthRequiredError } from "./errors";

/** 有効期限までこの猶予（ミリ秒）を切ったらサイレント更新を試みる */
const TOKEN_EXPIRY_BUFFER_MS = 60_000;

interface AuthContextValue {
  state: AuthState;
  /** 明示的なログイン。同意が不要な場合はGIS側の判断でポップアップを省略する */
  signIn: () => Promise<void>;
  signOut: () => void;
  /**
   * 有効なアクセストークンを返す。期限が近ければ内部でサイレント更新を試み、
   * 失敗時は ReauthRequiredError を、未ログイン時は NotAuthenticatedError を投げる。
   */
  getAccessToken: TokenProvider;
  /**
   * Drive層など外部からの401応答等、GIS経由のサイレント更新を介さずに
   * 認証切れが判明した場合に呼び、状態を reauth_required に遷移させる。
   * signed_in 以外の状態からの呼び出しは無視される（reducer側で防御済み）。
   */
  notifyReauthRequired: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface PendingTokenRequest {
  resolve: (result: { accessToken: string; expiresAt: number }) => void;
  reject: (error: Error) => void;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const [state, dispatch] = useReducer(authReducer, clientId, createInitialAuthState);

  // GISのコールバックやgetAccessToken/signOutは初回登録時のクロージャに固定されるため、
  // Reactのstateではなくこのrefを見る。useEffect経由の同期は1コミット遅れるため、
  // dispatchAuth内でreducerを直接呼んで同期的に更新する（Reactへの通知はdispatchで別途行う）。
  const stateRef = useRef(state);

  const dispatchAuth = useCallback(
    (action: AuthAction) => {
      stateRef.current = authReducer(stateRef.current, action);
      dispatch(action);
    },
    [dispatch]
  );

  const tokenClientRef = useRef<GisTokenClient | null>(null);
  const pendingRef = useRef<PendingTokenRequest | null>(null);
  // 同時に複数箇所からトークン要求が来ても実際のrequestAccessTokenは1件しか
  // 追跡できない（pendingRefが単一スロットのため）。in-flight中は同じPromiseを
  // 共有し、取りこぼしを防ぐ。
  const inFlightRequestRef = useRef<Promise<{ accessToken: string; expiresAt: number }> | null>(
    null
  );

  const handleTokenResponse = useCallback((response: GisTokenResponse) => {
    const pending = pendingRef.current;
    pendingRef.current = null;
    if (!pending) return;
    if (response.error || !response.access_token) {
      pending.reject(
        new Error(response.error_description ?? response.error ?? "認証に失敗しました")
      );
      return;
    }
    pending.resolve({
      accessToken: response.access_token,
      expiresAt: Date.now() + response.expires_in * 1000,
    });
  }, []);

  const handleTokenError = useCallback((error: GisTokenErrorResponse) => {
    const pending = pendingRef.current;
    pendingRef.current = null;
    if (!pending) return;
    pending.reject(
      new Error(error.message ?? `Google認証を完了できませんでした（${error.type}）`)
    );
  }, []);

  const handleScriptLoad = useCallback(() => {
    if (!clientId) return;
    if (!window.google) {
      dispatchAuth({
        type: "GIS_LOAD_ERROR",
        message: "Google Identity Servicesの読み込みに失敗しました。",
      });
      return;
    }
    tokenClientRef.current = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: DRIVE_FILE_SCOPE,
      callback: handleTokenResponse,
      error_callback: handleTokenError,
    });
    dispatchAuth({ type: "GIS_READY" });
  }, [clientId, dispatchAuth, handleTokenResponse, handleTokenError]);

  const handleScriptError = useCallback(() => {
    dispatchAuth({
      type: "GIS_LOAD_ERROR",
      message:
        "Google Identity Servicesスクリプトの読み込みに失敗しました。ネットワーク接続を確認してください。",
    });
  }, [dispatchAuth]);

  const requestToken = useCallback((overrideConfig?: { prompt?: string }) => {
    if (inFlightRequestRef.current) {
      return inFlightRequestRef.current;
    }
    const promise = new Promise<{ accessToken: string; expiresAt: number }>((resolve, reject) => {
      if (!tokenClientRef.current) {
        reject(
          new Error("Google認証の準備ができていません。しばらく待ってから再度お試しください。")
        );
        return;
      }
      pendingRef.current = { resolve, reject };
      tokenClientRef.current.requestAccessToken(overrideConfig);
    }).finally(() => {
      inFlightRequestRef.current = null;
    });
    inFlightRequestRef.current = promise;
    return promise;
  }, []);

  const signIn = useCallback(async () => {
    dispatchAuth({ type: "SIGN_IN_REQUESTED" });
    try {
      // promptは指定しない。GIS側が必要な場合のみ同意画面を出すため、
      // 明示的な"consent"指定はログインのたびに同意操作を強いてしまう。
      const { accessToken, expiresAt } = await requestToken();
      dispatchAuth({ type: "TOKEN_ACQUIRED", accessToken, expiresAt });
    } catch (err) {
      dispatchAuth({ type: "SIGN_IN_FAILED" });
      throw err instanceof Error ? err : new Error("ログインに失敗しました");
    }
  }, [dispatchAuth, requestToken]);

  const silentRefresh = useCallback(async (): Promise<string> => {
    try {
      const { accessToken, expiresAt } = await requestToken({ prompt: "" });
      dispatchAuth({ type: "TOKEN_ACQUIRED", accessToken, expiresAt });
      return accessToken;
    } catch (err) {
      dispatchAuth({ type: "REAUTH_REQUIRED" });
      throw new ReauthRequiredError(undefined, { cause: err });
    }
  }, [dispatchAuth, requestToken]);

  const getAccessToken = useCallback(async (): Promise<string> => {
    const current = stateRef.current;
    if (current.status === "signed_in") {
      if (current.expiresAt - Date.now() > TOKEN_EXPIRY_BUFFER_MS) {
        return current.accessToken;
      }
      return silentRefresh();
    }
    if (current.status === "reauth_required") {
      throw new ReauthRequiredError();
    }
    throw new NotAuthenticatedError();
  }, [silentRefresh]);

  const signOut = useCallback(() => {
    const current = stateRef.current;
    if (current.status === "signed_in" && window.google) {
      window.google.accounts.oauth2.revoke(current.accessToken);
    }
    dispatchAuth({ type: "SIGNED_OUT" });
  }, [dispatchAuth]);

  const notifyReauthRequired = useCallback(() => {
    dispatchAuth({ type: "REAUTH_REQUIRED" });
  }, [dispatchAuth]);

  const value = useMemo<AuthContextValue>(
    () => ({ state, signIn, signOut, getAccessToken, notifyReauthRequired }),
    [state, signIn, signOut, getAccessToken, notifyReauthRequired]
  );

  return (
    <AuthContext.Provider value={value}>
      {clientId && (
        <Script
          src="https://accounts.google.com/gsi/client"
          strategy="afterInteractive"
          onLoad={handleScriptLoad}
          onError={handleScriptError}
        />
      )}
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
