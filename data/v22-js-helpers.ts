import { aliases, apiRef, jsRef, type Entry, type Topic } from "./schema.ts";

export type ValueExample = [
  id: string, name: string, nameJa: string, description: string, phrases: string,
  setup: string, expression: string, expected: string, example: string, change: string,
  caution: string, reference: string, level?: Entry["level"],
];

export function valueExamples(rows: ValueExample[], { asynchronous = false } = {}): Entry[] {
  return rows.map(([id, name, nameJa, description, phrases, setup, expression, expected, example, change, caution, reference, level]) => ({
    slug: `js-${id}`, name, nameJa, description, aliases: aliases(phrases),
    kind: "sample", level: level ?? "初級", topics: ["JavaScript"],
    example, expected, change, caution, reference: reference.startsWith("https:") ? reference : jsRef + reference,
    code: {
      html: `<p data-js-${id}>実行結果 <output></output></p>`,
      javascript: `(${asynchronous ? "async " : ""}() => {\n${setup ? setup.split("\n").map((line) => `  ${line}\n`).join("") : ""}  const result = ${expression};\n  for (const output of document.querySelectorAll('[data-js-${id}] output')) {\n    output.textContent = result !== null && typeof result === 'object'\n      ? JSON.stringify(result)\n      : String(result);\n  }\n})();`,
    },
  }));
}

export type DomExample = [
  id: string, name: string, nameJa: string, description: string, phrases: string,
  html: string, javascript: string, expected: string, example: string, change: string,
  caution: string, reference: string, topics?: Topic[], level?: Entry["level"], related?: string[],
];

export function domExamples(rows: DomExample[]): Entry[] {
  return rows.map(([id, name, nameJa, description, phrases, source, javascript, expected, example, change, caution, reference, topics, level, related]) => {
    const styles = [...source.matchAll(/<style>([\s\S]*?)<\/style>\n?/g)].map((match) => match[1]);
    const html = source.replace(/<style>[\s\S]*?<\/style>\n?/g, "");
    return {
      slug: `js-${id}`, name, nameJa, description, aliases: aliases(phrases),
      kind: "sample", level: level ?? "初級", topics: topics ?? ["JavaScript", "HTML"],
      example, expected, change, caution, related, reference: reference.startsWith("https:") ? reference : apiRef + reference,
      code: {
        html: `<div data-js-${id}>\n${html}\n</div>`,
        ...(styles.length ? { css: styles.join("\n") } : {}),
        javascript: `for (const demo of document.querySelectorAll('[data-js-${id}]')) {\n${javascript.split("\n").map((line) => `  ${line}`).join("\n")}\n}`,
      },
    };
  });
}
