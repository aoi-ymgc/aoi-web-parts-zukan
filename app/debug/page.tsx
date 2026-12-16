import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import { BrandMark } from "../../components/brand-mark";

export const metadata: Metadata = {
  title: "実務デバッグ練習｜Webパーツ図鑑",
  description: "クリック処理の入口、呼び出し元、変数の値と二重実行の原因を、操作できる練習で調べます。",
  alternates: { canonical: "/debug" },
};

export default function DebugPage() {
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
            <Link href="/debug" prefetch={false} aria-current="page">デバッグ練習</Link>
            <Link href="/#learn" prefetch={false}>はじめての方へ</Link>
            <Link href="/policy" prefetch={false}>運営方針</Link>
          </nav>
        </div>
      </header>
      <main className="container policy-flow debug-flow" id="main">
        <Link href="/" prefetch={false}>← Webパーツ図鑑に戻る</Link>
        <h1>実務デバッグ練習</h1>
        <p>ボタンを1回押すところから、動いた関数、変数の値、不具合の原因までたどります。Chrome・Edgeのデスクトップ向けです。スマホでも手順とデモを確認できます。</p>
        <p>開発者ツールを開き、<strong>Sources（ソース）</strong>を選びます。画面が狭い場合は「»」の中を探してください。</p>

        <section aria-labelledby="trace-title">
          <h2 id="trace-title">1. クリックで動く関数を探す</h2>
          <p>「数量を追加」を1回押したとき、数を更新する関数と、その呼び出し元を見つけてください。</p>
          <div className="debug-demo">
            <button type="button" className="outline-button" id="trace-add" disabled>数量を追加</button>
            <p>数量：<output id="trace-count">0</output></p>
          </div>
          <details>
            <summary>ヒント：処理の入口を探す</summary>
            <p>Sources の Event Listener Breakpoints → Mouse → click にチェックし、数量ボタンを1回押します。ほかの処理で止まった場合は再開し、練習のスクリプトで止まるところまで進めます。</p>
          </details>
          <details>
            <summary>ヒント：呼び出し元と値を調べる</summary>
            <p>関数を呼ぶ行で Step into を使い、Call Stack を上から読みます。代入の行で止まったら Step over してから Scope → Local を見てください。</p>
          </details>
          <details>
            <summary>解答と確認手順</summary>
            <p><code>onQuantityClick</code> が数を計算し、<code>showQuantity</code> を呼びます。初回は <code>next</code> が数値の1です。Call Stack は <code>showQuantity</code>、その下に <code>onQuantityClick</code> と並びます。調査を終えたら Resume し、設定した停止点を外します。</p>
          </details>
        </section>

        <section aria-labelledby="duplicate-title">
          <h2 id="duplicate-title">2. 1回押すと2つ増える原因を調べる</h2>
          <p>調査対象と修正例をそれぞれ1回押し、数の違いを確認します。どちらも初期化は2回です。</p>
          <div className="debug-demo">
            <button type="button" className="outline-button" id="duplicate-add" disabled>調査対象を押す</button>
            <p>調査対象：<output id="duplicate-count">0</output></p>
            <button type="button" className="outline-button" id="stable-add" disabled>修正例を押す</button>
            <p>修正例：<output id="stable-count">0</output></p>
          </div>
          <details>
            <summary>ヒント：実行回数の証拠を取る</summary>
            <p>Sources のファイル一覧で <code>practice-debug.js</code> を開き、<code>increaseDuplicate</code> の最初の処理行に停止点を置きます。対象を1回押し、何回止まるかを数えます。</p>
          </details>
          <details>
            <summary>解答と修正後の検証</summary>
            <p>初期化のたびに <code>() =&gt; increaseDuplicate()</code> が別の関数として登録されます。修正例では同じ関数参照を渡すため、同じ要素・イベント型・capture の組み合わせでは追加登録されません。ページを再読み込みし、修正例を3回押して1、2、3になることを確認します。親と子に別々の処理がある場合は、登録重複とは原因が異なります。</p>
          </details>
          <p><Link href="/#parts/fix-double-event" prefetch={false}>二重実行の修正例を図鑑で見る</Link></p>
        </section>

        <section aria-labelledby="attribute-title">
          <h2 id="attribute-title">3. 属性を書き換えた行を探す</h2>
          <p>ボタンを押すと補足が開きます。補足の <code>hidden</code> 属性を外したJavaScriptの行を見つけてください。</p>
          <button type="button" className="outline-button" id="attribute-toggle" aria-expanded="false" aria-controls="attribute-panel" disabled>補足を切り替える</button>
          <p id="attribute-panel" hidden>補足：この枠の hidden 属性が切り替わります。</p>
          <details>
            <summary>ヒント：変更される要素を選ぶ</summary>
            <p>Elements（要素）で <code>attribute-panel</code> を検索。ボタンではなく補足の <code>p</code> を右クリックして、Break on → Attribute modifications を選びます。</p>
          </details>
          <details>
            <summary>解答と確認手順</summary>
            <p>ボタンを押すと <code>practice-debug.js</code> の <code>applyPanelVisibility</code> で止まります。Call Stack で <code>toggleAttributePanel</code> が呼び出し元だと確認できます。再開したら補足から <code>hidden</code> が消えたことを確認し、停止点を外します。</p>
            <p>属性が変わらずCSSだけで表示が切り替わるときは、Computed で効いているCSSから調べます。</p>
          </details>
          <p><Link href="/#parts/js-devtools-dom-attribute-breakpoint" prefetch={false}>属性の変更で止める手順を図鑑で見る</Link></p>
        </section>

        <section aria-labelledby="record-title">
          <h2 id="record-title">調査メモのひな形</h2>
          <p>観察した事実と原因の仮説を分けて残すと、修正後に同じ条件で確認できます。</p>
          <p><a href="/debug-checklist.tsv" download>Excel用の動作確認シート（TSV）をダウンロード</a>。列が分かれない場合は、テキストを取り込む際に区切りをタブに指定します。</p>
          <pre tabIndex={0} aria-label="コピーして使える調査メモ"><code>{`画面・確認環境：
再現操作：
期待した結果：
実際の結果：
停止したファイル・行：
呼び出し元・値・停止回数：
確かめた原因／まだ仮説のもの：
修正後の再現結果：`}</code></pre>
        </section>

        <section aria-labelledby="references-title">
          <h2 id="references-title">詳しい使い方</h2>
          <ul>
            <li><Link href="/#parts/js-devtools-event-breakpoint" prefetch={false}>イベントで止める方法</Link></li>
            <li><Link href="/#parts/js-devtools-call-stack" prefetch={false}>Call Stack の読み方</Link></li>
            <li><Link href="/#parts/js-devtools-scope" prefetch={false}>Scope で値を見る方法</Link></li>
            <li><a href="https://developer.chrome.com/docs/devtools/javascript/">Chrome公式：JavaScriptのデバッグ</a></li>
            <li><a href="https://learn.microsoft.com/en-us/microsoft-edge/devtools/javascript/breakpoints">Edge公式：ブレークポイント</a></li>
          </ul>
          <p>公式資料の確認：2026年12月10日。練習で実行するのは、このページ用の固定コードだけです。入力や保存、外部へのデータ送信はありません。</p>
        </section>
        <noscript><p>JavaScriptが無効のため、練習ボタンは使えません。手順と解答は読めます。</p></noscript>
        <Script src="/practice-debug.js" strategy="afterInteractive" />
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
