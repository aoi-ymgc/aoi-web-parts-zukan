import type { Entry } from "../data/schema";

export function EntryNotes({ entry, linkPrefix = "#parts/" }: { entry: Entry; linkPrefix?: string }) {
  return (
    <div className="entry-notes">
      <div><h2>使う場面</h2><p>{entry.example}</p></div>
      <div><h2>{entry.kind === "troubleshooting" ? "再発を防ぐ" : "ここを変える"}</h2><p>{entry.change}</p></div>
      <div><h2>{entry.kind === "troubleshooting" ? "修正時の注意" : "注意点"}</h2><p>{entry.caution}</p></div>
      {entry.kind === "sample" && entry.comparison && <div><h2>実装方法を選ぶ</h2><p>{entry.comparison}</p></div>}
      {entry.explanation?.map(({ title, text }) => <div key={title}><h2>{title}</h2><p>{text}</p></div>)}
      {entry.practice && <details className="practice-notes">
        <summary>処理フローと機能別コード</summary>
        <h3>処理フロー</h3>
        <ol>{entry.practice.flow.map((step) => <li key={step}>{step}</li>)}</ol>
        <div className="practice-table" role="region" aria-label="横にスクロールできる機能一覧" tabIndex={0}>
          <table>
            <caption>機能一覧と対応コード</caption>
            <thead><tr>{["No.", "機能", "操作対象", "イベント", "実行条件", "処理", "技術・API", "独自関数", "HTML", "CSS", "コード抜粋", "関連する記事"].map((header) =>
              <th scope="col" key={header}>{header}</th>)}</tr></thead>
            <tbody>{entry.practice.features.map((feature, index) => <tr key={feature.name}>
              <td>{index + 1}</td><th scope="row">{feature.name}</th><td>{feature.target}</td><td>{feature.trigger}</td>
              <td>{feature.condition}</td><td>{feature.action}</td><td>{feature.api}</td><td>{feature.handler}</td>
              <td><code>{feature.html}</code></td><td><code>{feature.css}</code></td><td><pre><code>{feature.code}</code></pre></td>
              <td>{feature.related.map((slug) => <a key={slug} href={linkPrefix + slug}>{slug}</a>)}</td>
            </tr>)}</tbody>
          </table>
        </div>
      </details>}
      {["js-devtools-event-breakpoint", "js-devtools-breakpoint", "js-devtools-call-stack", "js-devtools-scope", "js-devtools-dom-attribute-breakpoint", "fix-double-event"].includes(entry.slug) &&
        <p><a href="/debug">実際に操作できるデバッグ練習へ</a></p>}
      <div className="entry-source">
        <h2>仕様・互換性</h2>
        <p><a href={entry.reference} target="_blank" rel="noopener noreferrer">リファレンスを開く ↗</a></p>
        <p>説明とコードはこの図鑑向けに作成しました。互換性は導入先のブラウザと参照資料で確認してください。</p>
      </div>
    </div>
  );
}

export function StaticExample({ entry, onCopy }: { entry: Exclude<Entry, { kind: "sample" }>; onCopy: (code: string, message?: string) => void }) {
  if (entry.kind === "troubleshooting") return (
    <section className="static-example" aria-label="修正例">
      <h2>確認すること</h2><p>{entry.diagnosis}</p>
      <div className="comparison-code">
        <div><h3>修正前 <small>{entry.language}</small></h3><pre tabIndex={0}><code>{entry.before}</code></pre></div>
        <div>
          <div className="static-copy-heading">
            <h3>修正後 <small>{entry.language}</small></h3>
            <button type="button" disabled={!entry.after.trim()} onClick={() => onCopy(entry.after, "修正後のコードをコピーしました")}>修正後をコピー</button>
          </div>
          <pre tabIndex={0}><code>{entry.after}</code></pre>
        </div>
      </div>
    </section>
  );
  return (
    <section className="static-example" aria-label="入力と実行結果">
      <div className="static-copy-heading"><h2>コード例 <small>{entry.language}</small></h2><button type="button" disabled={!entry.snippet.trim()} onClick={() => onCopy(entry.snippet, "コードをコピーしました")}>コード例をコピー</button></div>
      <pre tabIndex={0}><code>{entry.snippet.split("\n").map((line, i, all) => <span className="detail-static-line" key={i}>{line}{i + 1 < all.length ? "\n" : ""}</span>)}</code></pre>
      <h2>結果</h2><p>{entry.expected}</p>
    </section>
  );
}
