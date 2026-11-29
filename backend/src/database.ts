import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { randomBytes, createHash } from 'node:crypto';
import { Pool, types, type PoolClient } from 'pg';

export type Person = {
  id: string;
  name: string;
  email: string;
  role: string;
  public_name: number;
  base: number;
  bonus: number;
  credential: string;
  signature: string | null;
};
export type Registration = {
  event: string;
  person: string;
  status: string;
  weight: number;
  checked: number;
  source_time: number | null;
};

const defaultEvents = [
  {
    id: 'a',
    title: 'Solana Build Day',
    source: 'luma',
    date: '2026-12-05',
    city: 'Đà Nẵng',
    level: 'Intermediate',
    club: 'CLB A',
    topics: ['Solana', 'Builder'],
    description: 'Ngày xây dựng sản phẩm cùng cộng đồng Solana tại Đà Nẵng.',
  },
  {
    id: 'b',
    title: 'Solana Workshop',
    source: 'form',
    date: '2026-12-12',
    city: 'Đà Nẵng',
    level: 'Beginner',
    club: 'CLB B',
    topics: ['Solana', 'Workshop'],
    description: 'Workshop thực hành Solana cho người mới tại Đà Nẵng.',
  },
];
type CatalogRow = Omit<(typeof defaultEvents)[number], 'topics'> & { topics: string };

type Row = Record<string, unknown>;
type Result = { changes: number; rows: Row[] };
type Query = (sql: string, args?: SQLInputValue[], read?: boolean) => Promise<Result>;

export class Store {
  constructor(private readonly query: Query) {}
  async exec(sql: string) {
    await this.query(sql);
  }
  async run(sql: string, ...args: SQLInputValue[]) {
    return { changes: (await this.query(sql, args)).changes };
  }
  async one<T = Row>(sql: string, ...args: SQLInputValue[]) {
    return (await this.list<T>(sql, ...args))[0] as T | undefined;
  }
  async list<T = Row>(sql: string, ...args: SQLInputValue[]) {
    return (await this.query(sql, args, true)).rows as T[];
  }
  person(id: string) {
    return this.one<Person>('SELECT * FROM people WHERE id=?', id);
  }
  async events() {
    const rows = await this.list<CatalogRow>('SELECT * FROM events ORDER BY date,id');
    return rows.map((event) => ({ ...event, topics: JSON.parse(event.topics) as string[] }));
  }
  byEmail(email: string) {
    return this.one<Person>('SELECT * FROM people WHERE LOWER(email)=?', email.toLowerCase());
  }
  registration(event: string, id: string) {
    return this.one<Registration>('SELECT * FROM registrations WHERE event=? AND person=?', event, id);
  }
  async wallet(id: string) {
    return (await this.one<{ address: string }>('SELECT address FROM wallet_links WHERE person=?', id))?.address || null;
  }
  async newSession(id: string) {
    const token = randomBytes(32).toString('hex');
    const now = Date.now();
    await this.run('DELETE FROM sessions WHERE expires<=?', now);
    await this.run('INSERT INTO sessions VALUES(?,?,?)', digest(token), id, now + 8 * 3600_000);
    return token;
  }
  async session(token: string) {
    if (!token) return;
    return this.one<Person>(
      'SELECT p.* FROM people p JOIN sessions s ON s.person=p.id WHERE s.token=? AND s.expires>?',
      digest(token),
      Date.now(),
    );
  }
  async revoke(token: string) {
    if (token) await this.run('DELETE FROM sessions WHERE token=?', digest(token));
  }
}

const schema = `
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, source TEXT NOT NULL CHECK(source IN ('form','luma')),
  date TEXT NOT NULL, city TEXT NOT NULL, level TEXT NOT NULL, club TEXT NOT NULL,
  topics TEXT NOT NULL CHECK(json_valid(topics) AND json_type(topics)='array'), description TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS people (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL COLLATE NOCASE,
  role TEXT NOT NULL DEFAULT 'member', public_name INTEGER NOT NULL DEFAULT 0,
  base INTEGER NOT NULL DEFAULT 10, bonus INTEGER NOT NULL DEFAULT 0 CHECK(bonus BETWEEN 0 AND 9),
  credential TEXT NOT NULL DEFAULT 'none', signature TEXT UNIQUE
);
CREATE TABLE IF NOT EXISTS registrations (
  event TEXT NOT NULL, person TEXT NOT NULL REFERENCES people(id), status TEXT NOT NULL,
  weight INTEGER NOT NULL, checked INTEGER NOT NULL DEFAULT 0, source_time INTEGER,
  PRIMARY KEY(event,person)
);
CREATE TABLE IF NOT EXISTS simulated_registration_proofs (
  event TEXT NOT NULL, person TEXT NOT NULL, address TEXT NOT NULL, signature TEXT NOT NULL,
  PRIMARY KEY(event,person),
  FOREIGN KEY(event,person) REFERENCES registrations(event,person) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS attendance (
  event TEXT NOT NULL, person TEXT NOT NULL REFERENCES people(id), PRIMARY KEY(event,person)
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY, person TEXT NOT NULL REFERENCES people(id), expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS account_passwords (
  person TEXT PRIMARY KEY REFERENCES people(id), salt BLOB NOT NULL, hash BLOB NOT NULL
);
CREATE TABLE IF NOT EXISTS imports (
  event TEXT NOT NULL, digest TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY(event,digest)
);
CREATE TABLE IF NOT EXISTS wallet_links (
  person TEXT PRIMARY KEY REFERENCES people(id), address TEXT UNIQUE NOT NULL, verified_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS reviews (
  person TEXT PRIMARY KEY REFERENCES people(id), reviewer TEXT NOT NULL REFERENCES people(id),
  reason TEXT NOT NULL, reviewed_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS wallet_challenges (
  session TEXT PRIMARY KEY REFERENCES sessions(token) ON DELETE CASCADE, address TEXT NOT NULL,
  message TEXT NOT NULL, expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS search_quota (
  day TEXT NOT NULL, subject TEXT NOT NULL, uses INTEGER NOT NULL, PRIMARY KEY(day,subject)
);
`;
const personas = [
  ['member', 'Linh', 'member', 1],
  ['friend', 'Minh', 'member', 1],
  ['builder', 'An', 'member', 1],
  ['host', 'Host CLB A', 'host', 0],
  ['admin', 'Admin GatherSignal', 'admin', 0],
] as const;
const postgresSchema = schema
  .replace("json_valid(topics) AND json_type(topics)='array'", "jsonb_typeof(topics::jsonb)='array'")
  .replace(' COLLATE NOCASE', '')
  .replaceAll(' BLOB', ' BYTEA')
  .replace(/(expires|source_time|verified_at) INTEGER/g, '$1 BIGINT')
  + 'CREATE UNIQUE INDEX IF NOT EXISTS people_email_ci ON people (LOWER(email));';

function postgresQuery(client: Pool | PoolClient): Query {
  return async (sql, args) => {
    if (!args) {
      await client.query(sql);
      return { changes: 0, rows: [] };
    }
    let index = 0;
    const result = await client.query(sql.replace(/\?/g, () => '$' + ++index), args);
    return { changes: result.rowCount ?? 0, rows: result.rows };
  };
}

function sqliteQuery(db: DatabaseSync): Query {
  return async (sql, args, read) => {
    if (!args) {
      db.exec(sql);
      return { changes: 0, rows: [] };
    }
    const statement = db.prepare(sql);
    if (read) return { changes: 0, rows: statement.all(...args) };
    return { changes: Number(statement.run(...args).changes), rows: [] };
  };
}

export class Repository extends Store {
  readonly db?: DatabaseSync;
  readonly ready: Promise<void>;
  private readonly pool?: Pool;
  private readonly queryDatabase: Query;
  private queue = Promise.resolve();

  constructor(path?: string) {
    super(async (...args) => {
      await this.ready;
      return this.pool
        ? this.queryDatabase(...args)
        : this.withSqliteLock(() => this.queryDatabase(...args));
    });
    const env = process.env;
    const usePostgres = path === undefined && (env.GS_DATABASE === 'postgres' || Boolean(env.DATABASE_URL));
    if (usePostgres) {
      let connection;
      if (env.DATABASE_URL) {
        connection = { connectionString: env.DATABASE_URL };
      } else {
        const port = Number(env.DB_PUBLIC_PORT);
        if (!env.DB_PUBLIC_HOST || !env.POSTGRES_USER || !env.POSTGRES_PASSWORD || !env.POSTGRES_DB
          || !Number.isInteger(port) || port < 1 || port > 65535)
          throw Error('Incomplete GatherSignal PostgreSQL configuration');
        connection = {
          host: env.DB_PUBLIC_HOST, port, user: env.POSTGRES_USER,
          password: env.POSTGRES_PASSWORD, database: env.POSTGRES_DB,
        };
      }
      this.pool = new Pool({
        ...connection,
        options: '-c search_path=gathersignal,pg_catalog',
        max: 4,
        connectionTimeoutMillis: 5000,
        types: {
          getTypeParser: (oid, format) => oid === 20 && format !== 'binary'
            ? Number : types.getTypeParser(oid, format),
        },
      });
      this.pool.on('error', () => console.error('GatherSignal PostgreSQL idle connection failed'));
      this.queryDatabase = postgresQuery(this.pool);
    } else {
      path ??= env.GS_DB_PATH || 'data/gathersignal.sqlite';
      if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
      this.db = new DatabaseSync(path);
      this.db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;');
      this.queryDatabase = sqliteQuery(this.db);
    }
    this.ready = this.initialize();
  }
  private async initialize() {
    await this.withTransaction(async (tx) => {
      if (this.pool) await tx.exec('CREATE SCHEMA IF NOT EXISTS gathersignal');
      await tx.exec(this.pool ? postgresSchema : schema);
      for (const event of defaultEvents) {
        await tx.run(
          `INSERT INTO events(id,title,source,date,city,level,club,topics,description)
           VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING`,
          event.id, event.title, event.source, event.date, event.city, event.level, event.club,
          JSON.stringify(event.topics), event.description,
        );
      }
      for (const [id, name, role, visible] of personas) {
        const email = (process.env['GS_' + id.toUpperCase() + '_EMAIL'] || id + '@example.test')
          .trim()
          .toLowerCase();
        if (!validEmail(email)) throw Error('Invalid persona email configuration');
        const conflict = this.pool ? 'DO NOTHING' : 'DO UPDATE SET email=excluded.email';
        await tx.run(
          `INSERT INTO people(id,name,email,role,public_name) VALUES(?,?,?,?,?)
           ON CONFLICT(id) ${conflict}`,
          id, name, email, role, visible,
        );
      }
    }, 'write');
  }
  private async withSqliteLock<T>(fn: () => Promise<T>) {
    const previous = this.queue;
    let release!: () => void;
    this.queue = new Promise<void>((resolve) => { release = resolve; });
    await previous;
    try {
      return await fn();
    } finally {
      release();
    }
  }
  private async withTransaction<T>(fn: (tx: Store) => Promise<T>, mode: 'write' | 'read' | 'preview') {
    const execute = async (tx: Store) => {
      await tx.exec(mode === 'read'
        ? (this.pool ? 'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY' : 'BEGIN')
        : (this.pool ? 'BEGIN' : 'BEGIN IMMEDIATE'));
      try {
        // Match SQLite's one-writer semantics across instances for demo mutations.
        if (this.pool && mode !== 'read') await tx.exec('SELECT pg_advisory_xact_lock(74006, 1)');
        const result = await fn(tx);
        await tx.exec(mode === 'preview' ? 'ROLLBACK' : 'COMMIT');
        return result;
      } catch (error) {
        await tx.exec('ROLLBACK');
        throw error;
      }
    };
    if (!this.pool) return this.withSqliteLock(() => execute(new Store(this.queryDatabase)));
    const client = await this.pool.connect();
    try {
      return await execute(new Store(postgresQuery(client)));
    } finally {
      client.release();
    }
  }
  async transaction<T>(fn: (tx: Store) => Promise<T>, mode: 'write' | 'read' | 'preview' = 'write') {
    await this.ready;
    return this.withTransaction(fn, mode);
  }
  async takeSearchQuota(person: string) {
    const day = new Date().toISOString().slice(0, 10);
    return this.transaction(async (tx) => {
      const usage = await tx.list<{ subject: string; uses: number }>(
        'SELECT subject,uses FROM search_quota WHERE day=? AND subject IN (?,?)', day, person, '*',
      );
      if (usage.some((entry) => entry.uses >= (entry.subject === '*' ? 200 : 10))) return false;
      await tx.run('DELETE FROM search_quota WHERE day<?', day);
      await tx.run(
        `INSERT INTO search_quota(day,subject,uses) VALUES(?,?,1),(?,?,1)
         ON CONFLICT(day,subject) DO UPDATE SET uses=search_quota.uses+1`,
        day, person, day, '*',
      );
      return true;
    });
  }
  async close() {
    try {
      await this.ready;
    } finally {
      if (this.pool) await this.pool.end();
      else this.db?.close();
    }
  }
}
export function digest(text: string) {
  return createHash('sha256').update(text).digest('hex');
}
export function validEmail(email: string) {
  return email.length <= 254 && /^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(email);
}
