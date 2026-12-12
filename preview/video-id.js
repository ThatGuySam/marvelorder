export function videoId(input) {
    try {
        const u = new URL(input);
        if (u.protocol !== "https:") return;
        const id =
            u.hostname === "youtu.be"
                ? u.pathname.slice(1)
                : /^(www\.|m\.)?youtube\.com$/.test(u.hostname)
                ? u.pathname === "/watch"
                    ? u.searchParams.get("v")
                    : u.pathname.match(/^\/(?:embed|shorts)\/([^/]+)$/)?.[1]
                : null;
        if (/^[\w-]{11}$/.test(id)) return id;
    } catch {}
}
