// Serves the timeline at marvelorder.com/. A route for "/" alone would miss
// /?utm_source=x, so this Worker sees every URL without a route of its own and
// hands all of them except the homepage to Netlify unchanged.
export default {
    async fetch(request, env, ctx) {
        ctx.passThroughOnException();
        const home =
            env.HOMEPAGE === "timeline" &&
            new URL(request.url).pathname === "/" &&
            ["GET", "HEAD"].includes(request.method);
        if (home) {
            try {
                const page = await env.TIMELINE.fetch("https://marvelorder.com/timeline/", { method: request.method });
                if (page.status === 200) {
                    const response = new Response(page.body, page);
                    // Netlify sent this on the old homepage.
                    response.headers.set("Strict-Transport-Security", "max-age=31536000");
                    return response;
                }
                console.error("Timeline returned " + page.status + ". Serving the Netlify homepage.");
            } catch (error) {
                console.error("Timeline failed. Serving the Netlify homepage.", error);
            }
        }
        return fetch(request);
    },
};
