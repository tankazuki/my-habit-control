"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth/AuthContext";

export function LoginStatus() {
  const { state, signIn, signOut } = useAuth();
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async () => {
    setError(null);
    try {
      await signIn();
    } catch (err) {
      setError(err instanceof Error ? err.message : "ログインに失敗しました");
    }
  };

  switch (state.status) {
    case "misconfigured":
      return <p className="max-w-sm text-center text-sm text-destructive">{state.reason}</p>;

    case "initializing":
      return <p className="text-sm text-muted-foreground">読み込み中...</p>;

    case "signed_out":
      return (
        <div className="flex flex-col items-center gap-2">
          <Button onClick={handleSignIn}>Googleでログイン</Button>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      );

    case "signing_in":
      return <p className="text-sm text-muted-foreground">ログイン中...</p>;

    case "signed_in":
      return (
        <div className="flex flex-col items-center gap-2">
          <p className="text-sm">ログイン済みです</p>
          <Button variant="outline" onClick={signOut}>
            ログアウト
          </Button>
        </div>
      );

    case "reauth_required":
      return (
        <div className="flex flex-col items-center gap-2">
          <p className="text-sm text-destructive">再ログインが必要です</p>
          <Button onClick={handleSignIn}>再ログイン</Button>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      );
  }
}
