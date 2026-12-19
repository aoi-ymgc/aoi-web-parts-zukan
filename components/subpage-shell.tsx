import Link from "next/link";
import type { ReactNode } from "react";
import { BrandMark } from "./brand-mark";
import { serializeJsonLd } from "../data/seo";

export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}

type ActiveNav = "parts" | "guide" | "debug" | "policy" | "none";

export function SubpageShell({
  active = "none",
  mainClassName = "container policy-flow",
  children,
}: {
  active?: ActiveNav;
  mainClassName?: string;
  children: ReactNode;
}) {
  return (
    <div className="zukan-shell">
      <a href="#main" className="skip-link">本文へ移動</a>
      <header className="site-header">
        <div className="container header-inner header-subpage">
          <Link className="brand" href="/" prefetch={false}>
            <BrandMark />
          </Link>
          <nav className="subpage-nav" aria-label="メインメニュー">
            <Link href="/#parts" prefetch={false} aria-current={active === "parts" ? "page" : undefined}>パーツを探す</Link>
            <Link href="/guide" prefetch={false} aria-current={active === "guide" ? "page" : undefined}>学習ガイド</Link>
            <Link href="/debug" prefetch={false} aria-current={active === "debug" ? "page" : undefined}>デバッグ練習</Link>
            <Link href="/policy" prefetch={false} aria-current={active === "policy" ? "page" : undefined}>運営方針</Link>
          </nav>
        </div>
      </header>
      <main className={mainClassName} id="main">
        {children}
      </main>
      <footer className="site-footer">
        <div className="footer-top">
          <div className="container">
            <Link href="/" prefetch={false}>Webパーツ図鑑</Link>
            <nav aria-label="フッターナビゲーション">
              <Link href="/#parts" prefetch={false}>パーツを探す</Link>
              <Link href="/guide" prefetch={false}>学習ガイド</Link>
              <Link href="/debug" prefetch={false}>実務デバッグ練習</Link>
              <Link href="/policy" prefetch={false}>運営方針</Link>
            </nav>
          </div>
        </div>
        <div className="footer-bottom">© 2026 Aoiro-ymgc. All Rights Reserved.</div>
      </footer>
    </div>
  );
}
