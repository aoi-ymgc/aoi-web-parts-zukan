import type { Code } from "../data/schema";

export const codeLanguage = { html: "HTML", css: "CSS", javascript: "JavaScript" } as const;

export function splitCode(source: string): Code {
  const css = [...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)]
    .map((match) => match[1].trim())
    .join("\n\n");
  const javascript = [...source.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)]
    .map((match) => match[1].trim())
    .join("\n\n");
  const html = source
    .replace(/<style[^>]*>[\s\S]*?<\/style>/g, "")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/g, "")
    .trim();
  return { html, css, javascript };
}

export function joinCode(code: Code): string {
  const css = code.css.replace(/<\/style/gi, "<\\/style");
  const javascript = code.javascript.replace(/<\/script/gi, "<\\/script");
  return [
    code.html,
    css && "<style>\n" + css + "\n</style>",
    javascript && "<script>\n" + javascript + "\n</script>",
  ]
    .filter(Boolean)
    .join("\n\n");
}
