import { describe, it, expect } from "vitest";
import { authReducer, createInitialAuthState, MISSING_CLIENT_ID_MESSAGE } from "./reducer";
import type { AuthAction, AuthState } from "./types";

const ALL_ACTIONS: AuthAction[] = [
  { type: "GIS_READY" },
  { type: "GIS_LOAD_ERROR", message: "load error" },
  { type: "SIGN_IN_REQUESTED" },
  { type: "TOKEN_ACQUIRED", accessToken: "token-x", expiresAt: 999 },
  { type: "SIGN_IN_FAILED" },
  { type: "REAUTH_REQUIRED" },
  { type: "SIGNED_OUT" },
];

function actionsExcept(...types: AuthAction["type"][]): AuthAction[] {
  return ALL_ACTIONS.filter((a) => !types.includes(a.type));
}

describe("createInitialAuthState", () => {
  it("clientId未設定時はmisconfiguredを返す", () => {
    expect(createInitialAuthState(undefined)).toEqual({
      status: "misconfigured",
      reason: MISSING_CLIENT_ID_MESSAGE,
    });
  });

  it("clientId未設定時（空文字）もmisconfiguredを返す", () => {
    expect(createInitialAuthState("")).toEqual({
      status: "misconfigured",
      reason: MISSING_CLIENT_ID_MESSAGE,
    });
  });

  it("clientId設定済み時はinitializingを返す", () => {
    expect(createInitialAuthState("client-123")).toEqual({ status: "initializing" });
  });
});

describe("authReducer: initializing", () => {
  const initial: AuthState = { status: "initializing" };

  it("GIS_READYでsigned_outに遷移する", () => {
    expect(authReducer(initial, { type: "GIS_READY" })).toEqual({ status: "signed_out" });
  });

  it("GIS_LOAD_ERRORでmisconfigured(reason=message)に遷移する", () => {
    expect(
      authReducer(initial, { type: "GIS_LOAD_ERROR", message: "boom" })
    ).toEqual({ status: "misconfigured", reason: "boom" });
  });

  it.each(actionsExcept("GIS_READY", "GIS_LOAD_ERROR"))(
    "無効なアクション($type)では状態が変化しない",
    (action) => {
      expect(authReducer(initial, action)).toEqual(initial);
    }
  );
});

describe("authReducer: misconfigured（terminal state）", () => {
  const state: AuthState = { status: "misconfigured", reason: "何かの理由" };

  it.each(ALL_ACTIONS)("どんなアクション($type)を与えても状態が変化しない", (action) => {
    expect(authReducer(state, action)).toEqual(state);
  });
});

describe("authReducer: signed_out", () => {
  const state: AuthState = { status: "signed_out" };

  it("SIGN_IN_REQUESTEDでsigning_inに遷移する", () => {
    expect(authReducer(state, { type: "SIGN_IN_REQUESTED" })).toEqual({
      status: "signing_in",
    });
  });

  it.each(actionsExcept("SIGN_IN_REQUESTED"))(
    "無効なアクション($type)では状態が変化しない",
    (action) => {
      expect(authReducer(state, action)).toEqual(state);
    }
  );
});

describe("authReducer: signing_in", () => {
  const state: AuthState = { status: "signing_in" };

  it("TOKEN_ACQUIREDでsigned_in(accessToken, expiresAt)に遷移する", () => {
    expect(
      authReducer(state, { type: "TOKEN_ACQUIRED", accessToken: "tok", expiresAt: 12345 })
    ).toEqual({ status: "signed_in", accessToken: "tok", expiresAt: 12345 });
  });

  it("SIGN_IN_FAILEDでsigned_outに戻る（無限にsigning_inのままにならない）", () => {
    expect(authReducer(state, { type: "SIGN_IN_FAILED" })).toEqual({ status: "signed_out" });
  });

  it.each(actionsExcept("TOKEN_ACQUIRED", "SIGN_IN_FAILED"))(
    "無効なアクション($type)では状態が変化しない",
    (action) => {
      expect(authReducer(state, action)).toEqual(state);
    }
  );
});

describe("authReducer: signed_in", () => {
  const state: AuthState = { status: "signed_in", accessToken: "old-token", expiresAt: 1000 };

  it("TOKEN_ACQUIREDで新しいトークン情報に正しく上書きされる（サイレント更新）", () => {
    const next = authReducer(state, {
      type: "TOKEN_ACQUIRED",
      accessToken: "new-token",
      expiresAt: 2000,
    });
    expect(next).toEqual({ status: "signed_in", accessToken: "new-token", expiresAt: 2000 });
  });

  it("REAUTH_REQUIREDでreauth_requiredに遷移する（accessTokenは保持しない）", () => {
    expect(authReducer(state, { type: "REAUTH_REQUIRED" })).toEqual({
      status: "reauth_required",
    });
  });

  it("SIGNED_OUTでsigned_outに遷移する", () => {
    expect(authReducer(state, { type: "SIGNED_OUT" })).toEqual({ status: "signed_out" });
  });

  it.each(actionsExcept("TOKEN_ACQUIRED", "REAUTH_REQUIRED", "SIGNED_OUT"))(
    "無効なアクション($type)では状態が変化しない",
    (action) => {
      expect(authReducer(state, action)).toEqual(state);
    }
  );
});

describe("authReducer: reauth_required", () => {
  const state: AuthState = { status: "reauth_required" };

  it("SIGN_IN_REQUESTEDでsigning_inに戻る（再ログイン導線）", () => {
    expect(authReducer(state, { type: "SIGN_IN_REQUESTED" })).toEqual({
      status: "signing_in",
    });
  });

  it("SIGNED_OUTでsigned_outに遷移する", () => {
    expect(authReducer(state, { type: "SIGNED_OUT" })).toEqual({ status: "signed_out" });
  });

  it.each(actionsExcept("SIGN_IN_REQUESTED", "SIGNED_OUT"))(
    "無効なアクション($type)では状態が変化しない",
    (action) => {
      expect(authReducer(state, action)).toEqual(state);
    }
  );
});

describe("authReducer: イミュータビリティ", () => {
  it("有効な遷移でも元のstateオブジェクトを変更しない", () => {
    const state: AuthState = { status: "signed_in", accessToken: "tok", expiresAt: 100 };
    const stateCopy = { ...state };
    authReducer(state, { type: "REAUTH_REQUIRED" });
    expect(state).toEqual(stateCopy);
  });

  it("無効な遷移では同一の状態オブジェクト参照を返す（無駄な再レンダリング防止）", () => {
    const state: AuthState = { status: "signed_out" };
    const next = authReducer(state, { type: "TOKEN_ACQUIRED", accessToken: "x", expiresAt: 1 });
    expect(next).toBe(state);
  });
});
