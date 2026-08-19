# 進捗report（2026-08-19時点）

正式な要件定義は `docs/requirements.md`、Google Cloud設定手順は `docs/setup-google-cloud.md` を参照。

---

## 1. 完了済みの作業

### Phase 0: 雛形・設計
- Next.js (App Router) + TypeScript strict + Tailwind CSS + shadcn/ui のプロジェクト雛形
- `src/lib/schema.ts`：日次レコード・目標設定のZodスキーマ（要件定義§3準拠）
- `src/lib/categories.ts`：5カテゴリの配色を一元定義（記録画面・ダッシュボードで共有）
- `docs/setup-google-cloud.md`：Google Cloud Console側の設定手順書
- 開発サーバーをport 3100に固定

### Phase 1: 認証 + Drive読み書き基盤
- `src/lib/auth/`：Google Identity Services（OAuth）による認証フロー
- `src/lib/drive/`：Drive APIクライアント（ファイル操作・フォルダ操作・クエリ）
- `src/lib/sync/`：楽観的更新 + 指数バックオフリトライ（1秒→3秒→9秒、計3回）、書き込みキュー、未同期状態の管理
- `src/components/auth/LoginStatus.tsx`：ログイン状態表示UI

### Phase 2（一部）: 記録画面・ダッシュボードのモックレイアウト
実データ連携（Drive読み書き）を行わない、UIの形を確認するためのモック実装。

- **記録画面（`/`）**：5カテゴリのカードUI
  - 運動・フィットネス：ワンタップ済/未 + 走行距離・消費カロリーの数値入力ダイアログ
  - 資格学習／ブログ・副業／生活リズム：ワンタップ済/未のみ
  - 食事・栄養：摂取カロリー・P/F/Cの数値入力ダイアログ
  - 各カードにストリーク🔥バッジ表示、タップ時のアニメーション（Framer Motion）
- **ダッシュボード画面（`/dashboard`）**：新規ルート
  - カテゴリ別ストリーク数値、カテゴリ別ヒートマップカレンダー（直近35日）
  - 走行距離の月間目標に対する進捗バー
  - 今日のPFC内訳ドーナツチャート、週間PFC推移の積み上げ棒グラフ（Recharts）
  - 週次/月次サマリーのテキストカード
- **共通**：2画面間を行き来するナビゲーションヘッダー（`src/components/layout/NavHeader.tsx`）
- 表示データは全て `src/lib/mock/` のダミーデータ（SSR/CSR一致のため日付・乱数は固定値・決定論的生成）
- coder → tester → reviewer のレビューサイクルを2周し最終承認済み（テスト256件 + todo1件、typecheck/lint/build全通過）

---

## 2. 作業予定（未着手）

### Phase 2（残り）: 記録画面の実データ接続
- モックの記録画面をDrive API（`src/lib/drive/`）・同期レイヤー（`src/lib/sync/`）に接続
- 数値入力に `src/lib/schema.ts` のZodバリデーション（負数・NaN弾き）を接続
- 未同期バッジ・手動再試行ボタンをUIに配線（`SyncProvider`は導入済みだが未接続）
- `ExerciseCard` / `NutritionCard` / `TapCategoryCard` のprops形状統一
- ログイン状態表示（`LoginStatus`）の配置見直し

### Phase 3: 集計ロジック
- ストリーク計算・月間進捗・PFC集計を `src/lib/stats/` に純粋関数として実装（現状 `.gitkeep` のみ）
- 各ロジックに単体テストを付与

### Phase 4: ダッシュボードの実データ接続
- モックのダッシュボードコンポーネント（現状ダミーデータをモジュール直参照）をprops経由の実データ描画に統一
- Phase 3の集計ロジックと接続

### Phase 5: Obsidianデイリーノートへのサマリー書き戻し
- ローカルファイルシステムのVaultへの書き込み方式を別途検討（Drive APIとは異なる技術検討が必要）

### スコープ外（実装しない）
- Samsung Health / あすけん / Health Connect 連携
- PWA・オフライン対応（IndexedDBキュー等）
- 複数ユーザー対応・共有機能

---

## 3. ユーザーが行うべき作業

### 3.1 Google Cloud Console側の設定（Phase 2実データ接続に必要、詳細は `docs/setup-google-cloud.md`）
1. Google Cloud Consoleでプロジェクトを作成し、Google Drive APIを有効化
2. OAuth同意画面を設定（User Type: 外部、公開ステータスは「テスト」のまま、テストユーザーに自分のGoogleアカウントを登録）
3. OAuthスコープに `drive.file`（アプリが作成したファイルのみアクセス）を設定
4. OAuthクライアントID を作成（アプリケーションの種類：ウェブアプリケーション、JavaScript生成元に `http://localhost:3100` を追加）
5. プロジェクトルートに `.env.local` を作成し、発行されたクライアントIDを `NEXT_PUBLIC_GOOGLE_CLIENT_ID` として設定

### 3.2 モックUIの動作確認・フィードバック
- `npm run dev` で `http://localhost:3100` の `/`（記録画面）と `/dashboard`（ダッシュボード）を開き、レイアウト・配色・操作感を確認
- 気になる点（カードの並び、色味、グラフの種類、情報量など）があればフィードバック

### 3.3 リポジトリ関連
- GitHubリポジトリ `git@github.com:tankazuki/my-habit-control.git` を `origin` として登録済み。今後の作業もこの進捗ファイルを都度更新してpushする運用とする
