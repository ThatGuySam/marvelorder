import { handleCalendar } from "./calendar.js";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const db = new DatabaseSync(":memory:");
db.exec(readFileSync(new URL("calendar.sql", import.meta.url), "utf8"));
const title = "Guardians, Vol. 3; " + "✨".repeat(64) + "\r\nATTENDEE:foo";
const item = { slug: "guardians", start: "2027-02-28T23:30:00.000Z" };
const env = {
    ACCOUNT_DB: {
        prepare(sql) {
            const stmt = db.prepare(sql);
            return { first: () => stmt.get(), bind: (...args) => ({
                first: () => stmt.get(...args),
                run: () => ({ meta:stmt.run(...args) }),
            }) };
        }
    },
    ASSETS: { fetch(url) {
        assert.equal(url, "https://assets.invalid/catalog.json");
        return Response.json([{ slug:item.slug, title }, { slug:"gone", archived:true }]);
    } }
};
const origin = "https://marvelorder.com";
const base = origin + "/timeline/api/calendar";
function call(method, { token, body, ip = "192.0.2.1", from = origin } = {}) {
    const data = JSON.stringify(body);
    const read = ["GET","HEAD"].includes(method);
    const url = read && token ? base + "/" + token + ".ics" : base;
    return handleCalendar(new Request(url, { method, body:data, headers:{
        "content-type":"application/json", "content-length":String(data?.length || 0),
        "cf-connecting-ip":ip, ...(!read && {origin:from, authorization:"Bearer " + token})
    } }), env);
}

assert.deepEqual(await (await call("GET")).json(), { enabled:true });
assert.deepEqual(await (await handleCalendar(new Request(base),{})).json(), { enabled:false });
const body = { events:[item] };
assert.equal((await call("POST", {body, from:"https://other.invalid"})).status,403);
for (const invalid of [
    { events:[] }, { events:[item,item] }, { events:[{...item,slug:"other"}] },
    { events:[{...item,slug:"gone"}] }, { events:[{...item,start:"2027-02-29T23:30:00.000Z"}] },
    { events:[{...item,title:"custom"}] }, { ...body, email:"private@example.org" },
]) assert.equal((await call("POST", {body:invalid,ip:"192.0.2.2"})).status,400);

const created = await call("POST", {body});
assert.equal(created.status,201);
const {readToken,editToken} = await created.json();
assert.notEqual(readToken,editToken);
const stored = JSON.stringify(db.prepare("SELECT * FROM calendar_feeds").all());
for (const secret of [readToken,editToken,"192.0.2.1"]) assert.ok(!stored.includes(secret));
assert.equal((await call("GET", {token:editToken})).status,404);
assert.equal((await call("DELETE", {token:readToken})).status,404);
assert.equal((await call("PUT", {token:readToken,body})).status,404);
assert.equal((await call("HEAD", {token:readToken})).body,null);
const feed = await call("GET", {token:readToken});
assert.match(feed.headers.get("cache-control"),/no-store/);
assert.match(feed.headers.get("content-type"),/^text\/calendar/);
const text = await feed.text();
assert.ok(text.endsWith("END:VCALENDAR\r\n"));
assert.ok(text.split("\r\n").every(line => Buffer.byteLength(line) <= 75));
assert.ok(!text.includes("\nATTENDEE"));
assert.ok(text.replaceAll("\r\n ","").includes("Guardians\\, Vol. 3\\; " + "✨".repeat(64) + "\\nATTENDEE:foo"));
assert.match(text,/DTSTART:20270228T233000Z\r\nDTEND:20270301T013000Z/);
assert.match(text,/SEQUENCE:0/);
const updated = {events:[{...item,start:"2027-04-03T11:00:00.000Z"}]};
assert.equal((await call("PUT", {token:editToken, body:updated})).status,200);
const changed = await (await call("GET", {token:readToken})).text();
assert.match(changed,/SEQUENCE:1/);
assert.match(changed,/DTSTART:20270403T110000Z/);
assert.equal(changed.match(/UID:.+/)[0], text.match(/UID:.+/)[0]);
assert.equal((await call("DELETE", {token:editToken})).status,200);
assert.equal((await call("GET", {token:readToken})).status,404);
assert.equal((await call("PUT", {token:editToken,body})).status,404);
for (let i=0; i<7; i++) assert.equal((await call("POST", {body})).status,201);
assert.equal((await call("POST", {body})).status,429);
assert.equal((await call("POST", {body,ip:"192.0.2.3"})).status,201);
console.log("PASS calendar validation, token isolation, RFC folding, sequence, rescheduling, revocation and rate limits");
