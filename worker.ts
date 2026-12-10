import app from "vinext/server/app-router-entry";

const contentPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self'",
  "frame-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const managedHost = /^(?:[a-z0-9-]+-)?aoi-web-parts-zukan[.]aoiroymgc[.]workers[.]dev$/u;
const publicAssets = new Set(["/favicon.svg", "/ogp.png", "/robots.txt", "/sitemap.xml", "/practice-debug.js", "/debug-checklist.tsv"]);

const worker = {
  async fetch(...args: Parameters<typeof app.fetch>) {
    const [request, env] = args;
    const url = new URL(request.url);
    // Cloudflare replaces the incoming protocol header at its edge.
    const protocol = request.headers.get("X-Forwarded-Proto");
    if (managedHost.test(url.hostname) && (protocol === "http" || (protocol === null && url.protocol === "http:"))) {
      url.protocol = "https:";
      url.port = "";
      return Response.redirect(url, 308);
    }
    const assets = (env as { ASSETS?: Fetcher } | undefined)?.ASSETS;
    const isAsset = url.pathname.startsWith("/_next/static/") || publicAssets.has(url.pathname);
    const original = assets && isAsset ? await assets.fetch(request) : await app.fetch(...args);
    const response = new Response(original.body, original);
    response.headers.set("X-Web-Parts-Version", "2.6");
    response.headers.set("Content-Security-Policy", contentPolicy);
    response.headers.set("X-Content-Type-Options", "nosniff");
    response.headers.set("Referrer-Policy", "no-referrer");
    response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=(), display-capture=(), clipboard-write=(self)");
    response.headers.set("X-Frame-Options", "DENY");
    response.headers.set("Strict-Transport-Security", "max-age=31536000");
    return response;
  },
};

export default worker;
