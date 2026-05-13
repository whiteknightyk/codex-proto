# AGENTS.md

このファイルは、本リポジトリでコーディングCLIが作業する際の指針を示すものです。設計判断、コーディング規約、よくある落とし穴を記載しています。

---

## プロジェクト概要

**家族タスク報告アプリ(Web版 / React)**

家族間で定期的な家事タスク(ゴミ出し、食洗機、タオル交換など)の完了報告をLINE等で行う際の文面作成を補助する Web アプリ。

### コアコンセプト

**「報告は1タップ、コミュニケーションはLINEのまま」**

- 送信機能は持たない(クリップボードコピー + Web Share APIで既存チャットアプリに渡す)
- アカウント・サーバー・家族間データ同期は持たない(完全クライアントサイド)
- データはすべてブラウザの IndexedDB に保存

## 参考ドキュメント

- `designing.md` … 基本設計・詳細設計の全体像

設計判断の根拠が知りたい場合は、まず設計書を確認すること。設計書に書かれていない判断を新たに行う場合は、本ファイルに追記すること。

### 絶対条件

**「LINEで手打ちより速い」体験を維持すること。**

新機能を追加するときは、この条件を侵害しないか必ず確認すること。機能を足したくなる誘惑に勝つことが、このプロジェクトで最も重要な設計判断です。

---

## 技術スタック

| 用途 | 採用技術 |
|------|----------|
| フレームワーク | React 18+ |
| 言語 | TypeScript |
| ビルドツール | Vite |
| ルーティング | React Router v6 |
| 状態管理 | React Context + useReducer |
| スタイリング | Tailwind CSS |
| 永続化 | Dexie.js(IndexedDBラッパー) |
| 日付処理 | date-fns |
| ドラッグ&ドロップ | @dnd-kit/core |
| アイコン | lucide-react |
| PWA | vite-plugin-pwa |

### 採用しない技術と理由

- **localStorage** … 容量制限と同期APIによるパフォーマンス問題のため不採用。永続化は必ず Dexie.js 経由で IndexedDB を使う
- **Redux / MobX** … 状態が複雑でないため Context + useReducer で十分。MVPの間は導入しない
- **CSS-in-JS(styled-components等)** … Tailwind CSS で統一
- **dayjs / moment** … date-fns で統一(ツリーシェイク効率が良い)
- **react-beautiful-dnd** … メンテナンス停止のため @dnd-kit/core を使う

---

## ディレクトリ構成

```
src/
├── components/         # 再利用可能なUIコンポーネント
│   ├── TaskRow.tsx
│   ├── CheckBox.tsx
│   └── ...
├── pages/              # ルート対応ページ
│   ├── HomePage.tsx
│   ├── SettingsPage.tsx
│   ├── TaskEditorPage.tsx
│   ├── TemplateEditorPage.tsx
│   └── MessagePreviewPage.tsx
├── hooks/              # カスタムフック
│   ├── useTasks.ts
│   ├── useDailyState.ts
│   ├── useSettings.ts
│   └── ...
├── lib/                # ロジック層(純粋関数中心)
│   ├── frequency.ts    # 頻度計算・該当判定
│   ├── message.ts      # 文面生成
│   ├── storage.ts      # IndexedDB(Dexie)ラッパー
│   └── notification.ts # 通知管理
├── types/              # 型定義
│   └── index.ts
├── App.tsx
└── main.tsx
```

### 配置ルール

- **`lib/` のロジック関数は純粋関数として書く**。React依存・DOM依存・ストレージ依存を持たせない。これによりユニットテストが書きやすい(Storageラッパーは例外)
- **`hooks/` でロジック層とコンポーネントを繋ぐ**。コンポーネントから直接 `lib/storage.ts` を呼ばない
- **コンポーネントにビジネスロジックを書かない**。表示と入力ハンドリングに集中させる

---

## データモデル

### 型定義(src/types/index.ts)

```typescript
export interface Task {
  id: string;
  name: string;
  frequency: Frequency;
  displayOrder: number;
  isEnabled: boolean;
  reminderEnabled: boolean;
  reminderTime: string | null;      // "HH:MM"
  reminderText: string | null;
  createdAt: string;                // ISO 8601
  updatedAt: string;
}

export type Frequency =
  | { type: "daily" }
  | { type: "weekly"; daysOfWeek: number[] }     // 0=日, 6=土
  | { type: "everyNDays"; interval: number; baseDate: string }
  | { type: "monthlyByDate"; days: number[] }
  | { type: "monthlyByWeekday"; weeks: number[]; weekday: number }
  | { type: "once"; date: string }                 // 特定日1回のみ
  | { type: "irregular" };

export interface DailyState {
  date: string;                     // "YYYY-MM-DD"
  checkedTaskIds: string[];
  addedIrregularTaskIds: string[];
  messageSentAt: string | null;
}

export interface Template {
  id: string;
  name: string;
  header: string;
  taskLineFormat: string;
  footerAllDone: string;
  footerPartial: string;
  isActive: boolean;
}

export interface AppSettings {
  resetTime: string;                // "HH:MM" デフォルト "04:00"
  sendReminderEnabled: boolean;
  sendReminderTime: string;
  irregularSectionDefaultOpen: boolean;
  activeTemplateId: string;
  theme: "light" | "dark" | "system";
}
```

### 重要なデータ規約

- **日付文字列は `YYYY-MM-DD` 形式**(タイムゾーン非依存)
- **時刻は `HH:MM` 形式**(24時間表記)
- **ISO 8601 タイムスタンプは `createdAt` / `updatedAt` / `messageSentAt` で使用**
- **IDは UUID(v4)で生成**。`crypto.randomUUID()` を使う

---

## 設計上の重要な判断(変更時は必ず確認)

これらは「議論の末たどり着いた結論」であり、安易に変更すると体験が崩れます。変更が必要な場合は理由を明確にし、ユーザーに確認すること。

### UI/UX の判断

| 項目 | 採用した方針 | 触る前に注意 |
|------|--------------|--------------|
| 不定期タスクの追加 | 追加とチェックを同時実行 | 「追加→チェック」の2タップにしない |
| 完了タスクの表示 | リスト下部に自動移動 | 完全に非表示にしない(ユーザーが何をやったか確認したい) |
| 並び順 | 手動順 + 完了は下部 | 完了状態以外の自動ソート(優先度・カテゴリ等)を導入しない |
| 完了タスクのタップ領域 | 行全体 | チェックボックスのみにしない |
| メッセージ作成ボタン | 画面下部に常時固定 | スクロールで隠さない |
| 通知デフォルト | 全てオフ | デフォルトでオンにしない |
| 通知権限リクエスト | 初回起動時には聞かない | ユーザーがオンにした瞬間にのみリクエスト |
| ゲーミフィケーション | 一切なし | ポイント・バッジ・ストリーク・ランキングを追加しない |

### 機能スコープの判断

| 追加したくなる機能 | 採用判断 | 理由 |
|--------------------|----------|------|
| カテゴリ機能 | MVPでは不採用 | タスク数が少なく恩恵小、手動並び替えで代替可 |
| 優先度設定 | 不採用 | 家事は「やるかやらないか」の2択 |
| 家族間連携 | 不採用 | LINEを置き換えない方針、サーバー不要に保つ |
| アカウント機能 | 不採用 | プライバシー・運用簡素化 |
| 履歴・統計 | MVPでは不採用 | メインフローを埋もれさせる |
| カレンダー表示 | MVPでは不採用 | ホーム画面の主役はタスクリスト |

---

## 主要ロジックの実装方針

### 1. 頻度判定(lib/frequency.ts)

「あるタスクが特定の日付に表示されるか」を判定する純粋関数を中心に構成:

```typescript
export function shouldDisplayOnDate(
  frequency: Frequency,
  targetDate: Date
): boolean
```

- `daily` → 常に true
- `weekly` → `targetDate.getDay()` が `daysOfWeek` に含まれるか
- `everyNDays` → `baseDate` からの経過日数が `interval` の倍数か
- `monthlyByDate` → `targetDate.getDate()` が `days` に含まれるか
- `monthlyByWeekday` → 「第N週の特定曜日」を判定
- `once` → `date` と対象日の `YYYY-MM-DD` が一致するか
- `irregular` → 常に false(手動追加のみ)

**date-fns** を使って日付計算する。`Date` の直接演算はバグの温床になるため避ける。

#### エッジケース

- 「毎月31日」設定で 2月など該当日のない月 → その月の最終日に振り替え
- `everyNDays` でやり忘れた場合 → チェックされるまで翌日も表示し続ける(`shouldDisplayOnDate` ではなく、上位の表示判定で実装)

### 2. 文面生成(lib/message.ts)

```typescript
export function generateMessage(
  checkedTasks: Task[],
  todayTasks: Task[],
  template: Template,
  now: Date
): string
```

#### 処理フロー

1. テンプレートのヘッダーに変数を埋め込み
2. チェック済みタスクを `taskLineFormat` で繰り返し、改行結合
3. 全完了かどうか判定(`checkedTasks.length === todayTasks.length`)
4. フッターを選択(`footerAllDone` or `footerPartial`)
5. 各ブロックを空行で連結。空ブロックはスキップ

#### 変数置換ルール

| 変数 | 置換内容 |
|------|----------|
| `{タスク名}` | タスク名(行フォーマット内のみ) |
| `{日付}` | `M/d` 形式(例: `11/19`) |
| `{曜日}` | 日本語短縮(月、火、水...) |
| `{完了数}` | チェック数 |
| `{全タスク数}` | 今日のタスク総数 |
| `{時刻}` | `H:mm` 形式 |

未知の変数は**置換せずそのまま文字列出力**する(ユーザーの手打ちミスをエラーにしない)。

### 3. ストレージ(lib/storage.ts)

Dexie.js のスキーマ:

```typescript
import Dexie, { Table } from "dexie";

class AppDB extends Dexie {
  tasks!: Table<Task, string>;
  dailyStates!: Table<DailyState, string>;  // primary key: date
  templates!: Table<Template, string>;
  settings!: Table<AppSettings, string>;    // 1件のみ、key="default"

  constructor() {
    super("FamilyTaskReportDB");
    this.version(1).stores({
      tasks: "id, displayOrder",
      dailyStates: "date",
      templates: "id",
      settings: "key",
    });
  }
}

export const db = new AppDB();
```

#### マイグレーション

スキーマ変更時は `version` を上げて `upgrade` を定義。本番に出てからのデータを壊さないため、必ず後方互換を保つ。

### 4. 日次リセット(hooks/useDailyState.ts)

```typescript
// Visibility API でフォアグラウンド復帰を検出
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    checkAndResetDailyState();
  }
});
```

リセット判定ロジック:

1. 現在時刻と保存された `DailyState.date` の差を確認
2. 設定の `resetTime`(デフォルト04:00)を跨いでいれば新しい `DailyState` を作成
3. 旧 `DailyState` は破棄(MVP)/ 履歴保存(将来)

---

## スタイリング規約

### Tailwind CSS の使い方

- **基本はユーティリティクラスを直接記述**
- 同じパターンが3回以上出る場合は `@apply` でコンポーネントクラス化を検討
- `clsx` または `tailwind-merge` で条件付きクラスを管理

### カラーパレット

`tailwind.config.js` の `extend.colors` で定義し、ハードコードしない:

```javascript
colors: {
  accent: {
    DEFAULT: "...",  // メインアクション色(LINEに馴染む緑系を想定)
    hover: "...",
    disabled: "...",
  },
}
```

### モバイル最適化

- **フォントサイズはタスク名 16px 以上**(モバイルブラウザのズーム抑止)
- **タップ領域は min-height: 48px**(Material Design ガイドライン)
- **`100dvh` を使う**。`100vh` はモバイルブラウザのアドレスバーで誤動作する
- **`env(safe-area-inset-bottom)` で iOS の下端ジェスチャー領域を回避**

### ダークモード

`prefers-color-scheme` メディアクエリで自動切替。`tailwind.config.js` で `darkMode: "media"` を設定。ユーザー設定で上書きする場合は `darkMode: "class"` に切り替え、`<html>` に `dark` クラスを付与する方式へ移行。

---

## ルーティング規約

| パス | ページ |
|------|-------|
| `/` | HomePage |
| `/preview` | MessagePreviewPage |
| `/settings` | SettingsPage |
| `/settings/tasks` | TaskListPage |
| `/settings/tasks/new` | TaskEditorPage(新規) |
| `/settings/tasks/:id` | TaskEditorPage(編集) |
| `/settings/template` | TemplateEditorPage |

ホーム画面からのナビゲーションは**設定アイコン1箇所のみ**。複雑なナビゲーションを増やさないこと。

---

## Web API の扱い

### Clipboard API

```typescript
async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
```

- **HTTPS 必須**(開発時は `localhost` で動作する)
- 失敗時のフォールバック UI を必ず用意する(`textarea` + `document.execCommand("copy")` は非推奨だが古いブラウザ向けの最終手段)

### Web Share API

```typescript
async function share(text: string): Promise<void> {
  if (navigator.share) {
    try {
      await navigator.share({ text });
    } catch (err) {
      // AbortError(ユーザーキャンセル)は無視
      if ((err as Error).name !== "AbortError") throw err;
    }
  } else {
    await copyToClipboard(text);
    // トースト等で「コピーしました」を表示
  }
}
```

- PC ブラウザでは多くが未対応 → クリップボードコピーにフォールバック
- `AbortError` は正常なキャンセル動作なのでエラー扱いしない

### Notification API

```typescript
async function requestNotificationPermission(): Promise<boolean> {
  if (!("Notification" in window)) return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;
  const result = await Notification.requestPermission();
  return result === "granted";
}
```

- **MVPでは「アプリ内バナー方式」を採用**。OS通知は PWA 成熟後に追加
- 権限リクエストは**ユーザーが通知をオンにした瞬間に呼ぶ**。初回起動時に呼ばない

### Vibration API

```typescript
if ("vibrate" in navigator) {
  navigator.vibrate(10);  // 軽い触覚フィードバック
}
```

- iOS Safari は未対応(silent fail)
- 過剰に使うとバッテリー消費・煩わしさになる。チェック時のみに留める

---

## ドラッグ&ドロップ実装

`@dnd-kit/core` + `@dnd-kit/sortable` を使う。

```typescript
import { DndContext, closestCenter } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
```

### タッチデバイス対応

`PointerSensor` を使い、`activationConstraint: { distance: 8 }` を設定。長押し検出には `TouchSensor` の `delay` オプションを使う:

```typescript
useSensor(TouchSensor, {
  activationConstraint: { delay: 250, tolerance: 5 },
})
```

これにより、ホーム画面ではタップでチェック、長押しでドラッグという挙動を両立できる。

---

## よくある落とし穴と対処

### 1. IndexedDB の Promise 漏れ

Dexie の操作は非同期。`await` を忘れると後続処理がデータなしで実行される。**hooks内では必ず `await` を付ける**こと。

### 2. 日付の文字列化

`new Date().toISOString()` は UTC を出すため、日本時間で日付計算するとズレる可能性がある。**日付文字列は `date-fns` の `format(date, "yyyy-MM-dd")` を使う**こと。

### 3. リセット時刻の境界

「04:00 リセット」の場合、03:59 までは前日扱い、04:00 以降は当日扱い。境界判定は単純比較ではバグるので、専用のユーティリティ関数を作る。

### 4. Service Worker のキャッシュ更新

`vite-plugin-pwa` を使うと自動更新されるが、ユーザーが画面を開きっぱなしの場合に古いコードが残る。アップデート検知時にトーストで「新しいバージョンが利用可能です」と通知する仕組みを入れる。

### 5. iOS Safari の制約

- `100vh` バグ → `100dvh` を使う
- ホーム画面追加の `beforeinstallprompt` が未対応 → 独自の手順案内を用意
- Web Push は iOS 16.4+ かつ PWA インストール時のみ動作

### 6. React の Strict Mode で副作用が2回実行される

開発時に `useEffect` が2回呼ばれて IndexedDB に重複データが入ることがある。`useEffect` 内では**冪等な処理**(同じ操作を2回しても結果が同じ)を書くこと。

### 7. Tailwind の Purge 漏れ

動的にクラス名を生成すると(`bg-${color}`)、Tailwind がビルド時に検出できず本番でスタイルが消える。**完全なクラス名を文字列として書く**こと。

---

## テストの方針

### MVP段階

- **`lib/` の純粋関数はユニットテスト必須**(Vitest)
  - 頻度判定(`shouldDisplayOnDate`)
  - 文面生成(`generateMessage`)
  - 変数置換
- **コンポーネントテストは最小限**。重要なフロー(チェック→文面生成→コピー)のみ
- **E2Eテストは MVP では不要**

### テストツール

- ユニットテスト: Vitest
- コンポーネントテスト: React Testing Library(必要に応じて)

---

## コーディング規約

### 命名

- コンポーネント: PascalCase(`TaskRow.tsx`)
- フック: camelCase + `use` プレフィックス(`useTasks.ts`)
- ロジック関数: camelCase(`generateMessage`)
- 型: PascalCase(`Task`, `Frequency`)
- 定数: SCREAMING_SNAKE_CASE(`DEFAULT_RESET_TIME`)

### TypeScript

- **`any` を使わない**。やむを得ない場合は `unknown` + 型ガード
- **`strict: true` を維持**
- **不要な `interface` の `extends` チェーンを作らない**。シンプルな型定義を優先

### React

- **関数コンポーネントのみ**(クラスコンポーネント禁止)
- **`React.FC` は使わない**(子要素型の暗黙付与など副作用があるため)
- **デフォルト export ではなく named export を使う**(リファクタ時の追跡性向上)
- **`useState` の初期値が重い場合は遅延初期化**(`useState(() => ...)`)

### 言語

- **UI文言は日本語**
- **コードコメントは日本語可**(プロジェクトの主言語が日本語のため)
- **コミットメッセージは日本語可、ただし慣例的に英語のプレフィックス推奨**(`feat: タスク追加機能を実装`)

---

## 開発コマンド

```bash
# 開発サーバー起動
npm run dev

# プロダクションビルド
npm run build

# プロダクションビルドのプレビュー
npm run preview

# 型チェック
npm run typecheck

# Lint
npm run lint

# テスト
npm run test
```

---

## プルリクエストのチェックリスト

実装変更時に以下を確認:

- [ ] 「LINEで手打ちより速い」を侵害していないか
- [ ] ホーム画面のメインフロー(チェック→送信)を埋もれさせていないか
- [ ] 通知をデフォルトオンにしていないか
- [ ] ゲーミフィケーション要素を追加していないか
- [ ] ロジック層を `lib/` に置き、純粋関数として実装しているか
- [ ] 型エラーがないか(`npm run typecheck`)
- [ ] 変更したロジック関数にテストを追加したか
- [ ] モバイル縦画面で動作確認したか

---


*このファイルは Claude Code の作業指針であり、設計の決定版ではありません。新しい判断や変更があった場合は、このファイルと設計書の両方を更新してください。*
