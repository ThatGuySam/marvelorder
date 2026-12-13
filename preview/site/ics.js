const origin = "https://marvelorder.com";
const utf8 = new TextEncoder();

function fold(line) {
    if (utf8.encode(line).length <= 75) return line;
    let result = "", width = 0;
    for (const char of line) {
        const size = utf8.encode(char).length;
        if (width + size > 75) {
            result += "\r\n ";
            width = 1;
        }
        result += char;
        width += size;
    }
    return result;
}

const stamp = ms => new Date(ms).toISOString().replace(/[-:]/g,"").slice(0,15) + "Z";
const escapeText = text => text.replace(/[\\,;]/g, "\\$&").replace(/\r\n?|\n/g, "\\n");
export function calendar(row) {
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//MarvelOrder//Watch plan//EN",
        "CALSCALE:GREGORIAN", "X-WR-CALNAME:MarvelOrder"];
    for (const { slug, title, start } of JSON.parse(row.events)) {
        const time = Date.parse(start);
        lines.push("BEGIN:VEVENT", "UID:" + row.id + "-" + slug + "@marvelorder.com",
            "SEQUENCE:" + row.revision, "DTSTAMP:" + stamp(row.modified), "LAST-MODIFIED:" + stamp(row.modified),
            "DTSTART:" + stamp(time), "DTEND:" + stamp(time + 120 * 60000),
            "SUMMARY:" + escapeText(title), "URL:" + origin + "/timeline/title/" + slug + "/", "END:VEVENT");
    }
    lines.push("END:VCALENDAR", "");
    return lines.map(fold).join("\r\n");
}
