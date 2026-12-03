import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "運営方針とデータの取り扱い｜Webパーツ図鑑",
  description: "検索、サンプル、ブラウザ保存と出典の取り扱い。",
  alternates: { canonical: "/policy" },
};

export default function PolicyPage() {
  return (
    <main className="container policy-flow">
      <Link href="/" prefetch={false}>← Webパーツ図鑑に戻る</Link>
      <h1>運営方針とデータの取り扱い</h1>
      <h2>検索と通信</h2>
      <p>検索と入力候補は掲載済みの辞書を使い、ブラウザ内で処理します。検索条件を保存するURLはフラグメントを使用します。図鑑には生成AI、広告、追跡用スクリプト、独自のアクセス解析を組み込んでいません。サイトの配信にはCloudflareを使用し、配信に伴うログの取り扱いは事業者の方針に従います。</p>
      <h2>ブラウザに保存する情報</h2>
      <p>お気に入りは☆を押したときにこのブラウザに保存されます。<Link href="/#about" prefetch={false}>図鑑について</Link>の「お気に入りをすべて削除」で消せます。入力したコードはページを開いている間だけ編集欄に保持されます。</p>
      <h2>プレビューとコード</h2>
      <p>登録されたコードは隔離フレームで実行します。編集を有効にすると入力したHTML・CSS・JavaScriptがプレビューで実行されます。業務コード、個人情報、認証情報の入力は避け、利用先の規定に沿ってください。外部リファレンスはリンクを選んだときに開きます。</p>
      <h2>出典と検証</h2>
      <p>説明文とコード例はこの図鑑向けに作成し、一部の作成と確認にAI開発支援を利用しています。新規記事は参照資料を付け、コード例は種類に応じて構文、ブラウザへの読み込み、動作または想定出力を確認します。ブラウザや構成が異なる導入先では、実際の利用環境で動作を確認してください。</p>
    </main>
  );
}
