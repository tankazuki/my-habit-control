/** サイレント更新に失敗し、ユーザーの再ログインが必要な場合に投げる */
export class ReauthRequiredError extends Error {
  constructor(message = "再ログインが必要です", options?: ErrorOptions) {
    super(message, options);
    this.name = "ReauthRequiredError";
  }
}

/** 未ログイン状態で getAccessToken() が呼ばれた場合に投げる */
export class NotAuthenticatedError extends Error {
  constructor(message = "ログインしていません", options?: ErrorOptions) {
    super(message, options);
    this.name = "NotAuthenticatedError";
  }
}
