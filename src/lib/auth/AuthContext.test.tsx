import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { useEffect } from "react";
import { render, act, cleanup } from "@testing-library/react";
import { AuthProvider, useAuth } from "./AuthContext";
import { ReauthRequiredError, NotAuthenticatedError } from "./errors";
import type { GisTokenClientConfig, GisTokenErrorResponse } from "./gis";

/**
 * next/script は実際のDOM <script>要素の load/error イベントとモジュールスコープの
 * ロード済みキャッシュに依存し、テスト間で不安定になるため、GIS読み込みが即完了する
 * 最小限のダミーに差し替える。AuthContext と window.google.accounts.oauth2 の
 * 連携そのものを検証するのがこのファイルの目的。
 */
function MockScript({ onLoad }: { onLoad?: () => void }) {
  useEffect(() => {
    onLoad?.();
  }, [onLoad]);
  return null;
}

vi.mock("next/script", () => ({
  default: MockScript,
}));

type Auth = ReturnType<typeof useAuth>;

function Harness({ onReady }: { onReady: (auth: Auth) => void }) {
  const auth = useAuth();
  onReady(auth);
  return null;
}

/** auth はレンダーの度に差し替わるため、常に最新値を返すgetter越しにアクセスする */
function renderAuth() {
  let latest!: Auth;
  render(
    <AuthProvider>
      <Harness
        onReady={(a) => {
          latest = a;
        }}
      />
    </AuthProvider>
  );
  return {
    get auth() {
      return latest;
    },
  };
}

let capturedConfig: GisTokenClientConfig | null = null;
const requestAccessTokenMock = vi.fn();
const initTokenClientMock = vi.fn((config: GisTokenClientConfig) => {
  capturedConfig = config;
  return { requestAccessToken: requestAccessTokenMock };
});
const revokeMock = vi.fn();

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_GOOGLE_CLIENT_ID", "test-client-id");
  capturedConfig = null;
  requestAccessTokenMock.mockClear();
  initTokenClientMock.mockClear();
  revokeMock.mockClear();
  window.google = {
    accounts: {
      oauth2: {
        initTokenClient: initTokenClientMock,
        revoke: revokeMock,
      },
    },
  };
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  delete window.google;
});

/** signIn()を叩き、GISのcallbackを即座に発火させてsigned_inまで進める */
async function signInWithToken(ctx: ReturnType<typeof renderAuth>, expiresInSeconds: number) {
  let signInPromise: Promise<void>;
  await act(async () => {
    signInPromise = ctx.auth.signIn();
    capturedConfig!.callback({
      access_token: `token-${expiresInSeconds}`,
      expires_in: expiresInSeconds,
    });
    await signInPromise;
  });
}

describe("AuthContext: 60秒バッファでのサイレント更新トリガー判定", () => {
  it("残り有効期限が60秒を十分上回る場合はサイレント更新を行わずキャッシュ済みトークンを返す", async () => {
    const ctx = renderAuth();
    expect(capturedConfig).not.toBeNull();

    await signInWithToken(ctx, 3600);
    expect(ctx.auth.state.status).toBe("signed_in");
    requestAccessTokenMock.mockClear();

    let token: string | undefined;
    await act(async () => {
      token = await ctx.auth.getAccessToken();
    });

    expect(token).toBe("token-3600");
    expect(requestAccessTokenMock).not.toHaveBeenCalled();
    expect(ctx.auth.state.status).toBe("signed_in");
  });

  it("残り有効期限が60秒を下回る場合はサイレント更新(prompt:'')をトリガーする", async () => {
    const ctx = renderAuth();
    await signInWithToken(ctx, 30);
    requestAccessTokenMock.mockClear();

    let tokenPromise: Promise<string>;
    await act(async () => {
      tokenPromise = ctx.auth.getAccessToken();
      expect(requestAccessTokenMock).toHaveBeenCalledTimes(1);
      expect(requestAccessTokenMock).toHaveBeenCalledWith({ prompt: "" });
      capturedConfig!.callback({ access_token: "refreshed-token", expires_in: 3600 });
      await tokenPromise;
    });

    expect(await tokenPromise!).toBe("refreshed-token");
    expect(ctx.auth.state.status).toBe("signed_in");
  });
});

describe("AuthContext: サイレント更新の成功・失敗", () => {
  it("成功時: 新しいアクセストークンで状態が更新され、getAccessToken()はそれを返す", async () => {
    const ctx = renderAuth();
    await signInWithToken(ctx, 10);
    requestAccessTokenMock.mockClear();

    let token: string | undefined;
    await act(async () => {
      const p = ctx.auth.getAccessToken();
      capturedConfig!.callback({ access_token: "new-token", expires_in: 7200 });
      token = await p;
    });

    expect(token).toBe("new-token");
    expect(ctx.auth.state).toMatchObject({ status: "signed_in", accessToken: "new-token" });
  });

  it("失敗時（callbackがerrorを返す）: reauth_requiredへ遷移しReauthRequiredErrorがthrowされる", async () => {
    const ctx = renderAuth();
    await signInWithToken(ctx, 10);
    requestAccessTokenMock.mockClear();

    let caught: unknown;
    await act(async () => {
      const p = ctx.auth.getAccessToken();
      capturedConfig!.callback({ access_token: "", expires_in: 0, error: "interaction_required" });
      await p.catch((e) => {
        caught = e;
      });
    });

    expect(caught).toBeInstanceOf(ReauthRequiredError);
    expect(ctx.auth.state.status).toBe("reauth_required");
  });
});

describe("AuthContext: getAccessToken()が投げるエラー型", () => {
  it("signed_out状態ではNotAuthenticatedErrorをthrowする（GIS要求は発生しない）", async () => {
    const ctx = renderAuth();
    expect(ctx.auth.state.status).toBe("signed_out");

    let caught: unknown;
    await act(async () => {
      await ctx.auth.getAccessToken().catch((e) => {
        caught = e;
      });
    });

    expect(caught).toBeInstanceOf(NotAuthenticatedError);
    expect(requestAccessTokenMock).not.toHaveBeenCalled();
  });

  it("reauth_required状態ではReauthRequiredErrorをthrowし、再度GISへは要求しない", async () => {
    const ctx = renderAuth();
    await signInWithToken(ctx, 10);
    requestAccessTokenMock.mockClear();

    // まずサイレント更新失敗でreauth_requiredに遷移させる
    await act(async () => {
      const p = ctx.auth.getAccessToken();
      capturedConfig!.callback({ access_token: "", expires_in: 0, error: "interaction_required" });
      await p.catch(() => {});
    });
    expect(ctx.auth.state.status).toBe("reauth_required");
    requestAccessTokenMock.mockClear();

    let caught: unknown;
    await act(async () => {
      await ctx.auth.getAccessToken().catch((e) => {
        caught = e;
      });
    });

    expect(caught).toBeInstanceOf(ReauthRequiredError);
    expect(requestAccessTokenMock).not.toHaveBeenCalled();
  });
});

describe("AuthContext: 並行呼び出しの合流（coalescing）", () => {
  it("同時に複数回getAccessToken()を呼んでもrequestAccessTokenは1回しか呼ばれず、両方とも同じトークンで解決する", async () => {
    const ctx = renderAuth();
    await signInWithToken(ctx, 10);
    requestAccessTokenMock.mockClear();

    let token1: string | undefined;
    let token2: string | undefined;
    await act(async () => {
      const p1 = ctx.auth.getAccessToken();
      const p2 = ctx.auth.getAccessToken();
      expect(requestAccessTokenMock).toHaveBeenCalledTimes(1);
      capturedConfig!.callback({ access_token: "shared-token", expires_in: 3600 });
      [token1, token2] = await Promise.all([p1, p2]);
    });

    expect(token1).toBe("shared-token");
    expect(token2).toBe("shared-token");
    expect(requestAccessTokenMock).toHaveBeenCalledTimes(1);
  });
});

describe("AuthContext: error_callback発火時（ポップアップを閉じた等）", () => {
  it("signIn()中にerror_callbackが呼ばれるとPromiseがrejectされ、signed_outに戻る（ハングしない）", async () => {
    const ctx = renderAuth();
    expect(ctx.auth.state.status).toBe("signed_out");

    let caught: unknown;
    await act(async () => {
      const p = ctx.auth.signIn();
      const errorResponse: GisTokenErrorResponse = { type: "popup_closed" };
      capturedConfig!.error_callback!(errorResponse);
      await p.catch((e) => {
        caught = e;
      });
    });

    expect(caught).toBeInstanceOf(Error);
    expect(ctx.auth.state.status).toBe("signed_out");
  });

  it("サイレント更新中にerror_callbackが呼ばれるとreauth_requiredに遷移する（ハングしない）", async () => {
    const ctx = renderAuth();
    await signInWithToken(ctx, 10);
    requestAccessTokenMock.mockClear();

    let caught: unknown;
    await act(async () => {
      const p = ctx.auth.getAccessToken();
      capturedConfig!.error_callback!({ type: "popup_failed_to_open" });
      await p.catch((e) => {
        caught = e;
      });
    });

    expect(caught).toBeInstanceOf(ReauthRequiredError);
    expect(ctx.auth.state.status).toBe("reauth_required");
  });
});

describe("AuthContext: signOut()", () => {
  it("signed_in状態ではrevoke()を呼んだ上でsigned_outへ遷移する", async () => {
    const ctx = renderAuth();
    await signInWithToken(ctx, 3600);

    act(() => {
      ctx.auth.signOut();
    });

    expect(revokeMock).toHaveBeenCalledWith("token-3600");
    expect(ctx.auth.state.status).toBe("signed_out");
  });
});
