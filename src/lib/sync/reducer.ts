import type { SyncAction, SyncOperationsState } from "./types";

export const initialSyncOperationsState: SyncOperationsState = {};

/**
 * 同期状態の純粋なreducer。GIS/Drive/fetchへの参照は一切含まない。
 * 未知のoperation idへのSUCCEEDED/FAILED/REAUTH_REQUIREDは無視する（防御的）。
 */
export function syncOperationsReducer(
  state: SyncOperationsState,
  action: SyncAction
): SyncOperationsState {
  switch (action.type) {
    case "OPERATION_STARTED":
      return {
        ...state,
        [action.id]: {
          id: action.id,
          yearMonth: action.yearMonth,
          date: action.date,
          status: "syncing",
        },
      };

    case "OPERATION_SUCCEEDED": {
      const existing = state[action.id];
      if (!existing) return state;
      return {
        ...state,
        [action.id]: { ...existing, status: "synced", error: undefined },
      };
    }

    case "OPERATION_FAILED": {
      const existing = state[action.id];
      if (!existing) return state;
      return {
        ...state,
        [action.id]: { ...existing, status: "unsynced", error: action.error },
      };
    }

    case "OPERATION_REAUTH_REQUIRED": {
      const existing = state[action.id];
      if (!existing) return state;
      return {
        ...state,
        [action.id]: { ...existing, status: "reauth_required", error: undefined },
      };
    }

    case "OPERATIONS_CLEARED":
      return initialSyncOperationsState;

    default:
      return state;
  }
}
