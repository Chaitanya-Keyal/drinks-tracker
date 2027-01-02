import { Database } from 'bun:sqlite';
import { kinds, type Change, type Drink } from '../records';

export function openDatabase(path: string) {
  const db = new Database(path, { create: true, strict: true });
  db.run('PRAGMA journal_mode = WAL');
  db.run('PRAGMA foreign_keys = ON');
  db.run('PRAGMA busy_timeout = 5000');
  db.run(`CREATE TABLE IF NOT EXISTS records (
    user TEXT NOT NULL, kind TEXT NOT NULL, id TEXT NOT NULL,
    data TEXT, updated INTEGER NOT NULL, seq INTEGER NOT NULL,
    PRIMARY KEY (user, kind, id)
  ) WITHOUT ROWID`);
  db.run('CREATE UNIQUE INDEX IF NOT EXISTS records_seq ON records (user, seq)');
  db.run(`CREATE TABLE IF NOT EXISTS photos (
    user TEXT NOT NULL, day TEXT NOT NULL, count INTEGER NOT NULL, PRIMARY KEY (user, day)
  ) WITHOUT ROWID`);
  return db;
}

const PAGE = 1000;
const MOST = 100_000;
type Row = { kind: Change['kind']; id: string; data: string | null; updated: number; seq: number };

/** Saves a device's changes, then returns everything that is new to it. */
export function sync(db: Database, user: string, since: number, changes: Change[]) {
  return db.transaction(() => {
    const { last, total } = db
      .query<{ last: number; total: number }, [string]>(
        'SELECT coalesce(max(seq), 0) AS last, count(*) AS total FROM records WHERE user = ?',
      )
      .get(user)!;
    // A cursor from before a restored backup would hide everything saved since.
    const restored = since > last;
    if (restored) since = 0;
    let seq = last,
      room = MOST - total;
    const known = db.query<{ updated: number }, [string, string, string]>(
      'SELECT updated FROM records WHERE user = ? AND kind = ? AND id = ?',
    );
    const save = db.query(`INSERT INTO records (user, kind, id, data, updated, seq)
      VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (user, kind, id)
      DO UPDATE SET data = excluded.data, updated = excluded.updated, seq = excluded.seq`);
    const rejected: string[] = [];
    for (const { kind, id, data, updated } of changes) {
      const checked = data === null ? null : kinds[kind].safeParse(data);
      const old = known.get(user, kind, id);
      if ((checked && !checked.success) || (!old && --room < 0)) {
        rejected.push(kind + ':' + id);
        continue;
      }
      if (old && old.updated >= updated) continue;
      save.run(user, kind, id, checked && JSON.stringify(checked.data), updated, ++seq);
    }
    const rows = db
      .query<Row, [string, number, number]>(
        'SELECT kind, id, data, updated, seq FROM records WHERE user = ? AND seq > ? ORDER BY seq LIMIT ?',
      )
      .all(user, since, PAGE);
    return {
      rejected,
      restored,
      cursor: rows.at(-1)?.seq ?? since,
      more: rows.length === PAGE,
      changes: rows.map(({ kind, id, data, updated }) => ({
        kind,
        id,
        updated,
        data: data === null ? null : JSON.parse(data),
      })) as Change[],
    };
  })();
}

export const ownDrinks = (db: Database, user: string) =>
  db
    .query<{ data: string }, [string]>(
      "SELECT data FROM records WHERE user = ? AND kind = 'drink' AND data IS NOT NULL ORDER BY seq DESC LIMIT 300",
    )
    .all(user)
    .map((r) => JSON.parse(r.data) as Drink);

/** Counts a photo against today's limit. False when there are none left. */
export function usePhoto(db: Database, user: string, limit: number, day: string) {
  return db.transaction(() => {
    db.run('DELETE FROM photos WHERE day < ?', [day]);
    const used =
      db
        .query<{ count: number }, [string, string]>(
          'SELECT count FROM photos WHERE user = ? AND day = ?',
        )
        .get(user, day)?.count ?? 0;
    if (used >= limit) return false;
    db.run(
      'INSERT INTO photos VALUES (?, ?, 1) ON CONFLICT (user, day) DO UPDATE SET count = count + 1',
      [user, day],
    );
    return true;
  })();
}

export function forget(db: Database, user: string) {
  db.transaction(() => {
    db.run('DELETE FROM records WHERE user = ?', [user]);
    db.run('DELETE FROM photos WHERE user = ?', [user]);
    db.run('DELETE FROM session WHERE userId = ?', [user]);
    db.run('DELETE FROM account WHERE userId = ?', [user]);
    db.run('DELETE FROM user WHERE id = ?', [user]);
  })();
}
