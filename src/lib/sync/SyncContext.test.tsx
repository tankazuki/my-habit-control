import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, act, cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import { ReauthRequiredError, NotAuthenticatedError } from "@/lib/auth/errors";
import type { AuthState } from "@/lib/auth/types";
import type { DailyRecord } from "@/lib/schema";

const { syncDailyRecordMock, authRef, getAccessTokenMock, notifyReauthRequiredMock } = vi.hoisted(
  () => {
    const initialState: AuthState = {
      status: "signed_in",
      accessToken: "token-abc",
      expiresAt: Date.now() + 3_600_000,
    };
    return {
      syncDailyRecordMock: vi.fn(),
      authRef: { current: initialState as AuthState },
      getAccessTokenMock: vi.fn().mockResolvedValue("token-abc"),
      notifyReauthRequiredMock: vi.fn(),
    };
  }
);

vi.mock("./dailyRecordSync", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./dailyRecordSync")>();
  return {
    ...actual,
    syncDailyRecord: syncDailyRecordMock,
  };
});

vi.mock("@/lib/auth/AuthContext", () => ({
  useAuth: () => ({
    state: authRef.current,
    getAccessToken: getAccessTokenMock,
    signIn: vi.fn(),
    signOut: vi.fn(),
    notifyReauthRequired: notifyReauthRequiredMock,
  }),
}));

const { SyncProvider, useSync } = await import("./SyncContext");

type Sync = ReturnType<typeof useSync>;

function Harness({ onReady }: { onReady: (sync: Sync) => void }) {
  const sync = useSync();
  onReady(sync);
  return null;
}

function renderSync() {
  let latest!: Sync;
  const utils = render(
    <SyncProvider>
      <Harness
        onReady={(s) => {
          latest = s;
        }}
      />
    </SyncProvider>
  );
  return {
    get sync() {
      return latest;
    },
    rerender: () =>
      utils.rerender(
        <SyncProvider>
          <Harness
            onReady={(s) => {
              latest = s;
            }}
          />
        </SyncProvider>
      ),
  };
}

function flush(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

const someRecord: DailyRecord = {
  date: "2026-08-16",
  exercise: { done: true },
  study: { done: false },
  side_business: { done: false },
  life_rhythm: { done: false },
  nutrition: { logged: false },
};

const signedIn: AuthState = {
  status: "signed_in",
  accessToken: "token-abc",
  expiresAt: Date.now() + 3_600_000,
};

beforeEach(() => {
  syncDailyRecordMock.mockReset();
  getAccessTokenMock.mockClear();
  notifyReauthRequiredMock.mockClear();
  authRef.current = signedIn;
});

afterEach(() => {
  cleanup();
});

describe("SyncProvider: updateDailyRecordとoperation追跡", () => {
  it("updateDailyRecordが返すidでsyncing→syncedの状態遷移を追跡できる", async () => {
    let resolveSync!: () => void;
    syncDailyRecordMock.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveSync = resolve;
        })
    );

    const ctx = renderSync();
    let id!: string;
    await act(async () => {
      id = ctx.sync.updateDailyRecord("2026-08", "2026-08-16", (c) => c ?? someRecord);
      await flush();
    });

    expect(ctx.sync.operations[id]).toMatchObject({
      status: "syncing",
      yearMonth: "2026-08",
      date: "2026-08-16",
    });

    await act(async () => {
      resolveSync();
      await flush();
    });

    expect(ctx.sync.operations[id]).toMatchObject({ status: "synced" });
    expect(ctx.sync.hasUnsynced).toBe(false);
  });

  it("syncDailyRecordが通常のErrorで失敗した場合、operationはunsynced状態になりhasUnsyncedがtrueになる", async () => {
    syncDailyRecordMock.mockRejectedValue(new Error("network down"));

    const ctx = renderSync();
    let id!: string;
    await act(async () => {
      id = ctx.sync.updateDailyRecord("2026-08", "2026-08-16", (c) => c ?? someRecord);
      await flush();
    });

    expect(ctx.sync.operations[id]).toMatchObject({ status: "unsynced", error: "network down" });
    expect(ctx.sync.hasUnsynced).toBe(true);
  });

  it("syncDailyRecordがReauthRequiredErrorで失敗した場合、operationはreauth_required状態になる", async () => {
    syncDailyRecordMock.mockRejectedValue(new ReauthRequiredError());

    const ctx = renderSync();
    let id!: string;
    await act(async () => {
      id = ctx.sync.updateDailyRecord("2026-08", "2026-08-16", (c) => c ?? someRecord);
      await flush();
    });

    expect(ctx.sync.operations[id].status).toBe("reauth_required");
    expect(ctx.sync.hasUnsynced).toBe(true);
  });

  it("syncDailyRecordがNotAuthenticatedErrorで失敗した場合、operationはreauth_required状態になる", async () => {
    syncDailyRecordMock.mockRejectedValue(new NotAuthenticatedError());

    const ctx = renderSync();
    let id!: string;
    await act(async () => {
      id = ctx.sync.updateDailyRecord("2026-08", "2026-08-16", (c) => c ?? someRecord);
      await flush();
    });

    expect(ctx.sync.operations[id].status).toBe("reauth_required");
  });
});

describe("SyncProvider: retry()", () => {
  it("retry()は元のupdaterを使って再度syncDailyRecordを呼び出し、成功すればsynced状態になる", async () => {
    const updater = vi.fn((current: DailyRecord | undefined) => current ?? someRecord);
    syncDailyRecordMock.mockRejectedValueOnce(new Error("network down"));
    syncDailyRecordMock.mockResolvedValueOnce(undefined);

    const ctx = renderSync();
    let id!: string;
    await act(async () => {
      id = ctx.sync.updateDailyRecord("2026-08", "2026-08-16", updater);
      await flush();
    });
    expect(ctx.sync.operations[id].status).toBe("unsynced");

    await act(async () => {
      ctx.sync.retry(id);
      await flush();
    });

    expect(ctx.sync.operations[id].status).toBe("synced");
    expect(syncDailyRecordMock).toHaveBeenCalledTimes(2);
    // syncDailyRecord(tokenProvider, yearMonth, date, updater) の第4引数が元のupdaterであること
    expect(syncDailyRecordMock.mock.calls[1][3]).toBe(updater);
  });

  it("未知のoperation idに対するretry()は何も起こさない", async () => {
    const ctx = renderSync();

    await act(async () => {
      ctx.sync.retry("does-not-exist");
      await flush();
    });

    expect(syncDailyRecordMock).not.toHaveBeenCalled();
    expect(ctx.sync.operations).toEqual({});
  });
});

describe("SyncProvider: サインアウト時のクリア", () => {
  it("認証状態がsigned_outに遷移するとoperationsが全てクリアされる", async () => {
    syncDailyRecordMock.mockImplementation(() => new Promise<void>(() => {}));

    const ctx = renderSync();
    act(() => {
      ctx.sync.updateDailyRecord("2026-08", "2026-08-16", (c) => c ?? someRecord);
    });
    expect(Object.keys(ctx.sync.operations)).toHaveLength(1);

    authRef.current = { status: "signed_out" };
    await act(async () => {
      ctx.rerender();
      await flush();
    });

    expect(ctx.sync.operations).toEqual({});
  });

  it("サインアウト後にretry()を呼んでもクリアされたoperationは再実行されない", async () => {
    syncDailyRecordMock.mockRejectedValue(new Error("network down"));

    const ctx = renderSync();
    let id!: string;
    await act(async () => {
      id = ctx.sync.updateDailyRecord("2026-08", "2026-08-16", (c) => c ?? someRecord);
      await flush();
    });
    expect(ctx.sync.operations[id].status).toBe("unsynced");
    syncDailyRecordMock.mockClear();

    authRef.current = { status: "signed_out" };
    await act(async () => {
      ctx.rerender();
      await flush();
    });

    await act(async () => {
      ctx.sync.retry(id);
      await flush();
    });

    expect(syncDailyRecordMock).not.toHaveBeenCalled();
  });
});
