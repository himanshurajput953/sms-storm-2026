import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { env } from '../config/env.js';

let dbInstance = null;

/**
 * Initialize SQLite database (WAL mode + schema migrations).
 * Supports customPath (including ':memory:') for isolated test execution.
 */
export function initDatabase(customPath = env.dbPath) {
  if (customPath !== ':memory:') {
    fs.mkdirSync(path.dirname(customPath), { recursive: true });
  }

  const db = new DatabaseSync(customPath);
  db.exec('PRAGMA foreign_keys = ON;');
  if (customPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
    db.exec('PRAGMA synchronous = NORMAL;');
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'operator',
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL,
      last_login_at TEXT
    );

    CREATE TABLE IF NOT EXISTS simulation_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      actor_label TEXT NOT NULL DEFAULT 'Demo Operator',
      target_sink TEXT NOT NULL,
      sender_name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'custom',
      target_quantity INTEGER NOT NULL,
      generated_count INTEGER NOT NULL DEFAULT 0,
      speed_msg_per_sec INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'running',
      elapsed_ms INTEGER NOT NULL DEFAULT 0,
      randomize INTEGER NOT NULL DEFAULT 0,
      started_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      ended_at TEXT
    );

    CREATE TABLE IF NOT EXISTS simulated_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      sequence_no INTEGER NOT NULL,
      sender_name TEXT NOT NULL,
      target_sink TEXT NOT NULL,
      body TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'custom',
      delivery_status TEXT NOT NULL DEFAULT 'SIM_DELIVERED',
      sim_latency_ms INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      FOREIGN KEY (session_id) REFERENCES simulation_sessions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS templates (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      sender_name TEXT NOT NULL,
      content TEXT NOT NULL,
      is_default INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_type TEXT NOT NULL,
      severity TEXT NOT NULL DEFAULT 'info',
      actor TEXT NOT NULL,
      message TEXT NOT NULL,
      metadata_json TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_sim_messages_session ON simulated_messages(session_id, sequence_no);
    CREATE INDEX IF NOT EXISTS idx_sim_messages_created ON simulated_messages(created_at);
    CREATE INDEX IF NOT EXISTS idx_sim_sessions_started ON simulation_sessions(started_at);
    CREATE INDEX IF NOT EXISTS idx_activity_logs_created ON activity_logs(created_at);
  `);

  dbInstance = db;
  return db;
}

export function getDb() {
  if (!dbInstance) {
    return initDatabase();
  }
  return dbInstance;
}

/**
 * Helper to write an entry into the security & simulation activity audit log.
 */
export function recordActivity(db, { eventType, severity = 'info', actor = 'System', message, metadata = null }) {
  const stmt = db.prepare(`
    INSERT INTO activity_logs (event_type, severity, actor, message, metadata_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  stmt.run(
    eventType,
    severity,
    actor,
    message,
    metadata ? JSON.stringify(metadata) : null,
    new Date().toISOString()
  );
}

/**
 * Retrieve structured application settings from SQLite with safe defaults.
 */
export function getAppSettings(db) {
  const rows = db.prepare('SELECT key, value FROM app_settings').all();
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return {
    maxSpeedMsgPerSec: Number(map.maxSpeedMsgPerSec) || 500,
    maxBatchQuantity: Number(map.maxBatchQuantity) || 5000,
    rateLimitMaxRequests: Number(map.rateLimitMaxRequests) || env.simRateLimitMax,
    enablePublicSimulator: map.enablePublicSimulator !== 'false',
    strictDemoPrefixOnly: map.strictDemoPrefixOnly === 'true',
    demoWatermarkLabel: map.demoWatermarkLabel || 'DEMO MODE • LOCAL SANDBOX SIMULATION ONLY',
  };
}
