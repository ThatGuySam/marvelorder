import {DatabaseSync} from "node:sqlite";
import {getMigrations} from "better-auth/db/migration";
import {writeFileSync} from "node:fs";
const migration = await getMigrations({database:new DatabaseSync(":memory:"), rateLimit:{storage:"database"}});
writeFileSync(new URL("./0001.sql",import.meta.url), (await migration.compileMigrations()) + `
create table watchlist (
  user_id text primary key references user(id) on delete cascade,
  revision integer not null,
  snapshot text not null
);
`);
