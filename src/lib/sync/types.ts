export type SyncStatus = "syncing" | "synced" | "unsynced" | "reauth_required";

export interface SyncOperation {
  id: string;
  yearMonth: string;
  date: string;
  status: SyncStatus;
  /** unsynced の場合のみ、直近の失敗理由（表示用の文字列） */
  error?: string;
}

export type SyncOperationsState = Readonly<Record<string, SyncOperation>>;

export type SyncAction =
  | { type: "OPERATION_STARTED"; id: string; yearMonth: string; date: string }
  | { type: "OPERATION_SUCCEEDED"; id: string }
  | { type: "OPERATION_FAILED"; id: string; error: string }
  | { type: "OPERATION_REAUTH_REQUIRED"; id: string }
  | { type: "OPERATIONS_CLEARED" };
