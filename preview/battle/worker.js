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
        const asset = await env.ASSETS.fetch(new Request(u, request));
        if (!asset.ok || !path[1].endsWith(".glb")) return asset;
        const download = new Response(asset.body, asset);
        download.headers.set("Content-Type", "model/gltf-binary");
        download.headers.set(
            "Content-Disposition",
            'attachment; filename="' + path[1] + '"'
        );
        return download;
    },
};
