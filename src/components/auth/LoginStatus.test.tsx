import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { AuthProvider } from "@/lib/auth/AuthContext";
import { LoginStatus } from "./LoginStatus";
import { MISSING_CLIENT_ID_MESSAGE } from "@/lib/auth/reducer";

/**
 * AuthProvider の GIS 実連携（Script onLoad, window.google.accounts.oauth2）は
 * ブラウザの実OAuth同意画面に依存するため深入りしない。
 * ここではクラッシュせずレンダリングされ、reducer由来の状態がUIに反映されることのみ確認する。
 */
describe("AuthProvider + LoginStatus（スモークテスト）", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
  });

  it("NEXT_PUBLIC_GOOGLE_CLIENT_ID未設定時、misconfiguredメッセージを表示する", () => {
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_CLIENT_ID", "");

    render(
      <AuthProvider>
        <LoginStatus />
      </AuthProvider>
    );

    expect(screen.getByText(MISSING_CLIENT_ID_MESSAGE)).toBeInTheDocument();
  });

  it("NEXT_PUBLIC_GOOGLE_CLIENT_ID設定時、GIS読み込み完了前は「読み込み中...」を表示する", () => {
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_CLIENT_ID", "test-client-id");

    render(
      <AuthProvider>
        <LoginStatus />
      </AuthProvider>
    );

    expect(screen.getByText("読み込み中...")).toBeInTheDocument();
  });
});
