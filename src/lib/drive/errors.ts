/**
 * 401以外のDrive APIエラー（ネットワークエラー・5xx等）。
 * リトライ自体は1-3のスコープのため、ここでは投げるところまで。
 */
export class DriveApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number, options?: ErrorOptions) {
    super(message, options);
    this.name = "DriveApiError";
    this.status = status;
  }
}
