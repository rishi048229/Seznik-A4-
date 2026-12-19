// Runs db/001_init.sql on an in-process Postgres (PGlite) and checks the sync rules and the query plans.
//   npm run db:check
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { citext } from '@electric-sql/pglite/contrib/citext';

const sql = readFileSync(new URL('./001_init.sql', import.meta.url), 'utf8');
const db = new PGlite({ extensions: { citext } });
let failures = 0;
const ok = (cond, msg) => { if (!cond) { failures += 1; console.error('FAIL', msg); } else console.log('ok  ', msg); };

await db.exec(sql);
await db.exec(`insert into users (id, email) values ('00000000-0000-0000-0000-00000000000a', 'a@example.com'), ('00000000-0000-0000-0000-00000000000b', 'b@example.com')`);
const A = '00000000-0000-0000-0000-00000000000a';
const B = '00000000-0000-0000-0000-00000000000b';

const push = async (user, device, items) =>
  (await db.query('select * from sync_push($1, $2, $3::jsonb)', [user, device, JSON.stringify(items)])).rows;
const item = (id, cts, extra = {}) => ({ collection: 'documents', id, client_updated_at: cts, size_bytes: 100, data: { v: cts }, meta: { kind: 'bill', title: id }, ...extra });

// new item
let r = await push(A, 'ph1', [item('b1', 1000)]);
ok(r[0].status === 'ok' && r[0].out_rev === 1 && Number(r[0].out_seq) === 1, 'new item is accepted with rev 1, seq 1');

// idempotent retry
r = await push(A, 'ph1', [item('b1', 1000)]);
ok(r[0].status === 'ok' && r[0].out_rev === 1, 'retry of the same write changes nothing');

// edit with the right base rev
r = await push(A, 'ph1', [item('b1', 2000, { base_rev: 1 })]);
ok(r[0].status === 'ok' && r[0].out_rev === 2 && Number(r[0].out_seq) === 2, 'edit with matching base_rev -> rev 2, seq 2');

// stale base rev + older clock -> conflict
r = await push(A, 'web1', [item('b1', 1500, { base_rev: 1 })]);
ok(r[0].status === 'conflict' && r[0].out_rev === 2, 'stale base_rev with older clock -> conflict');

// stale base rev + newer clock -> last writer wins
r = await push(A, 'web1', [item('b1', 3000, { base_rev: 1 })]);
ok(r[0].status === 'ok' && r[0].out_rev === 3, 'stale base_rev with newer clock -> accepted');

// delete = tombstone and counts
r = await push(A, 'ph1', [item('b1', 4000, { base_rev: 3, deleted: true })]);
ok(r[0].status === 'ok', 'delete accepted');
let t = (await db.query(`select deleted, data, size_bytes from items where user_id=$1 and id='b1'`, [A])).rows[0];
ok(t.deleted === true && t.data === null && t.size_bytes === 0, 'tombstone keeps no data');
let us = (await db.query('select seq, items_count, items_bytes from user_sync where user_id=$1', [A])).rows[0];
ok(Number(us.seq) === 4 && us.items_count === 0 && Number(us.items_bytes) === 0, 'user_sync counters follow (seq 4, 0 items, 0 bytes)');

// batch: several items, order preserved
r = await push(A, 'ph1', [item('b2', 10), item('b3', 11), { ...item('d1', 12), collection: 'designs' }]);
ok(r.length === 3 && r.every((x) => x.status === 'ok') && r.map((x) => Number(x.out_seq)).join() === '5,6,7', 'batch of 3 -> seq 5,6,7 in order');

// isolation
r = await push(B, 'ph9', [item('b2', 10)]);
ok(r[0].status === 'ok' && Number(r[0].out_seq) === 1, 'user B starts at seq 1 and shares nothing with A');
const bSees = (await db.query('select count(*)::int n from items where user_id=$1', [B])).rows[0].n;
ok(bSees === 1, 'user B sees only their own rows');

// quota
await db.exec(`update users set storage_quota_bytes = 250 where id = '${B}'`);
r = await push(B, 'ph9', [item('big', 20, { size_bytes: 500 })]);
ok(r[0].status === 'quota', 'write over the storage quota is refused');

// pull ordering
const pulled = (await db.query(`select id, seq from items where user_id=$1 and seq > $2 order by seq limit 100`, [A, 3])).rows;
ok(pulled.map((x) => Number(x.seq)).join() === '4,5,6,7', 'pull after seq 3 returns 4..7 in order, including the tombstone');

// ---- query plans on a realistic volume ----------------------------------------------------
console.log('seeding 100,000 items ...');
await db.exec(`
  insert into users (id, email) select gen_random_uuid(), 'u' || g || '@example.com' from generate_series(1, 50) g;
  insert into user_sync (user_id) select id from users on conflict do nothing;
  insert into items (user_id, collection, id, seq, client_updated_at, device_id, meta, data, size_bytes)
  select u.id, (array['documents','designs','settings','recents'])[1 + (g % 4)]::collection_kind, 'i' || g, g,
         1700000000000 + g, 'seed', jsonb_build_object('kind', 'bill', 'date', to_char(date '2026-01-01' + (g % 300), 'YYYY-MM-DD')), '{"x":1}', 200
  from (select id from users where email like 'u%@example.com') u, generate_series(1, 2000) g;
  analyze items;
`);
const uid = (await db.query(`select id from users where email = 'u7@example.com'`)).rows[0].id;
const plan = async (q, params) => (await db.query('explain ' + q, params)).rows.map((x) => x['QUERY PLAN']).join('\n');

const pullPlan = await plan(`select * from items where user_id=$1 and seq > $2 order by seq limit 100`, [uid, 1500]);
ok(/items_pull_idx/.test(pullPlan) && !/Sort/.test(pullPlan), 'pull uses items_pull_idx with no Sort');
const listPlan = await plan(`select id, rev from items where user_id=$1 and collection='designs' and not deleted order by client_updated_at desc limit 20`, [uid]);
ok(/items_list_idx/.test(listPlan) && !/Sort/.test(listPlan), 'collection list uses items_list_idx with no Sort');
const getPlan = await plan(`select * from items where user_id=$1 and collection='documents' and id='i8'`, [uid]);
ok(/items_pkey/.test(getPlan), 'single item lookup uses the primary key');
const billPlan = await plan(`select id from items where user_id=$1 and collection='documents' and meta->>'kind'='bill' and not deleted order by (meta->>'date') desc limit 20`, [uid]);
ok(/items_bill_date_idx/.test(billPlan), 'bills-by-date uses items_bill_date_idx');

console.log(failures === 0 ? '\nall schema checks passed' : `\n${failures} check(s) failed`);
await db.close();
process.exit(failures === 0 ? 0 : 1);
