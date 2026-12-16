import type { Metadata } from "next";
import Link from "next/link";
import { BrandMark } from "../components/brand-mark";

export const metadata: Metadata = {
  title: "ページが見つかりませんでした｜Webパーツ図鑑",
  description: "指定されたページは見つかりませんでした。トップページや検索から目的のWebパーツを探せます。",
  alternates: { canonical: null },
  robots: { index: false, follow: true },
};

export default function NotFound() {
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
            <Link href="/policy" prefetch={false}>運営方針</Link>
          </nav>
        </div>
      </header>
      <main className="container policy-flow" id="main">
        <h1>ページが見つかりませんでした</h1>
        <p>指定されたURLのページは移動したか、存在しません。トップページの「動きの見本帳」や検索から目的のパーツを探せます。</p>
        <div className="not-found-actions">
          <Link href="/" prefetch={false}>トップページへ戻る</Link>
          <Link href="/#parts" prefetch={false}>パーツ一覧を見る</Link>
          <Link href="/debug" prefetch={false}>デバッグ練習へ</Link>
        </div>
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
