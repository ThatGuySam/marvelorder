const api = "/timeline/api/corrections";
let settings;

export async function mountCorrection(link) {
    if (!link || !location.pathname.startsWith("/timeline/")) return;
    const body = new URL(link.href).searchParams.get("body") || "";
    const page = body.match(/^Page: https:\/\/marvelorder\.com(\/timeline\/(?:title|guides)\/[\w-]+\/)/)?.[1];
    if (!page) return;
    settings ??= fetch(api).then(r => r.json()).catch(() => null);
    const flags = await settings;
    if (!flags?.enabled || !link.isConnected || link.dataset.formMounted) return;
    link.dataset.formMounted = "true";
    const section = document.createElement("details");
    section.style.cssText = "margin:16px 0;color:#edeaff;line-height:1.5";
    section.innerHTML = `
        <summary style="padding:12px 0;cursor:pointer;font-weight:650">Suggest a correction without GitHub</summary>
        <form style="display:grid;gap:14px">
            <small>Your suggestion, source and chosen name may appear in a public pull request. Leave out private details and spoilers.</small>
            <label>What should change?
                <textarea name="change" required minlength="12" maxlength="450" rows="4" placeholder="Cite a passage or timestamp. For dates, give the country and release format."></textarea>
            </label>
            <label>Source URL<input required type="url" name="source" maxlength="300" pattern="https://.+" placeholder="https://"></label>
            <label>Public name (optional)<input name="name" maxlength="40" autocomplete="off"></label>
            <label hidden>Website<input name="website" tabindex="-1" autocomplete="off"></label>
            <label data-email>Email me when it goes live (optional)
                <input type="email" name="email" maxlength="254" autocomplete="email">
                <small>Your email stays out of GitHub. We use it only for this notification.</small>
            </label>
            <button type="submit">Submit for review</button>
        </form>
        <div role="status"></div>`;
    if (!flags.mail) section.querySelector("[data-email]").remove();
    for (const el of section.querySelectorAll("input,textarea,button"))
        el.style.cssText = "display:block;box-sizing:border-box;width:100%;padding:12px;margin-top:4px;color:white;background:#232237;border:1px solid #9089aa;border-radius:12px;corner-shape:squircle;font:inherit;font-size:1rem";
    const form = section.querySelector("form");
    const button = form.querySelector("button");
    const status = section.querySelector('[role="status"]');
    form.addEventListener("submit", async event => {
        event.preventDefault();
        if (button.disabled) return;
        button.disabled = true;
        status.textContent = "Submitting…";
        try {
            const response = await fetch(api, {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), page })
            });
            if (!response.ok) {
                status.textContent = response.status === 429 ? "Duplicate or daily limit reached. Please try tomorrow."
                    : response.status === 400 ? "Check the source URL and your details. Keep the suggestion to one paragraph."
                    : "Submission unavailable. You can still use GitHub.";
                button.disabled = false;
                return;
            }
            const data = await response.json();
            form.remove();
            status.textContent = "Thanks! Your suggestion is awaiting review. ";
            if (data.pr) {
                const pr = document.createElement("a");
                pr.href = "https://github.com/ThatGuySam/marvelorder/pull/" + data.pr;
                pr.textContent = "View pull request #" + data.pr;
                status.append(pr);
            }
        } catch {
            status.textContent = "We couldn’t confirm submission. Check GitHub before retrying.";
            button.disabled = false;
        }
    });
    link.after(section);
}
