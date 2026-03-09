# 伐採工事積算WebApp — Claude Code 実装ガイド

## 全体方針

Claude Codeは「1つのプロジェクトフォルダ内でターミナルから対話的にコードを生成・実行するツール」です。
効率よく進めるポイントは3つ：

1. **CLAUDE.md に仕様を書いておく** → 毎回の指示が短くて済む
2. **タスクを小さく分割する** → 1回の指示 = 1つの完結した成果物
3. **動く状態を保つ** → 各ステップ後にビルド＆確認してから次へ

---

## Phase 0: プロジェクト初期化（所要: 30分）

### 0-1. プロジェクト作成

```bash
# ターミナルで実行
mkdir bassai-estimate && cd bassai-estimate
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir
npm install @supabase/supabase-js @supabase/auth-helpers-nextjs
npm install -D supabase
```

### 0-2. CLAUDE.md を作成（★最重要）

プロジェクトルートに `CLAUDE.md` を置くと、Claude Code が毎回自動で読み込みます。
ここに仕様の「エッセンス」を書いておくことで、指示が短くて済みます。

```
bassai-estimate/
├── CLAUDE.md          ← ★これが司令塔
├── docs/
│   ├── 要件定義書.docx
│   ├── 設計書.docx
│   └── logic-spec.md  ← ★設計書から抽出した計算ロジック（テキスト版）
├── src/
│   └── app/
├── supabase/
│   └── migrations/
└── package.json
```

### 0-3. CLAUDE.md の書き方（テンプレート）

```markdown
# 伐採工事積算 Webアプリ

## プロジェクト概要
伐採工事の見積積算をExcelからWeb化するアプリ。
自社の現場監督・営業が使う社内ツール。

## 技術スタック
- Next.js 15 (App Router) + TypeScript
- Tailwind CSS + shadcn/ui
- Supabase (PostgreSQL + Auth)
- Vercel デプロイ

## ディレクトリ構成
src/
├── app/                    # ページ
│   ├── login/
│   ├── projects/           # 案件一覧
│   └── projects/[id]/      # 案件詳細（タブUI）
│       ├── site-info/      # 基本情報タブ
│       ├── materials/      # 発生材タブ
│       ├── dump/           # ダンプタブ
│       ├── cost/           # 原価タブ
│       ├── irregular/      # イレギュラータブ
│       └── summary/        # サマリータブ
├── components/
│   ├── ui/                 # shadcn/ui
│   └── domain/             # 業務ロジック用コンポーネント
├── lib/
│   ├── calc/               # ★計算ロジック（純関数）
│   │   ├── cylinder.ts     # 円柱体積計算
│   │   ├── weight.ts       # 重量計算
│   │   ├── dump.ts         # ダンプ換算
│   │   ├── dump-decision.ts# ダンプ決定判定
│   │   ├── pace.ts         # 歩掛り計算
│   │   └── cost.ts         # 原価計算
│   ├── supabase/
│   │   ├── client.ts
│   │   └── server.ts
│   └── types/              # 型定義
│       ├── master.ts       # マスタデータ型
│       └── project.ts      # 案件データ型
└── hooks/                  # カスタムフック

## 計算ロジック（最重要）
docs/logic-spec.md に完全な仕様あり。
計算は全て src/lib/calc/ に純関数として実装する。
UIとロジックは分離する。

## コーディング規約
- 日本語コメント推奨
- 関数名・変数名は英語
- 型は必ず定義する
- 計算ロジックはテスト必須
```

### 0-4. logic-spec.md を作成

設計書のPart 1（計算ロジック完全仕様）をMarkdownに変換して `docs/logic-spec.md` として配置。
Claude Code が直接参照できるよう、テキストファイルにしておく。

---

## Phase 1: 計算エンジン（所要: 1-2日）

**最初にUIではなく計算ロジックから作る。** 
理由：ここがExcelとの突合テストの基盤になるため。

### Step 1-1: 型定義

Claude Code への指示例：
```
docs/logic-spec.md の「1.1 入力項目」と「1.7 係数マスタ完全データ」を読んで、
src/lib/types/master.ts と src/lib/types/project.ts に
全てのマスタデータと案件データの TypeScript 型を定義して。
樹種は "針葉樹" | "広葉樹" | "重量樹種" | "孟宗竹" | "真竹" のユニオン型で。
```

### Step 1-2: マスタデータ定数

```
docs/logic-spec.md の「1.7 係数マスタ完全データ」を読んで、
src/lib/calc/master-data.ts にマスタデータの初期値を定数として定義して。
全5樹種の重量係数・空隙係数、補正テーブル（樹冠幅6段階・詰まり3段階・土付き3段階）、
比重テーブル（6レコード）、ダンプ積載特性（15レコード）を全て含めて。
```

### Step 1-3: 円柱体積・重量計算

```
docs/logic-spec.md の「1.1.2 自動計算項目」を読んで、
src/lib/calc/weight.ts に重量計算の関数を実装して。

関数シグネチャ:
calculateTreeRow(input: TreeRowInput, masters: MasterData): TreeRowResult

テストも書いて。テストケース:
- 針葉樹 H=12m D=900mm 普通/普通/なし → 幹重量/本 = 0.7630
- 合計: 30本 → 22.891t
```

### Step 1-4: ダンプ換算

```
docs/logic-spec.md の「1.2 ダンプ換算」を読んで、
src/lib/calc/dump.ts に実装して。

テストケース:
- 針葉樹30本(上記) → 幹22.891t, 乾燥(比重0.5)
  → 実体積=45.78m³ → ×空隙1.3 → 運搬59.5m³
  → 4t: t台数=10, m³台数=8, 最終=10
  → 10t: t台数=3, m³台数=3, 最終=3
```

### Step 1-5: ダンプ決定判定

```
docs/logic-spec.md の「1.3.2 差分・判定ロジック」を読んで、
src/lib/calc/dump-decision.ts に実装して。

★重要: m³とtの「両方クリア」でないとOKにならない。
テストケース:
- 予定: 54.9m³, 17.2t / 実績: 42.0m³, 17.5t
  → m³差分=-12.9(不足), t差分=+0.3
  → "✗不足 12.9m³" （m³が不足しているので不足表示）
```

### Step 1-6: 歩掛り・原価計算

```
docs/logic-spec.md の「1.4.2 歩掛り計算」と「1.5 原価計算」を読んで実装して。
歩掛りの検索キーは樹種+作業内容+範囲+レベル+重機構成の連結文字列。
120レコードのルックアップテーブルも master-data.ts に追加して。
```

---

## Phase 2: DB構築（所要: 半日）

### Step 2-1: Supabase セットアップ

```
Supabaseプロジェクトを作成済み。
docs/logic-spec.md のPart 2「DB設計」を読んで、
supabase/migrations/001_initial.sql にDDLを書いて。
19テーブル全部。RLSポリシーも含めて。
```

### Step 2-2: シードデータ

```
supabase/seed.sql にマスタデータの初期値をINSERTして。
src/lib/calc/master-data.ts の定数と同じ値を使って。
5樹種の係数、補正テーブル、比重、ダンプ積載特性15レコード、
歩掛り120レコード、単価24レコード、イレギュラー工種14レコード。
```

---

## Phase 3: UI実装（所要: 3-4日）

### Step 3-1: 認証・レイアウト

```
Supabase Authでメール+パスワード認証を実装して。
- src/app/login/page.tsx
- src/app/(authenticated)/layout.tsx （認証必須レイアウト）
- ヘッダーにユーザー名とログアウトボタン
shadcn/ui の Card, Button, Input を使って。
```

### Step 3-2: 案件一覧

```
src/app/(authenticated)/projects/page.tsx
- Supabaseからprojectsを取得して一覧表示
- ステータスバッジ（draft=灰, submitted=青, approved=緑）
- 新規作成ボタン
- 検索フィルター
shadcn/ui の Table, Badge, Dialog を使って。
```

### Step 3-3: 案件詳細（タブUI骨格）

```
src/app/(authenticated)/projects/[id]/layout.tsx にタブナビゲーション。
タブ: 基本情報 / 発生材 / ダンプ / 原価 / イレギュラー / サマリー
Excelのシートタブを踏襲したデザインで。
shadcn/ui の Tabs を使って。
```

### Step 3-4〜3-9: 各タブ画面

各タブを1つずつ実装。指示の際は必ず：
1. **どのファイルか**を明示
2. **どの計算関数を使うか**を明示（src/lib/calc/ の関数名）
3. **Excelのどの部分に対応するか**を明示

例（発生材タブ）:
```
src/app/(authenticated)/projects/[id]/materials/page.tsx を実装して。

Excelの「発生材計算シート Row4-14」に対応する画面。
- 10行のテーブル（各行: 樹種DD, 本数, 高さ, 直径, 樹冠幅DD, 詰まりDD, 土付きDD）
- 右側に自動計算結果をインライン表示（円柱体積, 幹%/枝葉%/根%, 重量/本）
- 最下行に合計（幹合計t, 枝葉合計t, 根合計t, 総数量t）
- 色分け: 幹=茶(amber), 枝葉=緑(green), 根=黄茶(yellow)
- 計算は src/lib/calc/weight.ts の calculateTreeRow を使う
- 入力変更時にリアルタイム再計算（useState + useEffect）
```

---

## Phase 4: 結合テスト（所要: 1日）

```
Excelと同じ入力値を入れて結果を突合するテストを書いて。
テストケース:
1. 針葉樹 30本 H=12m D=900mm → 合計57.227t
2. 広葉樹 10本 H=8m D=600mm → （Excelで算出した値）
全部位の重量、ダンプ台数、原価が一致すること。
許容誤差: 0.001以内
```

---

## Claude Code 使い方のコツ

### 1. CLAUDE.md を育てる
実装が進むにつれて、判明した仕様や決定事項を CLAUDE.md に追記していく。
次回 Claude Code を起動したときに自動で文脈を引き継げる。

### 2. 1指示 = 1ファイル〜3ファイル
大きすぎる指示は品質が下がる。「この関数を実装して」「このテストを書いて」くらいの粒度がベスト。

### 3. テストを先に書く（TDD的）
計算ロジックはExcelの正解値があるので、テストファーストが非常に効果的。
```
「この入力でこの結果になるテストを先に書いて。その後、テストが通るように実装して。」
```

### 4. docs/ フォルダを活用
Claude Code は指示の中で「docs/logic-spec.md を読んで」と言えばファイルを参照できる。
仕様書は必ずプロジェクト内のテキストファイルとして置いておく。

### 5. git を細かくコミット
各Stepの完了後に `git commit` する。Claude Code に「git commit して」と言えばやってくれる。
問題が起きたら戻せるようにしておく。

---

## タスク一覧チェックリスト

| # | タスク | 依存 | 見積 |
|---|--------|------|------|
| 0-1 | プロジェクト初期化 | - | 15min |
| 0-2 | CLAUDE.md 作成 | 0-1 | 15min |
| 0-3 | logic-spec.md 配置 | - | 10min |
| 1-1 | 型定義 | 0-2 | 30min |
| 1-2 | マスタデータ定数 | 1-1 | 30min |
| 1-3 | 重量計算 + テスト | 1-2 | 45min |
| 1-4 | ダンプ換算 + テスト | 1-3 | 45min |
| 1-5 | ダンプ決定判定 + テスト | 1-4 | 30min |
| 1-6 | 歩掛り・原価 + テスト | 1-2 | 45min |
| 2-1 | DDL + RLS | 1-1 | 30min |
| 2-2 | シードデータ | 2-1, 1-2 | 30min |
| 3-1 | 認証・レイアウト | 2-1 | 45min |
| 3-2 | 案件一覧 | 3-1 | 45min |
| 3-3 | タブUI骨格 | 3-2 | 30min |
| 3-4 | 基本情報タブ | 3-3, 1-6 | 60min |
| 3-5 | 発生材タブ | 3-3, 1-3 | 90min |
| 3-6 | ダンプタブ | 3-5, 1-4, 1-5 | 90min |
| 3-7 | 原価タブ | 3-6, 1-6 | 60min |
| 3-8 | イレギュラータブ | 3-3 | 45min |
| 3-9 | サマリータブ | 3-7, 3-8 | 45min |
| 4-1 | Excel突合テスト | 3-9 | 120min |
| **合計** | | | **約15h** |
