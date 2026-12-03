import type { Entry } from "../data/schema";

export function EntryNotes({ entry }: { entry: Entry }) {
  return (
    <div className="entry-notes">
      <div><h3>使う場面</h3><p>{entry.example}</p></div>
      <div><h3>{entry.kind === "troubleshooting" ? "再発を防ぐ" : "ここを変える"}</h3><p>{entry.change}</p></div>
      <div><h3>{entry.kind === "troubleshooting" ? "修正時の注意" : "注意点"}</h3><p>{entry.caution}</p></div>
      {entry.kind === "sample" && entry.comparison && <div><h3>実装方法を選ぶ</h3><p>{entry.comparison}</p></div>}
      <div className="entry-source">
        <h3>仕様・互換性</h3>
        <p><a href={entry.reference} target="_blank" rel="noopener noreferrer">リファレンスを開く ↗</a></p>
        <p>説明とコードはこの図鑑向けに作成しました。互換性は導入先のブラウザと参照資料で確認してください。</p>
      </div>
    </div>
  );
}

export function StaticExample({ entry }: { entry: Exclude<Entry, { kind: "sample" }> }) {
  if (entry.kind === "troubleshooting") return (
    <section className="static-example" aria-label="修正例">
      <h3>確認すること</h3><p>{entry.diagnosis}</p>
      <div className="comparison-code">
        <div><h4>修正前 <small>{entry.language}</small></h4><pre tabIndex={0}><code>{entry.before}</code></pre></div>
        <div><h4>修正後 <small>{entry.language}</small></h4><pre tabIndex={0}><code>{entry.after}</code></pre></div>
      </div>
    </section>
  );
  return (
    <section className="static-example" aria-label="入力と実行結果">
      <h3>コード例 <small>{entry.language}</small></h3>
      <pre tabIndex={0}><code>{entry.snippet}</code></pre>
      <h3>結果</h3><p>{entry.expected}</p>
    </section>
  );
}
