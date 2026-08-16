interface DriveApiErrorOptions {
  /** エラーレスポンスの本文（デバッグ用。JSONでないこともあるためテキストのまま保持） */
  body?: string;
  cause?: unknown;
}

/**
 * 401以外のDrive APIエラー（ネットワークエラー・5xx等）。
 * status を見て1-3のリトライ機構が対象可否を判定する。
 */
export class DriveApiError extends Error {
  readonly status: number;
  readonly body?: string;

  constructor(message: string, status: number, options?: DriveApiErrorOptions) {
    super(message, options?.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = "DriveApiError";
    this.status = status;
    this.body = options?.body;
  }
}
