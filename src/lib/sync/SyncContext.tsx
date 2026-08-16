"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { NotAuthenticatedError, ReauthRequiredError } from "@/lib/auth/errors";
import { syncDailyRecord, type DailyRecordUpdater } from "./dailyRecordSync";
import { initialSyncOperationsState, syncOperationsReducer } from "./reducer";
import type { SyncOperationsState } from "./types";
import { createKeyedQueue } from "./writeQueue";

interface SyncContextValue {
  /** operation id をキーとした同期状態一覧 */
  operations: SyncOperationsState;
  /** 未同期（unsynced/reauth_required）の操作が1件でもあるか */
  hasUnsynced: boolean;
  /**
   * 1レコード分の変更を渡すと、楽観的な状態更新〜Driveへのリトライ付き書き込み〜
   * 同期状態の反映までを一括で行う。戻り値の operation id で個別の状態を追跡できる。
   */
  updateDailyRecord: (yearMonth: string, date: string, updater: DailyRecordUpdater) => string;
  /** unsynced/reauth_required な操作を手動で再試行する */
  retry: (operationId: string) => void;
}

const SyncContext = createContext<SyncContextValue | null>(null);

let operationCounter = 0;
function nextOperationId(): string {
  operationCounter += 1;
  return `op-${Date.now()}-${operationCounter}`;
}

export function SyncProvider({ children }: { children: ReactNode }) {
  const { state: authState, getAccessToken, notifyReauthRequired } = useAuth();
  const [operations, dispatch] = useReducer(syncOperationsReducer, initialSyncOperationsState);

  const queueRef = useRef(createKeyedQueue());
  // 手動再試行のために、operation idごとに元のupdaterクロージャを保持する。
  // 値そのものではなく関数で持つのは、再試行時に必ずDriveを読み直してからマージするため
  // （古いスナップショットの再送を避ける）。
  const pendingUpdatersRef = useRef(
    new Map<string, { yearMonth: string; date: string; updater: DailyRecordUpdater }>()
  );

  useEffect(() => {
    if (authState.status === "signed_out") {
      pendingUpdatersRef.current.clear();
      dispatch({ type: "OPERATIONS_CLEARED" });
    }
  }, [authState.status]);

  const runOperation = useCallback(
    (id: string, yearMonth: string, date: string, updater: DailyRecordUpdater) => {
      dispatch({ type: "OPERATION_STARTED", id, yearMonth, date });
      queueRef.current
        .enqueue(yearMonth, () => syncDailyRecord(getAccessToken, yearMonth, date, updater))
        .then(() => {
          dispatch({ type: "OPERATION_SUCCEEDED", id });
        })
        .catch((error: unknown) => {
          if (error instanceof ReauthRequiredError || error instanceof NotAuthenticatedError) {
            dispatch({ type: "OPERATION_REAUTH_REQUIRED", id });
            // GIS経由のサイレント更新を介さない401等の場合、AuthContext側は
            // signed_inのまま止まっているため、ここから明示的に連動させる。
            notifyReauthRequired();
            return;
          }
          dispatch({
            type: "OPERATION_FAILED",
            id,
            error: error instanceof Error ? error.message : "同期に失敗しました",
          });
        });
    },
    [getAccessToken, notifyReauthRequired]
  );

  const updateDailyRecord = useCallback(
    (yearMonth: string, date: string, updater: DailyRecordUpdater): string => {
      const id = nextOperationId();
      pendingUpdatersRef.current.set(id, { yearMonth, date, updater });
      runOperation(id, yearMonth, date, updater);
      return id;
    },
    [runOperation]
  );

  const retry = useCallback(
    (operationId: string) => {
      const pending = pendingUpdatersRef.current.get(operationId);
      if (!pending) return;
      // 再試行ボタン連打による二重書き込みを防ぐ（syncing中は何もしない）
      if (operations[operationId]?.status === "syncing") return;
      runOperation(operationId, pending.yearMonth, pending.date, pending.updater);
    },
    [runOperation, operations]
  );

  const hasUnsynced = useMemo(
    () =>
      Object.values(operations).some(
        (op) => op.status === "unsynced" || op.status === "reauth_required"
      ),
    [operations]
  );

  const value = useMemo<SyncContextValue>(
    () => ({ operations, hasUnsynced, updateDailyRecord, retry }),
    [operations, hasUnsynced, updateDailyRecord, retry]
  );

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSync(): SyncContextValue {
  const ctx = useContext(SyncContext);
  if (!ctx) {
    throw new Error("useSync must be used within a SyncProvider");
  }
  return ctx;
}
