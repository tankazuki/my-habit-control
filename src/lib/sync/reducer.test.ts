import { describe, it, expect } from "vitest";
import { initialSyncOperationsState, syncOperationsReducer } from "./reducer";
import type { SyncOperationsState } from "./types";

describe("syncOperationsReducer", () => {
  it("OPERATION_STARTEDで新規operationがsyncing状態で追加される", () => {
    const next = syncOperationsReducer(initialSyncOperationsState, {
      type: "OPERATION_STARTED",
      id: "op-1",
      yearMonth: "2026-08",
      date: "2026-08-16",
    });

    expect(next).toEqual({
      "op-1": { id: "op-1", yearMonth: "2026-08", date: "2026-08-16", status: "syncing" },
    });
  });

  it("OPERATION_STARTEDは既存の同idエントリを上書きし、errorはクリアされる（手動再試行時）", () => {
    const state: SyncOperationsState = {
      "op-1": {
        id: "op-1",
        yearMonth: "2026-08",
        date: "2026-08-16",
        status: "unsynced",
        error: "boom",
      },
    };

    const next = syncOperationsReducer(state, {
      type: "OPERATION_STARTED",
      id: "op-1",
      yearMonth: "2026-08",
      date: "2026-08-16",
    });

    expect(next["op-1"]).toEqual({
      id: "op-1",
      yearMonth: "2026-08",
      date: "2026-08-16",
      status: "syncing",
    });
    expect(next["op-1"].error).toBeUndefined();
  });

  it("OPERATION_SUCCEEDEDでstatusがsyncedになりerrorがクリアされる", () => {
    const state: SyncOperationsState = {
      "op-1": { id: "op-1", yearMonth: "2026-08", date: "2026-08-16", status: "syncing" },
    };

    const next = syncOperationsReducer(state, { type: "OPERATION_SUCCEEDED", id: "op-1" });

    expect(next["op-1"]).toEqual({
      id: "op-1",
      yearMonth: "2026-08",
      date: "2026-08-16",
      status: "synced",
      error: undefined,
    });
  });

  it("OPERATION_FAILEDでstatusがunsyncedになりerrorがセットされる", () => {
    const state: SyncOperationsState = {
      "op-1": { id: "op-1", yearMonth: "2026-08", date: "2026-08-16", status: "syncing" },
    };

    const next = syncOperationsReducer(state, {
      type: "OPERATION_FAILED",
      id: "op-1",
      error: "network error",
    });

    expect(next["op-1"]).toMatchObject({ status: "unsynced", error: "network error" });
  });

  it("OPERATION_REAUTH_REQUIREDでstatusがreauth_requiredになりerrorはクリアされる", () => {
    const state: SyncOperationsState = {
      "op-1": {
        id: "op-1",
        yearMonth: "2026-08",
        date: "2026-08-16",
        status: "unsynced",
        error: "boom",
      },
    };

    const next = syncOperationsReducer(state, {
      type: "OPERATION_REAUTH_REQUIRED",
      id: "op-1",
    });

    expect(next["op-1"]).toEqual({
      id: "op-1",
      yearMonth: "2026-08",
      date: "2026-08-16",
      status: "reauth_required",
      error: undefined,
    });
  });

  it("OPERATIONS_CLEAREDで状態が空オブジェクトに戻る", () => {
    const state: SyncOperationsState = {
      "op-1": {
        id: "op-1",
        yearMonth: "2026-08",
        date: "2026-08-16",
        status: "unsynced",
        error: "boom",
      },
      "op-2": { id: "op-2", yearMonth: "2026-08", date: "2026-08-17", status: "syncing" },
    };

    const next = syncOperationsReducer(state, { type: "OPERATIONS_CLEARED" });

    expect(next).toEqual({});
  });

  it("未知のidへのOPERATION_SUCCEEDEDは無視され状態が変わらない", () => {
    const state = initialSyncOperationsState;
    const next = syncOperationsReducer(state, { type: "OPERATION_SUCCEEDED", id: "unknown" });
    expect(next).toBe(state);
  });

  it("未知のidへのOPERATION_FAILEDは無視され状態が変わらない", () => {
    const state = initialSyncOperationsState;
    const next = syncOperationsReducer(state, {
      type: "OPERATION_FAILED",
      id: "unknown",
      error: "x",
    });
    expect(next).toBe(state);
  });

  it("未知のidへのOPERATION_REAUTH_REQUIREDは無視され状態が変わらない", () => {
    const state = initialSyncOperationsState;
    const next = syncOperationsReducer(state, {
      type: "OPERATION_REAUTH_REQUIRED",
      id: "unknown",
    });
    expect(next).toBe(state);
  });

  it("あるoperationへの操作は他のoperationの状態に影響しない", () => {
    const state: SyncOperationsState = {
      "op-1": { id: "op-1", yearMonth: "2026-08", date: "2026-08-16", status: "syncing" },
      "op-2": { id: "op-2", yearMonth: "2026-08", date: "2026-08-17", status: "syncing" },
    };

    const next = syncOperationsReducer(state, { type: "OPERATION_SUCCEEDED", id: "op-1" });

    expect(next["op-2"]).toBe(state["op-2"]);
  });
});
