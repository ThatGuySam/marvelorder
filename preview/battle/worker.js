export default {
    async fetch(request, env) {
        const u = new URL(request.url);
        if (u.pathname === "/battleworld") {
            u.pathname += "/";
            return Response.redirect(u, 308);
        }
        const path = u.pathname.match(/^\/battleworld\/([\w.-]*)$/);
        if (!path) return new Response("Not found", { status: 404 });
        u.pathname = "/" + (path[1] || "index.html");
        return env.ASSETS.fetch(new Request(u, request));
    },
};
