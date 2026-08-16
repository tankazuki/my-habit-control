# 習慣化ダッシュボード（Habit Dashboard）

個人用ライフログ横断ダッシュボード。運動・学習・副業・生活リズム・食事の5カテゴリの習慣を記録・可視化する。

**正式な要件定義は `docs/requirements.md` にある。実装判断に迷ったら必ずここに立ち返ること。**

## プロジェクトの絶対条件

- 利用者は1名のみ。独自の会員システム・認証システスは作らない（Googleログインのみ）
- 自前バックエンドサーバーは持たない。データレイヤーはGoogle Drive API直叩き
- 最優先はスマホでの記録の簡単さ（ワンタップ記録）と可視化のわかりやすさ
- ストリーク判定は「記録したか」のみ。数値の良し悪し（食べ過ぎ等）は絶対に判定に含めない

## 技術スタック

- Next.js (App Router) / TypeScript strict
- Tailwind CSS + shadcn/ui + Framer Motion
- Google Identity Services (OAuth) + Google Drive REST API v3
- グラフ: Recharts（ドーナツ・積み上げ棒・ヒートマップ）
- 状態管理: React標準（useState/useReducer + Context）で開始。Zustand等の導入はレビュアー承認が必要
- テスト: Vitest + React Testing Library

## データ設計（要件定義 §3 準拠）

- 月次JSONファイル `habits/2026-08.json` をDriveに保存（日次レコードの配列）
- 目標設定は `habits/goals.json`（月別キー、走行距離の月間目標）
- スキーマの正は `src/lib/schema.ts` に置き、Zodでバリデーションする

## アーキテクチャ規約

- Drive API呼び出しは `src/lib/drive/` に集約。UIコンポーネントから直接fetchしない
- 書き込みは楽観的更新 + 指数バックオフリトライ（1s→3s→9s、3回）。失敗時は未同期バッジ+手動再試行
- 集計ロジック（ストリーク計算・月間進捗・PFC集計）は `src/lib/stats/` に純粋関数として実装し、必ず単体テストを付ける
- カテゴリ配色は `src/lib/categories.ts` に一元定義（記録画面とダッシュボードで同色を使う）

## ワークフロー（サブエージェント運用）

メインセッション（Opus）はオーケストレーターに徹する。実装コードを直接書かず、以下に委譲する：

1. **coder** に実装タスクを委譲（1タスク = 1機能単位に分割してから）
2. coderの成果は必ず **tester** にテスト作成・実行させる
3. テスト通過後、必ず **reviewer** にレビューさせる
4. reviewerの指摘は coder に差し戻して修正。承認が出るまで次のタスクに進まない

## 実装フェーズ

- **Phase 0**: プロジェクト雛形、スキーマ定義（Zod）、カテゴリ定義、Google Cloud設定手順書
- **Phase 1**: OAuth認証フロー + Drive読み書きレイヤー（リトライ込み）
- **Phase 2**: 記録画面（ワンタップ4カテゴリ + 数値入力2カテゴリ）
- **Phase 3**: 集計ロジック（ストリーク・月間進捗・PFC）※純粋関数 + テスト
- **Phase 4**: ダッシュボード（ヒートマップ・進捗バー・ドーナツ・積み上げ棒・サマリー）
- **Phase 5**: Obsidianデイリーノートへのサマリー書き戻し
- 各フェーズ完了時にユーザーへ動作確認を依頼してから次へ進む

## スコープ外（実装しないこと）

- Samsung Health / あすけん / Health Connect 連携
- PWA・オフライン対応（IndexedDBキュー等）
- 複数ユーザー対応・共有機能
