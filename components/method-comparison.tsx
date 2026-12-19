const comparisons = [
  {
    title: "開閉の実装を比較する",
    slugs: ["accordion", "html-details", "term-jquery-slide"],
    methods: [
      ["details / summary", "html-details", "低", "不要", "FAQなどの単純な開閉。状態・フォーカスはブラウザに任せられます。"],
      ["button と JavaScript", "accordion", "中", "標準 JavaScript", "別の部品と開閉を連動させたい場合。aria-expanded と表示状態を同期します。"],
      ["jQuery slideToggle()", "term-jquery-slide", "中", "jQuery", "jQuery導入済みのサイトを保守するとき。アニメーションと状態通知を別々に確認します。"],
    ],
  },
  {
    title: "中央揃えの実装を比較する",
    slugs: ["css-center", "css-flex-center"],
    methods: [
      ["CSS Grid", "css-center", "低", "不要", "一つの箱の縦横中央へ内容を置く場合。親に高さや余白を取ります。"],
      ["Flexbox", "css-flex-center", "低", "不要", "項目を並べながら中央に寄せる場合。flex-directionで軸が変わります。"],
    ],
  },
  {
    title: "表示アニメーションを比較する",
    slugs: ["css-fade-in", "scroll-reveal", "js-web-animations"],
    methods: [
      ["CSS transition", "css-fade-in", "低", "不要", "状態に応じて透過度が変わる場合。状態を切り替えるランドマークや操作を決めます。"],
      ["Intersection Observer", "scroll-reveal", "中", "標準 JavaScript", "画面に入ったタイミングで発火させたい場合。動きを減らす設定でも本文を読めるようにします。"],
      ["Web Animations API", "js-web-animations", "中", "標準 JavaScript", "再生や中断を制御したい場合。対応ブラウザを確認し、表示処理は独立させます。"],
    ],
  },
] as const;

export function MethodComparison({ slug, onOpen }: { slug: string; onOpen?: (slug: string) => void }) {
  const comparison = comparisons.find((group) => group.slugs.some((id) => id === slug));
  if (!comparison) return null;
  return (
    <section className="method-comparison" aria-label={comparison.title}>
      <h2>{comparison.title}</h2>
      <div className="method-scroll" role="region" aria-label="実装方法の比較表" tabIndex={0}>
        <table>
          <thead><tr><th scope="col">方法</th><th scope="col">難易度</th><th scope="col">依存</th><th scope="col">選ぶ目安</th></tr></thead>
          <tbody>{comparison.methods.map(([name, id, difficulty, dependency, use]) => (
            <tr key={id}>
              <th scope="row">{id === slug ? name : onOpen ? <a href={"#parts/" + id} onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
                event.preventDefault();
                onOpen(id);
              }}>{name}</a> : <a href={"/parts/" + id}>{name}</a>}</th>
              <td>{difficulty}</td><td>{dependency}</td><td>{use}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </section>
  );
}
