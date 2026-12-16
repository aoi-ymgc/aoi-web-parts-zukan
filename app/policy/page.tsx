import type { Metadata } from "next";
import Link from "next/link";
import { BrandMark } from "../../components/brand-mark";

export const metadata: Metadata = {
  title: "運営方針とデータの取り扱い｜Webパーツ図鑑",
  description: "検索、サンプル、ブラウザ保存と出典の取り扱い。",
  alternates: { canonical: "/policy" },
};

export default function PolicyPage() {
  return (
    <div className="zukan-shell">
      <a href="#main" className="skip-link">本文へ移動</a>
      <header className="site-header">
        <div className="container header-inner header-subpage">
          <Link className="brand" href="/" prefetch={false}>
            <BrandMark />
          </Link>
          <nav className="subpage-nav" aria-label="メインメニュー">
            <Link href="/#parts" prefetch={false}>パーツを探す</Link>
            <Link href="/debug" prefetch={false}>デバッグ練習</Link>
            <Link href="/#learn" prefetch={false}>はじめての方へ</Link>
            <Link href="/policy" prefetch={false} aria-current="page">運営方針</Link>
          </nav>
        </div>
      </header>
      <main className="container policy-flow" id="main">
        <Link href="/" prefetch={false}>← Webパーツ図鑑に戻る</Link>
        <h1>運営方針とデータの取り扱い</h1>
        <h2>検索と通信</h2>
        <p>検索、入力候補、コードの逆引きは掲載済みの辞書を使い、ブラウザ内で処理します。検索や入力欄には一般的な技術名や自作の短い例を使えます。検索条件を保存するURLはフラグメントを使用します。図鑑には生成AI、広告、追跡用スクリプト、独自のアクセス解析を組み込んでいません。サイトの配信はCloudflareが行います。配信に伴う事業者側の標準的な記録はCloudflareの方針に従います。</p>
        <h2>ブラウザに保存する情報</h2>
        <p>お気に入りは☆を押したときにこのブラウザに保存されます。<Link href="/#about" prefetch={false}>図鑑について</Link>で保存を停止したり、お気に入りを削除したりできます。入力したコードはページを開いている間だけ編集欄に保持されます。</p>
        <h2>プレビューとコード</h2>
        <p>図鑑の登録サンプルは隔離フレームで実行します。デバッグ練習ページでは練習専用の固定コードだけを実行し、コード入力は受け付けません。編集欄はコピー用の下書きです。プレビューで実行するのは掲載済みのサンプルと選択式の設定だけです。勤務先のコード、個人情報、認証情報の入力を避けてください。AI支援で作成した例や外部資料を業務に利用する場合は、勤務先の規定に従ってください。外部リファレンスはリンクを選んだときに開きます。</p>
        <h2>出典と検証</h2>
        <p>説明文とコード例はこの図鑑向けに作成し、一部の作成と確認にAI開発支援を利用しています。新規記事は参照資料を付け、プレビュー付きの例は構文とブラウザへの読み込みを点検し、主要な操作例は動作も確認しています。概念や修正例には予想される結果や確認方法を記載しています。ブラウザや構成が異なる導入先では、実際の利用環境で動作を確認してください。</p>
      </main>
      <footer className="site-footer">
        <div className="footer-top">
          <div className="container">
            <Link href="/" prefetch={false}>Webパーツ図鑑</Link>
            <nav aria-label="フッターナビゲーション">
              <Link href="/#parts" prefetch={false}>パーツを探す</Link>
              <Link href="/debug" prefetch={false}>デバッグ練習</Link>
              <Link href="/#learn" prefetch={false}>はじめての方へ</Link>
              <Link href="/policy" prefetch={false}>運営方針</Link>
            </nav>
          </div>
        </div>
        <div className="footer-bottom">© 2026 Aoiro-ymgc. All Rights Reserved.</div>
      </footer>
    </div>
  );
}
