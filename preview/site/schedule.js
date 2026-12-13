import { calendar } from "./ics.js";
import { name } from "./routes.js";

const api = "/timeline/api/calendar";
const storageKey = "marvelorder.calendar.v1";
const preferencesKey = storageKey + ".preferences";
const token = /^[\w-]{43}$/;
const pad = n => String(n).padStart(2, "0");
const day = date => [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join("-");

// Construct each local wall time separately. Adding 24 hours drifts across DST.
export function calendarEvents(rows, pace, date, time) {
    const [year, month, start] = date.split("-").map(Number);
    const [hour, minute] = time.split(":").map(Number);
    return rows.map(({ slug }, index) => {
        const local = new Date(year, month - 1, start + Math.floor(index * pace), hour, minute);
        if (local.getHours() !== hour || local.getMinutes() !== minute)
            throw new Error("A clock change skips this time. Choose another hour.");
        return { slug, start: local.toISOString() };
    });
}

export function mountSchedule(container) {
    if (!container) return () => {};
    const now = new Date();
    const first = new Date(now);
    if (now.getHours() >= 19) first.setDate(first.getDate() + 1);
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const format = new Intl.DateTimeFormat(undefined, {
        weekday: "short", month: "short", day: "numeric", year: "numeric",
        hour: "numeric", minute: "2-digit"
    });
    container.innerHTML = `
        <h2>Movie nights</h2>
        <p data-count></p>
        <div data-plan>
            <div class="calendar-controls">
                <label>First night<input type="date" required></label>
                <label>Start time<input type="time" value="19:00" required></label>
            </div>
            <small data-zone></small>
            <ol aria-label="Upcoming watch dates" tabindex="0"></ol>
            <button type="button" class="primary" data-download>Download calendar (.ics)</button>
            <small>One-time import. Changes here won’t update the file.</small>
        </div>
        <details hidden>
            <summary>Calendar subscription</summary>
            <p>Publishing saves these titles and times on MarvelOrder. Anyone with the link can see them. Only this browser holds the key to update or revoke the link. Revoke before clearing browser data.</p>
            <p data-draft hidden></p>
            <div class="calendar-buttons">
                <button type="button" data-publish>Publish subscription link</button>
                <button type="button" data-revoke hidden>Revoke link</button>
            </div>
            <div data-links hidden>
                <label>Subscription URL<input readonly type="text" spellcheck="false"></label>
                <div class="calendar-buttons">
                    <button type="button" data-copy>Copy link</button>
                    <a data-apple rel="noreferrer">Subscribe in Apple Calendar ↗</a>
                </div>
                <p>In <a href="https://calendar.google.com/calendar/u/0/r/settings/addbyurl" target="_blank" rel="noreferrer">Google Calendar on a computer</a>, choose Other calendars → + → From URL. Paste the link and select Add calendar.</p>
                <small>Use Update subscription after changing your plan. Calendar apps may take time to refresh. Revoking stops future access but can’t remove downloaded events.</small>
            </div>
            <div role="status"></div>
        </details>`;
    const $ = s => container.querySelector(s);
    const date = $('[type="date"]'), time = $('[type="time"]');
    const publish = $("[data-publish]"), revoke = $("[data-revoke]");
    const url = $("[readonly]"), status = $("[role=status]"), details = $("details");
    const download = $("[data-download]");
    date.min = day(now);
    date.max = "9990-12-31";
    date.value = day(first);
    let rows = [], pace = 7, events = [], keys, enabled = false, busy = false, sessionOnly = false;

    const cadence = document.querySelector("#pace");
    try {
        const saved = JSON.parse(localStorage.getItem(preferencesKey));
        // Restore even a past date. Require a new start explicitly before republishing.
        if (/^\d{4}-\d{2}-\d{2}$/.test(saved?.date)) date.value = saved.date;
        if (/^\d{2}:\d{2}$/.test(saved?.time)) time.value = saved.time;
        if (cadence && [1,3.5,7].includes(saved?.pace)) cadence.value = String(saved.pace);
    } catch { /* Keep local defaults if preferences are unavailable. */ }

    function remember() {
        if (!date.value || !time.value) return;
        try {
            localStorage.setItem(preferencesKey, JSON.stringify({
                date: date.value, time: time.value, pace: Number(cadence?.value || pace)
            }));
        } catch { /* One-time downloads do not need browser storage. */ }
    }
    cadence?.addEventListener("change", remember);

    function readKeys() {
        const value = JSON.parse(localStorage.getItem(storageKey));
        if (token.test(value?.readToken) && token.test(value?.editToken)) return value;
    }
    try { keys = readKeys(); } catch { /* Local downloads still work. */ }

    function controls() {
        details.hidden = !keys && (!enabled || !rows.length);
        publish.textContent = keys ? "Update subscription" : "Publish subscription link";
        const same = keys && keys.published === JSON.stringify(events);
        $("[data-draft]").hidden = !keys;
        $("[data-draft]").textContent = same ? "This plan matches your subscription."
            : "Your subscription still uses the last published plan. Updating replaces all its dates with the preview above.";
        publish.disabled = busy || !enabled || !events.length || !!same;
        revoke.disabled = busy || !enabled;
        revoke.hidden = $("[data-links]").hidden = !keys;
        url.value = keys ? location.origin + api + "/" + keys.readToken + ".ics" : "";
        if (keys) $("[data-apple]").href = url.value.replace(/^https?:/, "webcal:");
        else $("[data-apple]").removeAttribute("href");
    }
    fetch(api, { cache: "no-store" }).then(r => r.json()).then(data => {
        enabled = data.enabled === true;
    }).catch(() => {}).finally(() => {
        if (!enabled && keys) status.textContent = "Subscription service unavailable. Try again later.";
        controls();
    });

    function render() {
        events = [];
        const list = $("ol");
        list.replaceChildren();
        $("[data-plan]").hidden = !rows.length;
        const count = $("[data-count]");
        count.textContent = rows.length ? "Each unseen film or season gets a two-hour slot. Choose your watching pace above."
            : "Save an unseen title to plan your first night.";
        $("[data-zone]").textContent = zone + " · " + ({7:"Weekly",3.5:"Twice a week",1:"Nightly"})[pace];
        if (rows.length > 300) count.textContent = "Choose up to 300 unseen titles.";
        else if (rows.length && ![date,time].every(input => input.validity.valid))
            count.textContent = "Choose a date from today onward and a start time.";
        else if (rows.length) {
            try {
                events = calendarEvents(rows, pace, date.value, time.value);
                if (Date.parse(events[0].start) < Date.now()) {
                    count.textContent = "Choose a start time in the future.";
                    events = [];
                }
            } catch (error) { count.textContent = error.message; }
        }
        events.forEach(({ start }, index) => {
            const item = document.createElement("li");
            const stamp = document.createElement("time");
            stamp.dateTime = start;
            stamp.textContent = format.format(new Date(start));
            const title = document.createElement("strong");
            title.textContent = name(rows[index]);
            item.append(stamp, title);
            list.append(item);
        });
        download.disabled = !events.length;
        controls();
    }

    async function change(method) {
        if (busy || (method === "DELETE" && !confirm("Revoke this calendar link for all subscribers?"))) return;
        busy = true;
        controls();
        status.textContent = "Saving…";
        try {
            if (!sessionOnly && JSON.stringify(readKeys()) !== JSON.stringify(keys))
                throw new Error("Calendar settings changed in another tab. Reload before continuing.");
            if (!keys) {
                localStorage.setItem(storageKey, "null");
                localStorage.removeItem(storageKey);
            }
            const snapshot = JSON.stringify(events);
            const response = await fetch(api, {
                method,
                headers: {
                    ...(keys && { Authorization: "Bearer " + keys.editToken }),
                    ...(method !== "DELETE" && { "Content-Type": "application/json" })
                },
                body: method === "DELETE" ? undefined : JSON.stringify({ events }),
                redirect: "error"
            });
            if (response.status === 429) throw new Error("Too many requests. Try again later.");
            if (!response.ok) throw new Error("Couldn’t save. Check the schedule and try again.");
            if (method === "POST") {
                const { readToken, editToken } = await response.json();
                if (!token.test(readToken) || !token.test(editToken)) throw new Error("Invalid calendar link.");
                keys = { readToken, editToken };
            }
            if (method !== "DELETE") {
                remember();
                keys.published = snapshot;
                try { localStorage.setItem(storageKey, JSON.stringify(keys)); }
                catch {
                    sessionOnly = true;
                    status.textContent = "This plan is live but browser storage failed. Revoke the link before leaving.";
                    return;
                }
            } else if (method === "DELETE") {
                if (!sessionOnly) localStorage.removeItem(storageKey);
                keys = null;
                sessionOnly = false;
            }
            status.textContent = method === "DELETE" ? "Link revoked." : "Subscription saved.";
        } catch (error) {
            status.textContent = error instanceof DOMException ? "Enable browser storage to manage subscriptions." : error.message;
        } finally {
            busy = false;
            controls();
        }
    }

    download.onclick = () => {
        const data = calendar({
            id: "watch-plan", revision: 0, modified: Date.now(),
            events: JSON.stringify(events.map((event, i) => ({ ...event, title: name(rows[i]) })))
        });
        const file = new Blob([data], { type: "text/calendar;charset=utf-8" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(file);
        a.download = "marvelorder-watch-plan.ics";
        container.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    };
    publish.onclick = () => change(keys ? "PUT" : "POST");
    revoke.onclick = () => change("DELETE");
    url.onclick = () => url.select();
    $("[data-copy]").onclick = async () => {
        try {
            await navigator.clipboard.writeText(url.value);
            status.textContent = "Link copied.";
        } catch {
            url.select();
            status.textContent = "Copy the selected link.";
        }
    };
    date.oninput = time.oninput = () => { remember(); render(); };
    return (next, days) => {
        rows = next;
        pace = days;
        render();
    };
}
