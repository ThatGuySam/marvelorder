const endpoint = "/timeline/api/";
const clean = ({ list, seen }) => ({ list: [...list], seen: [...seen].sort() });
const same = (a,b) => JSON.stringify(clean(a)) === JSON.stringify(clean(b));

async function api(path, payload) {
    const res = await fetch(endpoint + path, {
        cache: "no-store",
        ...(payload && {
            method: path === "list" ? "PUT" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        }),
    });
    if (res.status === 401 && path === "list" && !payload) return null;
    if (!res.ok) throw new Error({
        400: "Check your email or code and try again.",
        401: "Please sign in again.",
        409: "Another device saved a change. Please sync again.",
        429: "Please wait a minute before trying again.",
    }[res.status] || "Sync unavailable. Try again later.");
    return res.json();
}

export async function mountAccount(container, { read, write }) {
    if (!container) return;
    let remote;
    try { remote = await api("list"); } catch { return; }
    if (remote?.disabled) return;
    container.hidden = false;
    const message = document.createElement("p");
    message.setAttribute("role","status");
    const controls = document.createElement("div");
    controls.style.cssText = "display:flex;flex-wrap:wrap;gap:.5rem";
    container.replaceChildren(message, controls);

    function button(text, run) {
        const el = document.createElement("button");
        el.type = "button";
        el.textContent = text;
        el.onclick = async () => {
            controls.inert = true;
            try { await run(); }
            catch (err) {
                message.textContent = err.message;
                if (remote) signedIn(err.message);
            } finally { controls.inert = false; }
        };
        controls.append(el);
    }

    function promptEmail(email) {
        controls.replaceChildren();
        message.textContent = email
            ? "Enter the code we sent to " + email + ". It expires in five minutes."
            : "Sync My list and Seen across devices. Sign in or register with your email.";
        const input = document.createElement("input");
        input.type = email ? "text" : "email";
        input.autocomplete = email ? "one-time-code" : "email";
        input.placeholder = email ? "6-digit code" : "Email address";
        input.setAttribute("aria-label",input.placeholder);
        input.required = true;
        if (email) { input.inputMode = "numeric"; input.pattern = "[0-9]{6}"; }
        controls.append(input);
        button(email ? "Sign in" : "Email a code", async () => {
            if (!input.reportValidity()) return;
            const value = input.value.trim();
            if (!email) {
                await api("auth/email-otp/send-verification-otp", {email:value,type:"sign-in"});
                promptEmail(value);
                return;
            }
            await api("auth/sign-in/email-otp", {email,otp:value});
            remote = await api("list");
            if (!remote || remote.disabled) throw Error("Sign-in failed. Please allow cookies.");
            signedIn();
        });
        if (email) button("Start over", () => promptEmail());
    }

    function signedIn(status = "Sync only My list and Seen. Signing out keeps your local copy.") {
        controls.replaceChildren();
        message.textContent = "Signed in as " + remote.email + ". " + status;
        button("Sync now", async () => {
            const latest = await api("list");
            if (latest?.disabled) { container.hidden = true; return; }
            if (!latest || latest.user !== remote.user) {
                remote = latest;
                return latest ? signedIn("Account changed. Review before syncing.") : promptEmail();
            }
            remote = latest;
            const key = "marvelorder.sync." + remote.user;
            const base = JSON.parse(localStorage.getItem(key) || "null");
            const local = clean(await read());
            async function apply(next) {
                if (!same(local, await read())) return signedIn("Local changes detected. Please sync again.");
                if (!same(next, remote)) await api("list", { ...next, user:remote.user, revision:remote.revision });
                if (!same(local, await read())) return signedIn("Local changes detected. Please sync again.");
                if (!same(next, local)) await write(next);
                localStorage.setItem(key, JSON.stringify(clean(next)));
                signedIn("My list and Seen synced. Sync again after editing.");
            }
            if (!remote.revision) return apply(local);
            if (!base && !local.list.length && !local.seen.length) return apply(clean(remote));
            if (same(local, remote) || (base && same(base, remote))) return apply(local);
            if (base && same(local, base)) return apply(clean(remote));
            controls.replaceChildren();
            message.textContent = "This device has " + local.list.length + " titles and " + local.seen.length +
                " seen. Your account has " + remote.list.length + " titles and " + remote.seen.length +
                " seen. Combine keeps the account order and adds local titles.";
            button("Combine both", () => apply({
                list:[...new Set([...remote.list, ...local.list])],
                seen:[...new Set([...remote.seen, ...local.seen])],
            }));
            button("Replace local with account", () => apply(clean(remote)));
            button("Replace account with local", () => apply(local));
            button("Cancel", () => signedIn());
        });
        button("Sign out", async () => {
            await api("auth/sign-out", {});
            localStorage.removeItem("marvelorder.sync." + remote.user);
            remote = null;
            promptEmail();
        });
    }
    if (remote) signedIn();
    else promptEmail();
}
