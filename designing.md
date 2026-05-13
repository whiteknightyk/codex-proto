# 家族タスク報告アプリ 設計書(Webアプリ / React版)

## 目次

1. プロジェクト概要
2. 基本設計
   - 2.1 コンセプト
   - 2.2 主要機能
   - 2.3 設計方針
3. 詳細設計
   - 3.1 画面構成
   - 3.2 ホーム画面レイアウト
   - 3.3 タスク並び順ロジック
   - 3.4 不定期タスクの追加表示
   - 3.5 タスク頻度設定
   - 3.6 文面生成テンプレート
   - 3.7 通知・リマインダー
4. データ構造
5. 技術スタック・実装方針
6. PWA対応
7. MVP範囲と将来拡張

---

## 1. プロジェクト概要

### 背景

家族間で定期的な家事タスク(ゴミ出し、食洗機、タオル交換、段ボール処分など)の完了報告を、LINEで毎回手打ちしている。タスク名と「完了」「全て終えました」といった文面を、簡単に・素早く・温かみを残したまま送れるようにしたい。

### ゴール

- 定期タスクをワンタップでチェックし、完了報告メッセージを自動生成する
- 生成された文面をクリップボードコピーまたはWeb Share APIでLINE等に送信する
- 家族内のコミュニケーション(LINEでのやり取り)を置き換えるのではなく、報告作成を補助する

### 想定ユーザー

- スマートフォン(主にAndroid / iOS)のブラウザでアクセスする想定
- PWAとしてホーム画面に追加して使用可能
- 日本語ユーザー(まずは日本市場想定)

---

## 2. 基本設計

### 2.1 コンセプト

**「報告は1タップ、コミュニケーションはLINEのまま」**

このアプリは送信機能を内包しない。生成されるのは「文面」であり、最終的な送信はユーザーが普段使うチャットアプリ(LINE、SMS、Slack等)で行う。

Web版の利点:

- インストール不要(URLで即利用可能)
- マルチデバイス対応(PC・スマホ・タブレット)
- PWAとしてホーム画面に追加すればネイティブアプリ風の体験

### 2.2 主要機能

1. **定期タスクの登録・管理** … 頻度や担当を設定して登録
2. **今日のタスク一覧表示** … 当日該当するタスクのみ自動抽出
3. **ワンタップでのチェック** … 完了したタスクにチェックを入れる
4. **不定期タスクの追加表示** … 必要時に呼び出して報告
5. **文面の自動生成** … チェックしたタスクをテンプレートに従って文面化
6. **クリップボードコピー & Web Share API連携** … LINE等への送信を補助
7. **タスク単位のリマインダー通知**(任意 / PWAインストール時)

### 2.3 設計方針

#### モバイルファースト

スマートフォンでの利用が主用途。レスポンシブ対応はするが、**まずスマホ縦画面で最適化**する。

#### シンプルさを最優先

家事報告は「毎日同じことを最短手数でやる」用途。**「LINEで手打ちより速い」**を絶対条件とする。

#### ローカル完結

データはすべてブラウザのローカルストレージ(IndexedDB)に保存。サーバー・アカウント・家族間データ同期は持たない。

#### ゲーミフィケーションを避ける

ポイント、バッジ、ストリーク、ランキングなどは家事に「義務感」を持ち込むため、デフォルトでは実装しない。

#### プレッシャーを与えない通知

通知はデフォルトオフ、必要なものだけユーザーがオプトインで設定。PWAインストール時のみ機能。

---

## 3. 詳細設計

### 3.1 画面構成

ルーティングは以下の通り。SPA(Single Page Application)として実装。

| パス | コンポーネント | 役割 |
|------|----------------|------|
| `/` | HomePage | ホーム画面(今日のタスク) |
| `/preview` | MessagePreviewPage | 生成文面の確認・コピー・共有 |
| `/settings` | SettingsPage | 設定メニュー |
| `/settings/tasks` | TaskListPage | タスク一覧・並び替え |
| `/settings/tasks/new` | TaskEditorPage | 新規タスク作成 |
| `/settings/tasks/:id` | TaskEditorPage | 既存タスク編集 |
| `/settings/template` | TemplateEditorPage | 文面テンプレート編集 |

### 3.2 ホーム画面レイアウト

#### 全体構造

```
┌─────────────────────────┐
│  ヘッダー(日付・設定)   │ ← 固定(position: sticky)
├─────────────────────────┤
│                         │
│  タスクリスト            │ ← スクロール領域
│  (未完了 → 完了)        │
│                         │
│  追加タスクセクション    │
│                         │
├─────────────────────────┤
│  メッセージ作成ボタン    │ ← 固定(position: fixed bottom)
└─────────────────────────┘
```

レイアウトはFlexbox or Grid で実装。高さは `100dvh`(動的ビューポート高)を使ってモバイルブラウザのアドレスバー問題に対応。

#### ヘッダー

- 今日の日付(月/日 + 曜日)を中央寄せ表示
- 設定アイコン(歯車 / hamburger メニュー)を右上に小さく配置

#### タスクリスト

各タスク行の構成:

- 左: チェックボックス(`<button>` 要素で実装、行全体をクリック可能に)
- 中央: タスク名
- 右: 任意で頻度のラベル

**視覚状態**

- 未完了: 通常文字色
- 完了済み: 薄いグレー + 取り消し線、完了エリアに自動移動

**タップ領域**

`min-height: 48px`(Material Design ガイドラインに準拠したタッチターゲット)。

#### 完了済みエリア

未完了の下に区切り線で分離。多くなった場合は折りたたみ可能。

#### 追加タスクセクション

不定期タスクの呼び出し口。デフォルトは折りたたみ(`<details>` 要素 or 自前実装)。

#### メッセージ作成ボタン

画面下部に固定。`position: fixed; bottom: 0` + `env(safe-area-inset-bottom)` で iOSの下端ジェスチャー領域を回避。

- チェック数0: `disabled` 属性で非活性
- 1個以上: 活性(アクセントカラー)

#### スタイリング

- **CSS**: Tailwind CSS推奨(モバイル対応のユーティリティが充実)
- **配色**: ライトモード/ダークモード対応(`prefers-color-scheme` メディアクエリ)
- **タイポグラフィ**: システムフォントスタック(`-apple-system, BlinkMacSystemFont, "Segoe UI", "Hiragino Sans", "Noto Sans JP", sans-serif`)
- **アクセント**: 落ち着いた緑 or 青(LINEに馴染む配色)

#### フォントサイズ

- タスク名: 16px(モバイルブラウザのズーム抑止)
- ヘッダー日付: 18〜20px
- ボタン文字: 16px Semibold

#### フィードバック

- チェック時: CSSトランジション(0.2〜0.3秒)で完了エリアに移動アニメーション
- 触覚: `navigator.vibrate(10)` で軽い振動(対応ブラウザのみ)

#### エンプティ状態

- タスク未登録時: 中央に案内と「タスクを追加」ボタン
- 今日該当なしの場合: 「今日のタスクはありません」、追加セクションは利用可

### 3.3 タスク並び順ロジック

#### 基本方針

ハイブリッド方式: 手動並び順 + 完了状態による自動下部移動。

#### 優先順位

1. 未完了の定期タスク(手動順)
2. 完了済みの定期タスク(完了順)
3. 区切り線
4. 不定期タスクの候補一覧
5. 追加されて完了したタスク

#### 手動並び替えUI

タスク一覧画面で実装。Web上でのドラッグ操作は実装コストがかかるため、以下の選択肢:

**案A: ライブラリ使用**
`@dnd-kit/core` or `react-beautiful-dnd` を使用してドラッグ&ドロップ実装。タッチデバイス対応も込み。**推奨**。

**案B: ボタン操作**
各タスク行に「上へ」「下へ」ボタンを配置。実装は単純だが、操作感は劣る。

#### 新規タスクの挿入位置

未完了リスト最下部に追加。

### 3.4 不定期タスクの追加表示

#### 動線

1. ホーム下部「他のタスクを追加 ▼」をタップ → 展開
2. 候補から該当タスクの◯マークをタップ
3. **追加とチェックが同時実行**
4. 必要に応じて他もチェック → メッセージ作成

#### 設計意図

不定期タスクの追加動機はほぼ100%「やったから報告したい」ケース。1タップで完結する設計。

#### 取り消し

追加されたタスクをスワイプ or 長押し → 削除。Webではスワイプ実装が難しい場合、ホバー時/タップ時に表示する「外す」ボタンで代替。

#### 視覚的区別

⊕アイコンを付与。文面生成時には区別しない。

#### 「新しいタスクを作成」ボタン

展開エリアの最下部に配置。クリックで `/settings/tasks/new` へ遷移、または モーダルで簡易作成。

### 3.5 タスク頻度設定

#### 頻度パターン(プリセット選択方式)

| プリセット | 説明 | 詳細設定 |
|------------|------|----------|
| 毎日 | 毎日表示 | なし |
| 特定の曜日 | 指定曜日に表示 | 月〜日の複数選択 |
| N日ごと | 一定間隔で表示 | 間隔(1〜30日)+ 基準日 |
| 月に数回 | 月内の特定日に表示 | 日付指定 or 第N週の曜日指定 |
| 特定日 | 指定した1日だけ表示 | YYYY-MM-DD形式の日付 |
| 不定期(手動) | 手動でのみ呼び出し | なし |

#### 設定UI

タスク編集画面で、プリセットボタン群 → 選択により下部に詳細設定が展開。デフォルトは「毎日」。

#### プレビュー表示

設定下部に「次回表示: 11/20(木)」のように直近の表示予定を出す。

#### 日付計算ライブラリ

`date-fns`(軽量・関数型API)を推奨。タイムゾーンを意識する場合は `date-fns-tz`。

#### エッジケース

- N日ごとでスキップ: チェックされるまで翌日も表示
- 毎月31日: 該当日がない月は最終日に振り替え
- 祝日: MVPでは特別対応なし

### 3.6 文面生成テンプレート

#### テンプレート構造

3ブロックに分解:

1. **ヘッダー**(任意)
2. **タスクリスト本体**
3. **フッター**(全完了時 / 一部完了時で別)

#### プレースホルダー(変数)

| 変数 | 内容 |
|------|------|
| `{タスク名}` | タスク名 |
| `{日付}` | 今日の日付 |
| `{曜日}` | 曜日 |
| `{完了数}` | チェック数 |
| `{全タスク数}` | 今日のタスク総数 |
| `{時刻}` | メッセージ作成時刻 |

「変数を挿入」ボタンから選択。

#### 編集画面UI

上半分に3セクションの編集欄、下半分にリアルタイムプレビュー。React の `useMemo` でプレビューを差分計算。

#### プリセット

1. **シンプル**(デフォルト)
2. **完了マーク付き**(✅ 絵文字)
3. **進捗表示付き**(日付・進捗)
4. **カジュアル**(短文・口語)

#### 文面生成ロジック

```
function generateMessage(checkedTasks, allTasks, template, date):
    header = replaceVariables(template.header, date, ...)
    
    taskLines = checkedTasks.map(task => 
        replaceVariables(template.taskLineFormat, task, date, ...)
    ).join("\n")
    
    isAllDone = (checkedTasks.length === allTasks.length)
    footer = isAllDone ? template.footerAllDone : template.footerPartial
    footer = replaceVariables(footer, date, ...)
    
    return [header, taskLines, footer].filter(Boolean).join("\n\n")
```

#### デフォルト出力例

全完了時:
```
ゴミ出し
食洗機
タオル交換

全て終えました。
```

一部完了時:
```
食洗機
タオル交換

完了
```

### 3.7 通知・リマインダー

#### 通知方針

**最小限・オプトイン**。デフォルトはすべてオフ。**PWAインストール時のみ機能する想定**。

#### Web通知の制約

- ブラウザのページが閉じている状態での通知は Service Worker + Push API が必要
- iOSはPWAインストール時のみ Web Push 対応(iOS 16.4以降)
- AndroidはほぼフルサポートだがブラウザによってAPIに差異あり

そのため、通知機能は **PWAとしてインストールされた場合に限定** することを推奨。インストール前は機能を提示しない、またはグレーアウト表示。

#### 実装する通知

1. **タスク単位のリマインダー** … タスクごとに時刻を指定
2. **送信リマインダー** … チェック済み未送信が残る場合の通知

#### タスクリマインダー設定

タスク編集画面に通知セクション:

- オン/オフ切替
- 時刻設定
- 通知文(デフォルトはタスク名から自動生成)

#### 通知スケジューリング

Web Notifications API には iOS のような `UNCalendarNotificationTrigger` 相当の機能がない。代替手段:

**案A: Background Sync + Periodic Sync**
Service Worker の Periodic Background Sync API を使う。ただしユーザーがサイトをよく訪れる必要があり、信頼性は低い。

**案B: Push 通知サーバー(将来検討)**
バックエンドサーバーを立て、スケジュールに従って Push 通知を送る。MVPの「サーバーレス」方針に反するため除外。

**案C: アプリ起動時の通知チェック(MVP推奨)**
アプリ起動時 / フォアグラウンド復帰時に「過ぎたリマインダー時刻」を検出し、画面内バナーで表示。OS通知ではなく、アプリ内の通知として実装。

MVPでは**案C**を採用し、PWA成熟後に案Aを追加する方針が現実的。

#### 通知権限のリクエストタイミング

**初回起動時には聞かない**。ユーザーが通知設定をオンにしようとした瞬間に `Notification.requestPermission()` を呼ぶ。

#### 権限拒否時の救済

ブラウザ設定変更を案内するヘルプテキストを表示。Webでは設定画面への直接ジャンプができないため、文字での案内のみ。

---

## 4. データ構造

### 4.1 エンティティ

#### Task(タスク)

```typescript
interface Task {
  id: string;                       // UUID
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
```

#### Frequency(頻度)

```typescript
type Frequency =
  | { type: "daily" }
  | { type: "weekly"; daysOfWeek: number[] }     // 0=日, 6=土
  | { type: "everyNDays"; interval: number; baseDate: string }
  | { type: "monthlyByDate"; days: number[] }    // [1, 15] など
  | { type: "monthlyByWeekday"; weeks: number[]; weekday: number }
  | { type: "once"; date: string }               // YYYY-MM-DD、特定日1回のみ
  | { type: "irregular" };
```

#### DailyState(当日の状態)

```typescript
interface DailyState {
  date: string;                     // "YYYY-MM-DD"
  checkedTaskIds: string[];
  addedIrregularTaskIds: string[];
  messageSentAt: string | null;     // ISO 8601
}
```

#### Template(文面テンプレート)

```typescript
interface Template {
  id: string;
  name: string;
  header: string;
  taskLineFormat: string;
  footerAllDone: string;
  footerPartial: string;
  isActive: boolean;
}
```

#### AppSettings(アプリ設定)

```typescript
interface AppSettings {
  resetTime: string;                // "HH:MM" デフォルト "04:00"
  sendReminderEnabled: boolean;
  sendReminderTime: string;
  irregularSectionDefaultOpen: boolean;
  activeTemplateId: string;
  theme: "light" | "dark" | "system";
}
```

### 4.2 永続化方式

**IndexedDB** を使用。直接操作は煩雑なため、軽量ラッパーライブラリを採用:

- **Dexie.js** … IndexedDB ラッパー、TypeScript対応良好
- **idb-keyval** … 単純なKey-Valueなら最軽量

タスク数が10〜30個程度なら `idb-keyval` で十分。複雑なクエリが必要なら `Dexie.js`。

`localStorage` は容量制限と同期APIゆえに非推奨。

### 4.3 日次リセット処理

アプリ起動時 / Visibility API でフォアグラウンド復帰検出時:

1. 現在時刻と保存された `DailyState.date` を比較
2. リセット時刻を跨いでいたら新しい `DailyState` を作成
3. 旧 `DailyState` は破棄 or 履歴として保存(将来機能)

```typescript
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    checkAndResetDailyState();
  }
});
```

---

## 5. 技術スタック・実装方針

### 5.1 フロントエンド

| 用途 | 技術 |
|------|------|
| フレームワーク | React 18+ |
| 言語 | TypeScript |
| ビルドツール | Vite |
| ルーティング | React Router v6 |
| 状態管理 | React Context + useReducer(MVPはこれで十分)/ 必要に応じて Zustand |
| スタイリング | Tailwind CSS |
| 永続化 | Dexie.js または idb-keyval |
| 日付処理 | date-fns |
| ドラッグ&ドロップ | @dnd-kit/core |
| アイコン | lucide-react |

### 5.2 推奨ディレクトリ構成

```
src/
├── components/         # 再利用可能なUIコンポーネント
│   ├── TaskRow.tsx
│   ├── CheckBox.tsx
│   └── ...
├── pages/              # 各ルート対応ページ
│   ├── HomePage.tsx
│   ├── SettingsPage.tsx
│   └── ...
├── hooks/              # カスタムフック
│   ├── useTasks.ts
│   ├── useDailyState.ts
│   └── ...
├── lib/                # ロジック層
│   ├── frequency.ts    # 頻度計算
│   ├── message.ts      # 文面生成
│   ├── storage.ts      # IndexedDBラッパー
│   └── notification.ts # 通知管理
├── types/              # 型定義
│   └── index.ts
├── App.tsx
└── main.tsx
```

### 5.3 Web Share API(共有機能)

メッセージプレビュー画面の「共有」ボタンで:

```typescript
async function share(text: string) {
  if (navigator.share) {
    try {
      await navigator.share({ text });
    } catch (err) {
      // ユーザーキャンセル等
    }
  } else {
    // 非対応ブラウザ向けフォールバック
    await navigator.clipboard.writeText(text);
    showToast("コピーしました");
  }
}
```

Web Share API は iOS Safari / Chrome (Android) で対応。PCブラウザでは多くが非対応のためフォールバックとしてクリップボードコピーを提供。

### 5.4 クリップボードコピー

```typescript
async function copy(text: string) {
  await navigator.clipboard.writeText(text);
  showToast("コピーしました");
}
```

Clipboard API は HTTPS が必須。開発時は `localhost` を使用。

### 5.5 通知API

```typescript
async function requestNotificationPermission(): Promise<boolean> {
  if (!("Notification" in window)) return false;
  const permission = await Notification.requestPermission();
  return permission === "granted";
}

function showNotification(title: string, body: string) {
  new Notification(title, { body, icon: "/icon-192.png" });
}
```

### 5.6 アーキテクチャ

- View(Reactコンポーネント、Tailwindでスタイリング)
- カスタムフック(状態管理 + ビジネスロジックの橋渡し)
- ロジック層(`lib/` 配下、純粋関数中心)
- ストレージ層(IndexedDBラッパー)

状態管理は MVP では React Context + useReducer で十分。

---

## 6. PWA対応

### 6.1 Web App Manifest

`public/manifest.json`:

```json
{
  "name": "家事報告",
  "short_name": "家事報告",
  "start_url": "/",
  "display": "standalone",
  "theme_color": "#YOUR_COLOR",
  "background_color": "#FFFFFF",
  "icons": [
    { "src": "/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icon-512.png", "sizes": "512x512", "type": "image/png" }
  ]
}
```

### 6.2 Service Worker

- オフラインキャッシュ(アプリシェル + 静的アセット)
- 将来的に Push 通知の受信エンドポイント

**Vite PWAプラグイン**(`vite-plugin-pwa`)を使うとビルド時に自動生成される。

### 6.3 インストール促進

初回利用後、適切なタイミング(2〜3回目の訪問時など)で「ホーム画面に追加しませんか?」のバナー表示。iOSは `beforeinstallprompt` 非対応のため、独自の手順案内が必要。

### 6.4 PWA成熟度に応じた機能制御

- ブラウザでのみアクセス: 基本機能のみ
- インストール後: 通知機能を解禁
- 検出方法: `window.matchMedia('(display-mode: standalone)').matches`

---

## 7. MVP範囲と将来拡張

### 7.1 MVP(初回リリース)

- タスクの登録・編集・削除
- 6種類の頻度設定
- ホーム画面でのタスク一覧・チェック
- 完了済みタスクの自動下部移動
- 不定期タスクの追加表示
- 手動並び替え(@dnd-kit)
- 文面の自動生成
- クリップボードコピー & Web Share API
- 日次リセット
- ダークモード対応(prefers-color-scheme)
- 文面テンプレートのプリセット選択
- PWA基本対応(manifest、Service Worker、オフライン)

### 7.2 後続バージョンで検討

- 文面テンプレートのカスタマイズ
- タスク単位のリマインダー(アプリ内バナー方式)
- 送信リマインダー
- Web Push通知(PWAインストール時)
- 完了履歴の保存・表示
- 複数テンプレートの保存・切替
- 不定期タスクの常時表示モード
- 多言語対応
- バックアップ / 復元機能(JSONエクスポート/インポート)

### 7.3 実装しない方針

- ポイント・バッジ・ストリーク
- ランキング・競争要素
- 家族間連携(別ユーザーとのデータ共有)
- アプリ内チャット機能
- ユーザーアカウント
- サーバー側データ保存(完全クライアントサイド)

---

## 付録A: 設計上のコアな判断まとめ

| 項目 | 採用した方針 | 理由 |
|------|--------------|------|
| 送信機能 | 持たない(コピー & Web Share) | LINEを置き換えるのではなく補助 |
| アカウント | なし | プライバシー、運用簡素化 |
| サーバー | なし(完全クライアントサイド) | コスト・プライバシー |
| 永続化 | IndexedDB | 容量・非同期API |
| 通知 | PWA前提・最小限・オプトイン | プレッシャー回避・技術的制約 |
| 不定期タスク追加 | 追加とチェック同時 | 最短動線 |
| 並び順 | 手動 + 完了は下部 | カスタマイズ性と利便性 |
| スタイリング | Tailwind CSS | 開発速度・モバイル対応 |
| ドラッグ操作 | @dnd-kit | タッチ対応・アクセシビリティ |
| ゲーミフィケーション | なし | 義務感の押し付けを避ける |

---

## 付録B: iOS版との主な差異

| 項目 | iOS版 | Web版 |
|------|-------|-------|
| 配信 | App Store | URL直接アクセス + PWA |
| 永続化 | SwiftData / Core Data | IndexedDB |
| 通知 | UNUserNotificationCenter(ローカル) | Web Notifications API(制約大) |
| 共有 | UIActivityViewController | Web Share API + クリップボード |
| 触覚 | UIImpactFeedbackGenerator | navigator.vibrate(限定的) |
| ドラッグ操作 | SwiftUI標準(.onMove) | @dnd-kit |
| ホーム画面追加 | 標準でアプリアイコン | PWAインストール手順 |
| バックグラウンド処理 | 標準サポート | Service Worker(制限あり) |
| 開発言語 | Swift | TypeScript |
| 開発コスト | 高(Apple Developer Program必要) | 低(無料で配信可能) |
| アップデート | App Store審査 | 即時配信(キャッシュ次第) |

### Web版のメリット

- インストール不要、URL共有で配布可能
- マルチプラットフォーム(iOS / Android / PC)
- 即時アップデート
- Apple Developer Program等の初期コスト不要

### Web版のデメリット

- 通知機能の信頼性が低い(特にバックグラウンド)
- バックグラウンドでの定期処理が困難
- iOSではPWAインストールが認知されにくい
- OS統合機能(ロック画面、ウィジェット等)が使えない

---

*本文書は基本設計および詳細設計をまとめたものであり、実装フェーズでの細部調整を妨げるものではない。*
