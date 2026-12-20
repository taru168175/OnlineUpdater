// =========================================================================
//  onlineupdater worker
// -------------------------------------------------------------------------
//  • /k , /key/view , /?t=...  → panda worker-এ forward
//    (ticket / referer / bot-UA / DB — সব panda worker-ই করে)
//  • index.html (new key page UI) → env.ASSETS থেকে serve
//    রুট (/) থেকে সরাসরি খুললে sample key না দেখিয়ে "Short Link Required"
//    state দেখায় — config inject করা হয়।
// =========================================================================

const PANDA_ORIGIN = "https://panda.panel-baba-official.workers.dev";
const CONFIG_TOKEN = "/*__KEY_PAGE_CONFIG__*/ null";

const DIRECT_ACCESS_BLOCK = {
    error: {
        preset: "invalid_link",
        title: "Short Link Required",
        message: "Open this page through the official short link you received to view your key.",
    },
};

function injectConfig(html, cfg) {
    const json = JSON.stringify(cfg)
        .replace(/</g, "\\u003c")
        .replace(/>/g, "\\u003e")
        .replace(/&/g, "\\u0026")
        .replace(/\u2028/g, "\\u2028")
        .replace(/\u2029/g, "\\u2029");
    return html.replace(CONFIG_TOKEN, () => json);
}

export default {
    async fetch(request, env) {
        const url = new URL(request.url);

        const isKeyRoute =
            url.pathname === "/k" ||
            url.pathname === "/key/view" ||
            (url.pathname === "/" && url.searchParams.has("t"));

        if (isKeyRoute) {
            const target = new URL(url.pathname + url.search, PANDA_ORIGIN);
            const headers = new Headers(request.headers);
            headers.delete("host");
            return fetch(target.toString(), {
                method: request.method,
                headers,
                redirect: "manual",
            });
        }

        if (!env || !env.ASSETS) {
            return new Response("Not Found", { status: 404 });
        }

        const asset = await env.ASSETS.fetch(request);
        const ct = asset.headers.get("content-type") || "";
        const isIndex = url.pathname === "/" || url.pathname === "/index.html";

        if (isIndex && ct.includes("text/html") && asset.status === 200) {
            const html = await asset.text();
            return new Response(injectConfig(html, DIRECT_ACCESS_BLOCK), {
                status: 200,
                headers: {
                    "Content-Type": "text/html; charset=utf-8",
                    "Cache-Control": "no-store, max-age=0",
                    "X-Robots-Tag": "noindex, nofollow",
                },
            });
        }

        return asset;
    },
};
