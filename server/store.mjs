import fs from 'node:fs';
import path from 'node:path';
import initSqlJs from 'sql.js';
import writeFileAtomic from 'write-file-atomic';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS content (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS admin (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  username TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  password_changed_at INTEGER NOT NULL,
  is_default INTEGER NOT NULL DEFAULT 1
);
`;

/**
 * 单文件 SQLite（sql.js 是 SQLite 的 WASM 版，免原生编译、本机与发布沙箱都能跑）。
 * 每次写入后整库导出并以原子替换落盘，库很小（几 KB），不需要额外的连接池或服务。
 */
export class Store {
  constructor(db, file) {
    this.db = db;
    this.file = file;
  }

  static async open(file) {
    const SQL = await initSqlJs();
    let db = null;
    if (file && fs.existsSync(file)) {
      try {
        db = new SQL.Database(fs.readFileSync(file));
      } catch (err) {
        console.error('[store] 现有数据库无法读取，将重建：' + err.message);
        db = null;
      }
    }
    if (!db) db = new SQL.Database();
    db.run(SCHEMA);
    return new Store(db, file);
  }

  persist() {
    if (!this.file) return;
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    writeFileAtomic.sync(this.file, Buffer.from(this.db.export()), { mode: 0o600 });
  }

  one(sql, params = []) {
    const stmt = this.db.prepare(sql);
    try {
      stmt.bind(params);
      return stmt.step() ? stmt.getAsObject() : null;
    } finally {
      stmt.free();
    }
  }

  getSetting(key) {
    const row = this.one('SELECT value FROM settings WHERE key = ?', [key]);
    return row ? String(row.value) : null;
  }

  setSetting(key, value) {
    this.db.run(
      'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      [key, String(value)]
    );
    this.persist();
  }

  getContent() {
    const row = this.one('SELECT json, updated_at FROM content WHERE id = 1');
    if (!row) return null;
    try {
      return { content: JSON.parse(String(row.json)), updatedAt: String(row.updated_at) };
    } catch (err) {
      console.error('[store] 已保存内容损坏，将回退到种子：' + err.message);
      return null;
    }
  }

  setContent(content, updatedAt) {
    this.db.run(
      'INSERT INTO content (id, json, updated_at) VALUES (1, ?, ?) ' +
        'ON CONFLICT(id) DO UPDATE SET json = excluded.json, updated_at = excluded.updated_at',
      [JSON.stringify(content), updatedAt]
    );
    this.persist();
  }

  getAdmin() {
    const row = this.one('SELECT id, username, password_hash, password_changed_at, is_default FROM admin WHERE id = 1');
    if (!row) return null;
    return {
      id: Number(row.id),
      username: String(row.username),
      password_hash: String(row.password_hash),
      password_changed_at: Number(row.password_changed_at),
      is_default: Number(row.is_default) === 1,
    };
  }

  createAdmin(username, passwordHash, nowMs) {
    this.db.run(
      'INSERT INTO admin (id, username, password_hash, password_changed_at, is_default) VALUES (1, ?, ?, ?, 1)',
      [username, passwordHash, nowMs]
    );
    this.persist();
  }

  setAdminPassword(passwordHash, changedAt) {
    this.db.run(
      'UPDATE admin SET password_hash = ?, password_changed_at = ?, is_default = 0 WHERE id = 1',
      [passwordHash, changedAt]
    );
    this.persist();
  }
}
