import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { drinks as catalogue, flavour, type Drink, type Entry } from './drinks';
import type { Change, Data, Habits, Kind, Pull, User } from './records';

type Row = Change & { unsent?: boolean };
type Edit = { [K in Kind]: { kind: K; id: string; data: Data[K] | null } }[Kind];
interface Schema extends DBSchema {
  rows: { key: [string, string]; value: Row };
  meta: { key: string; value: User | number };
}
const key = (r: { kind: string; id: string }) => r.kind + ':' + r.id;
// Small enough for the server's size limit even when every change is a long one.
const BATCH = 100;
const usual: Habits = { halfLife: 5, bedtime: '01:00', limit: 400 };
// randomUUID only exists on https, and the app should also work on a plain local address.
export const newId = () =>
  crypto.randomUUID?.() ??
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');

/** The browser's own Google account chooser (FedCM). Fails where there isn't one. */
async function accountSheet(clientId: string) {
  if (!('IdentityCredential' in window)) return 'unavailable' as const;
  const nonce = crypto.randomUUID();
  const credential = (await navigator.credentials.get({
    mediation: 'required',
    identity: {
      mode: 'active',
      context: 'signin',
      providers: [
        {
          configURL: 'https://accounts.google.com/gsi/fedcm/config/active.json',
          clientId,
          nonce,
          fields: ['name', 'email', 'picture'],
          // What Google's own button sends. It refuses requests without these.
          params: {
            response_type: 'id_token',
            scope: 'email profile openid',
            ss_domain: location.origin,
            nonce,
          },
        },
      ],
    },
  } as CredentialRequestOptions)) as (Credential & { token: string }) | null;
  if (!credential?.token) throw new Error('No account chosen');
  // Google sends either the token itself or JSON around it.
  const { token } = credential;
  return { token: token.startsWith('{') ? (JSON.parse(token).id_token as string) : token, nonce };
}

/** Everything on this device. Changes are saved here first, then sent when there's a connection. */
class Store {
  mode = $state<'loading' | 'out' | 'in'>('loading');
  status = $state<'saved' | 'saving' | 'offline' | 'expired' | 'refused'>('saved');
  user = $state.raw<User>();
  private rows = $state.raw(new Map<string, Row>());
  private cursor = 0;
  /** Goes up when this device is cleared, so an answer still on its way is ignored. */
  private holder = 0;
  private db?: IDBPDatabase<Schema>;
  /** The app's other tabs. They start again when someone signs out. */
  private tabs?: BroadcastChannel;
  private running?: Promise<void>;
  private again = false;
  private timer?: ReturnType<typeof setTimeout>;
  private writes: Promise<unknown> = Promise.resolve();
  private missed = false;

  private all<K extends Kind>(kind: K) {
    const found: { id: string; data: Data[K] }[] = [];
    for (const r of this.rows.values())
      if (r.kind === kind && r.data !== null) found.push({ id: r.id, data: r.data as Data[K] });
    return found;
  }
  private one<K extends Kind>(kind: K, id: string) {
    return (this.rows.get(key({ kind, id }))?.data ?? undefined) as Data[K] | undefined;
  }
  private record = <K extends Kind>(kind: K): Record<string, Data[K]> =>
    Object.fromEntries(this.all(kind).map((r) => [r.id, r.data]));

  entries = $derived(
    this.all('entry')
      .map((r) => r.data)
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)),
  );
  own = $derived(this.all('drink').map((r) => r.data));
  drinks = $derived<Drink[]>([...catalogue, ...this.own]);
  prices = $derived(this.record('price'));
  ratings = $derived(this.record('rating'));
  barcodes = $derived(this.record('barcode'));
  habits = $derived(this.one('habits', 'mine') ?? usual);
  favourites = $derived.by(() => {
    const ids = this.one('favourites', 'mine') ?? catalogue.slice(0, 7).map((d) => d.id);
    return ids.flatMap((id) => this.drinks.find((d) => d.id === id) ?? []);
  });
  unsent = $derived([...this.rows.values()].filter((r) => r.unsent).length);

  /** Applies edits at once and returns a function that undoes them. */
  change(edits: Edit[]) {
    const before = edits.map((e) => ({ ...e, data: this.rows.get(key(e))?.data ?? null }) as Edit);
    const next = new Map(this.rows);
    const changed = edits.map((e): Row => {
      // Later than the version it replaces, even if this device's clock is behind.
      const updated = Math.max(Date.now(), (next.get(key(e))?.updated ?? 0) + 1);
      const row = { ...$state.snapshot(e), updated, unsent: true } as Row;
      next.set(key(e), row);
      return row;
    });
    this.rows = next;
    if (this.mode === 'in') {
      this.status = 'saving';
      this.write(changed);
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.sync(), 400);
    }
    return () => void this.change(before);
  }
  put<K extends Kind>(kind: K, id: string, data: Data[K] | null) {
    return this.change([{ kind, id, data } as Edit]);
  }

  favour(list: Drink[]) {
    return this.put(
      'favourites',
      'mine',
      list.map((d) => d.id),
    );
  }

  /** Every size of a flavour shares one rating. */
  rate(drink: Drink, stars: number | null) {
    const same = [drink, ...this.drinks].filter((d) => flavour(d) === flavour(drink));
    const ids = [...new Set(same.map((d) => d.id))];
    return this.change(ids.map((id) => ({ kind: 'rating', id, data: stars })));
  }

  // In order, so an older version can't land on top of a newer one.
  private write(rows: Row[], cursor?: number) {
    this.writes = this.writes.then(async () => {
      if (!this.db) return;
      // After a failed save, everything goes in again, or the cursor would skip what was missed.
      const all = this.missed ? [...this.rows.values()] : rows;
      this.missed = true;
      const tx = this.db.transaction(['rows', 'meta'], 'readwrite');
      for (const r of all) tx.objectStore('rows').put($state.snapshot(r) as Row);
      if (cursor !== undefined) tx.objectStore('meta').put(cursor, 'cursor');
      if (this.user) tx.objectStore('meta').put(this.user, 'user');
      await tx.done;
      this.missed = false;
    });
    // The server still gets the change if this device can't store it.
    this.writes = this.writes.catch((e) => console.warn('Could not save on this device', e));
    return this.writes;
  }

  async start() {
    // Back from another page: everything is already here.
    if (this.mode !== 'loading') return this.sync();
    this.tabs ??= new BroadcastChannel('pulltab');
    this.tabs.onmessage = () => location.reload();
    try {
      this.db = await openDB<Schema>('pulltab', 1, {
        upgrade(db) {
          db.createObjectStore('rows', { keyPath: ['kind', 'id'] });
          db.createObjectStore('meta');
        },
      });
      const tx = this.db.transaction(['rows', 'meta']);
      const [user, cursor, rows] = await Promise.all([
        tx.objectStore('meta').get('user'),
        tx.objectStore('meta').get('cursor'),
        tx.objectStore('rows').getAll(),
      ]);
      if (user) {
        this.rows = new Map(rows.map((r) => [key(r), r]));
        this.cursor = (cursor as number) ?? 0;
        this.user = user as User;
        this.mode = 'in';
      }
    } catch (e) {
      console.warn('No storage on this device', e);
    }
    const synced = this.sync();
    // Only someone new to this device has to wait for the server.
    if (this.mode === 'in') return;
    await synced;
    if (this.mode === 'loading') this.mode = 'out';
  }

  sync(): Promise<void> {
    if (this.mode === 'out') return Promise.resolve();
    if (this.running) {
      this.again = true;
      return this.running;
    }
    this.running = this.exchange()
      .catch(() => void (this.status = 'offline'))
      .finally(() => {
        this.running = undefined;
        if (!this.again) return;
        this.again = false;
        return this.sync();
      });
    return this.running;
  }
  private async exchange() {
    const { holder } = this;
    let refused = new Set<string>();
    for (let more = true; more;) {
      const sent = [...this.rows.values()].filter((r) => r.unsent).slice(0, BATCH);
      const response = await fetch('/api/sync', {
        method: 'POST',
        signal: AbortSignal.timeout(30_000),
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          user: this.user?.id,
          since: this.cursor,
          changes: sent.map(({ kind, id, data, updated }) => ({ kind, id, data, updated })),
        }),
      });
      if (holder !== this.holder) return;
      if (response.status === 401) {
        if (this.user) this.status = 'expired';
        return;
      }
      if (response.status === 409) {
        // Someone else signed in on this device, so what's here isn't theirs. It stays until its
        // owner is back if any of it is still waiting to be sent.
        const kept = (await this.db?.getAll('rows')) ?? [];
        if (this.unsent || kept.some((r) => r.unsent)) {
          this.status = 'expired';
          return;
        }
        await this.clear();
        location.reload();
        return;
      }
      if (!response.ok) throw new Error(`Sync failed: ${response.status}`);
      const pull: Pull = await response.json();
      if (holder !== this.holder) return;
      refused = new Set(pull.rejected);
      const next = new Map(this.rows);
      const changed = new Map<string, Row>();
      for (const s of sent) {
        const now = next.get(key(s))!;
        // It may have changed again while this was on its way.
        if (now.updated === s.updated && !refused.has(key(s)))
          changed.set(key(s), { ...now, unsent: undefined });
      }
      // The server went back to an older backup, so offer it everything this device has.
      if (pull.restored)
        for (const [k, r] of next) if (!changed.has(k)) changed.set(k, { ...r, unsent: true });
      for (const c of pull.changes) {
        const mine = changed.get(key(c)) ?? next.get(key(c));
        // On a tie the server's copy wins, so every device ends up with the same one.
        if (!mine || c.updated > mine.updated || (c.updated === mine.updated && !mine.unsent))
          changed.set(key(c), c);
      }
      for (const [k, r] of changed) next.set(k, r);
      if (changed.size) this.rows = next;
      this.user = pull.user;
      this.cursor = pull.cursor;
      this.mode = 'in';
      await this.write([...changed.values()], pull.cursor);
      more =
        pull.more || pull.restored || (sent.length === BATCH && refused.size < BATCH);
    }
    this.status = refused.size ? 'refused' : this.unsent ? 'saving' : 'saved';
  }

  private async clear() {
    this.holder++;
    clearTimeout(this.timer);
    this.rows = new Map();
    this.cursor = 0;
    this.user = undefined;
    await this.writes;
    if (!this.db) return;
    const tx = this.db.transaction(['rows', 'meta'], 'readwrite');
    tx.objectStore('rows').clear();
    tx.objectStore('meta').clear();
    await tx.done;
    this.tabs?.postMessage('cleared');
  }

  backup = () =>
    JSON.stringify(
      {
        app: 'PullTab',
        exported: new Date().toISOString(),
        records: [...this.rows.values()]
          .filter((r) => r.data !== null)
          .map(({ kind, id, data }) => ({ kind, id, data })),
      },
      null,
      2,
    );

  private sheetClosed = false;
  async signIn() {
    const response = await fetch('/api/auth/sign-in/social', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ provider: 'google', callbackURL: '/', errorCallbackURL: '/' }),
    });
    if (!response.ok) throw new Error(`Sign-in failed: ${response.status}`);
    const { url } = await response.json();
    const started = performance.now();
    const clientId = new URL(url).searchParams.get('client_id')!;
    const sheet = this.sheetClosed
      ? 'unavailable'
      : await accountSheet(clientId).catch((e) => {
          // An error from Google, or a quick failure, means the sheet can't be used. Otherwise they
          // probably closed it, so stay here, and use Google's page if they try again.
          if (e.name === 'IdentityCredentialError' || performance.now() - started < 1500)
            return 'unavailable' as const;
          this.sheetClosed = true;
          return 'closed' as const;
        });
    if (sheet === 'closed') return 'closed';
    if (sheet !== 'unavailable') {
      const signed = await fetch('/api/auth/sign-in/social', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ provider: 'google', idToken: sheet }),
      });
      if (signed.ok) {
        await this.exchange();
        return this.status === 'expired' ? 'someone_else' : undefined;
      }
      if ((await signed.text()).includes('not_invited')) return 'not_invited';
    }
    location.href = url;
  }
  async signOut() {
    const response = await fetch('/api/auth/sign-out', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{}',
    });
    if (!response.ok) throw new Error(`Sign-out failed: ${response.status}`);
    await this.clear();
    this.mode = 'out';
  }
  async deleteAccount() {
    const response = await fetch('/api/account', {
      method: 'DELETE',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ user: this.user?.id }),
    });
    // Someone else has signed in since, in another tab.
    if (response.status === 409) return this.sync();
    if (!response.ok) throw new Error(`Deleting failed: ${response.status}`);
    await this.clear();
    this.mode = 'out';
  }
}
export const store = new Store();
export type { Entry };
