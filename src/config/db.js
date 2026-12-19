import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import initSqlJs from 'sql.js';
import { env } from './env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

let dbInstance = null;
let currentDbPath = null;
let inTransaction = false;

function persistToDisk() {
  if (!dbInstance || !currentDbPath || currentDbPath === ':memory:' || inTransaction) {
    return;
  }
  const dir = path.dirname(currentDbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const data = dbInstance.export();
  const buffer = Buffer.from(data);
  const tmpPath = `${currentDbPath}.tmp`;
  fs.writeFileSync(tmpPath, buffer);
  fs.renameSync(tmpPath, currentDbPath);
}

export async function initDatabase(customPath) {
  const targetPath = customPath ?? env.dbPath;
  const wasmDir = path.dirname(require.resolve('sql.js/dist/sql-wasm.wasm'));
  const SQL = await initSqlJs({
    locateFile: (file) => path.join(wasmDir, file),
  });

  let fileBuffer = null;
  if (targetPath !== ':memory:' && fs.existsSync(targetPath)) {
    fileBuffer = fs.readFileSync(targetPath);
  }

  if (dbInstance) {
    dbInstance.close();
  }

  dbInstance = fileBuffer ? new SQL.Database(fileBuffer) : new SQL.Database();
  currentDbPath = targetPath;

  dbInstance.run('PRAGMA foreign_keys = ON;');

  const schemaPath = path.resolve(__dirname, '../db/schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
  dbInstance.run(schemaSql);

  persistToDisk();
  return dbInstance;
}

export function getDb() {
  if (!dbInstance) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return dbInstance;
}

export function queryAll(sql, params = []) {
  const db = getDb();
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

export function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

export function execute(sql, params = []) {
  const db = getDb();
  db.run(sql, params);
  const changes = db.getRowsModified();
  const lastRow = queryOne('SELECT last_insert_rowid() AS id');
  persistToDisk();
  return {
    lastInsertRowid: lastRow ? Number(lastRow.id) : null,
    changes,
  };
}

export function withTransaction(fn) {
  const db = getDb();
  if (inTransaction) {
    return fn();
  }
  inTransaction = true;
  db.run('BEGIN TRANSACTION;');
  try {
    const result = fn();
    db.run('COMMIT;');
    inTransaction = false;
    persistToDisk();
    return result;
  } catch (err) {
    try {
      db.run('ROLLBACK;');
    } catch {
      // ignore rollback errors if transaction already closed
    }
    inTransaction = false;
    throw err;
  }
}

export function closeDatabase() {
  if (dbInstance) {
    persistToDisk();
    dbInstance.close();
    dbInstance = null;
    currentDbPath = null;
  }
}

export function getDatabaseInfo() {
  if (!dbInstance) {
    return { connected: false, path: null };
  }
  return {
    connected: true,
    engine: 'sqlite (sql.js)',
    mode: currentDbPath === ':memory:' ? 'memory' : 'file',
  };
}
