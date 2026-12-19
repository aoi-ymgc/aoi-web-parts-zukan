import type { Metadata } from "next";
import Link from "next/link";
import { SubpageShell } from "../components/subpage-shell";

export const metadata: Metadata = {
  title: "ページが見つかりませんでした｜Webパーツ図鑑",
  description: "指定されたページは見つかりませんでした。トップページや検索から目的のWebパーツを探せます。",
  alternates: { canonical: null },
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <SubpageShell mainClassName="container policy-flow">
      <h1>ページが見つかりませんでした</h1>
      <p>指定されたURLのページは移動したか、存在しません。トップページの「動きの見本帳」や検索、初心者・実務ガイドから目的のパーツを探せます。</p>
      <div className="not-found-actions">
        <Link href="/" prefetch={false}>トップページへ戻る</Link>
        <Link href="/#parts" prefetch={false}>パーツ一覧を見る</Link>
        <Link href="/guide" prefetch={false}>初心者・実務ガイド</Link>
        <Link href="/debug" prefetch={false}>デバッグ練習へ</Link>
      </div>
    </SubpageShell>
  );
}
