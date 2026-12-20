// =========================================================================
//  onlineupdater worker — /k key page route
// -------------------------------------------------------------------------
//  এই worker আগে শুধু static index.html সার্ভ করত, তাই /k?t=... → 404।
//  এখন:
//    • /k , /key/view  (এবং /?t=...)  → panda worker-এ forward করে দেয়
//      (ticket চেক, referer চেক, bot-UA চেক, DB — সব panda worker-ই করে)
//    • বাকি সব path (index.html সহ)   → আগের মতোই static assets
// =========================================================================

const PANDA_ORIGIN = "https://panda.panel-baba-official.workers.dev";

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

        // আগের static সাইট (index.html) অক্ষত
        if (env && env.ASSETS) {
            return env.ASSETS.fetch(request);
        }
        return new Response("Not Found", { status: 404 });
    },
};
