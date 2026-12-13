import { account } from "./index.js";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const db = new DatabaseSync(":memory:");
db.exec(readFileSync(new URL("./0001.sql", import.meta.url), "utf8"));
const env = {
    ACCOUNT_DB: {
        exec:sql => db.exec(sql),
        batch: statements => statements.map(s => s.all()),
        prepare(sql) {
            const stmt = db.prepare(sql);
            return {bind(...args){
                return {
                    first:() => stmt.get(...args),
                    run:() => ({meta:stmt.run(...args)}),
                    all:() => ({results:stmt.all(...args),meta:db.prepare("SELECT changes() as changes").get()})
                };
            }};
        }
    },
    BETTER_AUTH_SECRET: crypto.randomUUID().repeat(2), MAIL_FROM:"test@example.org",
    EMAIL: {async send({from, to, text, subject}) {
        assert.equal(from, env.MAIL_FROM);
        assert.equal(to, recipient);
        assert.equal(subject, "Sign in to MarvelOrder");
        otp = text.match(/\d{6}/)[0];
        return {messageId:crypto.randomUUID()};
    }}
};
let otp, recipient;
const origin = "https://marvelorder.com";
const call = (path, method, payload, cookie="", source=origin) => {
    const body = JSON.stringify(payload);
    const request = new Request(origin + "/timeline/api/" + path, {method,body,headers:{
        cookie,origin:source,"cf-connecting-ip":"192.0.2.1","content-type":"application/json","content-length":String(body?.length||0)
    }});
    return account(request,env);
};
async function login(email) {
    otp = null;
    recipient = email;
    assert.equal((await call("auth/email-otp/send-verification-otp","POST",{email,type:"sign-in"})).status,200);
    assert.ok(otp);
    const response = await call("auth/sign-in/email-otp","POST",{email,otp});
    assert.equal(response.status,200);
    return response.headers.get("set-cookie").split(";")[0];
}
assert.equal((await call("list","GET")).status,401);
const a = await login("one@example.org");
const initial = await (await call("list","GET",undefined,a)).json();
assert.equal(initial.revision,0);
const update = {...initial,list:["movie/15"],seen:["tv/1"]};
assert.equal((await call("list","PUT",update,a,"https://wrong.invalid")).status,403);
assert.equal((await call("list","PUT",{...update,seen:["<bad>"]},a)).status,400);
assert.equal((await call("list","PUT",update,a)).status,200);
assert.equal((await call("list","PUT",update,a)).status,409);
const phone = await login("one@example.org");
assert.deepEqual(await (await call("list","GET",undefined,phone)).json(),{...update,revision:1});
const b = await login("two@example.org");
assert.equal((await (await call("list","GET",undefined,b)).json()).revision,0);
assert.equal((await call("list","PUT",update,b)).status,400);
assert.equal((await call("auth/sign-out","POST",{},a)).status,200);
assert.equal((await call("list","GET",undefined,a)).status,401);
console.log("PASS: email OTP, session isolation, cross-device sync, validation, conflict and logout");
const disabled = await account(new Request(origin+"/timeline/api/list"), {});
assert.deepEqual(await disabled.json(), {disabled:true});

// Exercise the client conflict decisions using the second session, without a public server.
const {mountAccount} = await import("../../site/account.js");
class Element {
    style = {};
    children = [];
    setAttribute() {}
    append(el) { this.children.push(el); }
    replaceChildren(...els) { this.children = els; }
}
const host = new Element();
const memory = new Map();
globalThis.localStorage = {
    getItem:key => memory.get(key),
    setItem:(key,value) => memory.set(key,value),
};
globalThis.document = {createElement:() => new Element()};
globalThis.fetch = (url,init) => call(url.split("/api/")[1],init.method || "GET",init.body && JSON.parse(init.body),phone);
let local = {list:["movie/16"],seen:[]};
await mountAccount(host, { read:()=>local, write:value=>{local=value;} });
const click = text => host.children[1].children.find(b=>b.textContent===text).onclick();
await click("Sync now");
await click("Combine both");
assert.deepEqual(local, {list:["movie/15","movie/16"],seen:["tv/1"]});
local.list.shift();
await click("Sync now");
const synced = await (await call("list","GET",undefined,phone)).json();
assert.deepEqual(synced.list,["movie/16"]);
await call("list","PUT",{...synced,list:["movie/42"]},phone);
await click("Sync now");
assert.deepEqual(local.list,["movie/42"]);
local.list.push("movie/123");
await call("list","PUT",{...synced,revision:synced.revision+1,list:["movie/43"]},phone);
await click("Sync now");
await click("Cancel");
assert.deepEqual(local.list,["movie/42","movie/123"]);
console.log("PASS: first merge, remote and local edits, concurrent edits and cancellation");
