import * as SQLite from 'expo-sqlite';

const DB_NAME = 'smartlight_home.db';

const defaultLamps = [
  {id: 'lamp1', name: 'Lampe Salon 1', isOn: true, powerW: 12, dailyKwh: 0.4, x: 120, y: 140},
  {id: 'lamp2', name: 'Lampe Cuisine', isOn: false, powerW: 10, dailyKwh: 0.2, x: 360, y: 180},
  {id: 'lamp3', name: 'Lampe Chambre', isOn: true, powerW: 9, dailyKwh: 0.3, x: 150, y: 320},
];

const defaultRooms = [
  {id: 'room1', name: 'Salon', x: 30, y: 70, width: 260, height: 190},
  {id: 'room2', name: 'Cuisine', x: 320, y: 110, width: 260, height: 180},
  {id: 'room3', name: 'Chambre', x: 30, y: 300, width: 300, height: 220},
];

let dbPromise = null;

const getDb = async () => {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync(DB_NAME);
  }
  return dbPromise;
};

export const initDatabase = async () => {
  const db = await getDb();
  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS lamps (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      is_on INTEGER NOT NULL DEFAULT 0,
      power_w REAL NOT NULL DEFAULT 12,
      daily_kwh REAL NOT NULL DEFAULT 0,
      x REAL NOT NULL DEFAULT 100,
      y REAL NOT NULL DEFAULT 100,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS rooms (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      x REAL NOT NULL,
      y REAL NOT NULL,
      width REAL NOT NULL,
      height REAL NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS auth_session (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      user_email TEXT,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS pending_commands (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lamp_id TEXT NOT NULL,
      target_state INTEGER NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      retries INTEGER NOT NULL DEFAULT 0,
      last_error TEXT
    );

    CREATE TABLE IF NOT EXISTS analytics_events (
      id TEXT PRIMARY KEY NOT NULL,
      event_type TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      synced INTEGER NOT NULL DEFAULT 0,
      synced_at TEXT,
      retry_count INTEGER NOT NULL DEFAULT 0,
      last_error TEXT
    );

    CREATE TABLE IF NOT EXISTS analytics_sync_state (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      last_attempt_at TEXT,
      last_success_at TEXT,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_analytics_unsynced
      ON analytics_events (synced, created_at);
  `);

  const lampsCount = await db.getFirstAsync('SELECT COUNT(*) AS count FROM lamps');
  if (!lampsCount || lampsCount.count === 0) {
    for (const lamp of defaultLamps) {
      await upsertLamp(lamp);
    }
  }

  const roomsCount = await db.getFirstAsync('SELECT COUNT(*) AS count FROM rooms');
  if (!roomsCount || roomsCount.count === 0) {
    for (const room of defaultRooms) {
      await upsertRoom(room);
    }
  }

  const baseUrl = await getSetting('esp32_base_url');
  if (!baseUrl) {
    await setSetting('esp32_base_url', 'http://192.168.1.100');
  }
};

export const getLamps = async () => {
  const db = await getDb();
  const rows = await db.getAllAsync(
    'SELECT id, name, is_on, power_w, daily_kwh, x, y FROM lamps ORDER BY id ASC',
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    isOn: !!row.is_on,
    powerW: Number(row.power_w),
    dailyKwh: Number(row.daily_kwh),
    x: Number(row.x),
    y: Number(row.y),
  }));
};

export const getRooms = async () => {
  const db = await getDb();
  const rows = await db.getAllAsync(
    'SELECT id, name, x, y, width, height FROM rooms ORDER BY id ASC',
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    x: Number(row.x),
    y: Number(row.y),
    width: Number(row.width),
    height: Number(row.height),
  }));
};

export const upsertLamp = async (lamp) => {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO lamps (id, name, is_on, power_w, daily_kwh, x, y, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       is_on = excluded.is_on,
       power_w = excluded.power_w,
       daily_kwh = excluded.daily_kwh,
       x = excluded.x,
       y = excluded.y,
       updated_at = CURRENT_TIMESTAMP`,
    [
      lamp.id,
      lamp.name,
      lamp.isOn ? 1 : 0,
      lamp.powerW ?? 12,
      lamp.dailyKwh ?? 0,
      lamp.x,
      lamp.y,
    ],
  );
};

export const deleteLampById = async (lampId) => {
  const db = await getDb();
  await db.runAsync('DELETE FROM lamps WHERE id = ?', [lampId]);
  await db.runAsync('DELETE FROM pending_commands WHERE lamp_id = ?', [lampId]);
};

export const upsertRoom = async (room) => {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO rooms (id, name, x, y, width, height, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       x = excluded.x,
       y = excluded.y,
       width = excluded.width,
       height = excluded.height,
       updated_at = CURRENT_TIMESTAMP`,
    [room.id, room.name, room.x, room.y, room.width, room.height],
  );
};

export const deleteRoomById = async (roomId) => {
  const db = await getDb();
  await db.runAsync('DELETE FROM rooms WHERE id = ?', [roomId]);
};

export const getSetting = async (key) => {
  const db = await getDb();
  const row = await db.getFirstAsync('SELECT value FROM settings WHERE key = ?', [key]);
  return row?.value ?? null;
};

export const setSetting = async (key, value) => {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [key, value],
  );
};

export const enqueuePendingCommand = async (lampId, targetState, lastError = null) => {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO pending_commands (lamp_id, target_state, retries, last_error)
     VALUES (?, ?, 0, ?)`,
    [lampId, targetState ? 1 : 0, lastError],
  );
};

export const listPendingCommands = async () => {
  const db = await getDb();
  return db.getAllAsync(
    'SELECT id, lamp_id, target_state, retries FROM pending_commands ORDER BY id ASC',
  );
};

export const markCommandSuccess = async (commandId) => {
  const db = await getDb();
  await db.runAsync('DELETE FROM pending_commands WHERE id = ?', [commandId]);
};

export const markCommandFailure = async (commandId, errorMessage) => {
  const db = await getDb();
  await db.runAsync(
    `UPDATE pending_commands
     SET retries = retries + 1, last_error = ?
     WHERE id = ?`,
    [String(errorMessage || 'unknown_error'), commandId],
  );
};

export const createUser = async (email, password) => {
  const db = await getDb();
  await db.runAsync(
    'INSERT INTO users (email, password) VALUES (?, ?)',
    [email.trim().toLowerCase(), password],
  );
};

export const verifyUser = async (email, password) => {
  const db = await getDb();
  const user = await db.getFirstAsync(
    'SELECT id, email FROM users WHERE email = ? AND password = ?',
    [email.trim().toLowerCase(), password],
  );
  return user || null;
};

export const saveAuthSession = async (userEmail) => {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO auth_session (id, user_email, updated_at)
     VALUES (1, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(id) DO UPDATE SET
       user_email = excluded.user_email,
       updated_at = CURRENT_TIMESTAMP`,
    [userEmail],
  );
};

export const clearAuthSession = async () => {
  const db = await getDb();
  await db.runAsync('DELETE FROM auth_session WHERE id = 1');
};

export const getAuthSession = async () => {
  const db = await getDb();
  const row = await db.getFirstAsync(
    'SELECT user_email FROM auth_session WHERE id = 1',
  );
  return row?.user_email || null;
};

export const getOrCreateDeviceId = async () => {
  const existing = await getSetting('analytics_device_id');
  if (existing) {
    return existing;
  }
  const generated = `dev_${Date.now()}_${Math.floor(Math.random() * 1000000)}`;
  await setSetting('analytics_device_id', generated);
  return generated;
};

export const insertAnalyticsEvent = async (eventType, payload) => {
  const db = await getDb();
  const eventId = `evt_${Date.now()}_${Math.floor(Math.random() * 1000000)}`;
  await db.runAsync(
    `INSERT INTO analytics_events (id, event_type, payload_json, synced, retry_count)
     VALUES (?, ?, ?, 0, 0)`,
    [eventId, eventType, JSON.stringify(payload || {})],
  );
  return eventId;
};

export const countUnsyncedAnalyticsEvents = async () => {
  const db = await getDb();
  const row = await db.getFirstAsync(
    'SELECT COUNT(*) AS count FROM analytics_events WHERE synced = 0',
  );
  return Number(row?.count || 0);
};

export const getUnsyncedAnalyticsEvents = async (limit = 100) => {
  const db = await getDb();
  const rows = await db.getAllAsync(
    `SELECT id, event_type, payload_json, created_at, retry_count
     FROM analytics_events
     WHERE synced = 0
     ORDER BY created_at ASC
     LIMIT ?`,
    [limit],
  );
  return rows.map((row) => ({
    id: row.id,
    eventType: row.event_type,
    payload: JSON.parse(row.payload_json || '{}'),
    createdAt: row.created_at,
    retryCount: row.retry_count || 0,
  }));
};

export const markAnalyticsEventsSynced = async (eventIds) => {
  if (!eventIds || eventIds.length === 0) {
    return;
  }
  const db = await getDb();
  const placeholders = eventIds.map(() => '?').join(',');
  await db.runAsync(
    `UPDATE analytics_events
     SET synced = 1, synced_at = CURRENT_TIMESTAMP, last_error = NULL
     WHERE id IN (${placeholders})`,
    eventIds,
  );
};

export const markAnalyticsEventsFailed = async (eventIds, errorMessage) => {
  if (!eventIds || eventIds.length === 0) {
    return;
  }
  const db = await getDb();
  const placeholders = eventIds.map(() => '?').join(',');
  await db.runAsync(
    `UPDATE analytics_events
     SET retry_count = retry_count + 1, last_error = ?
     WHERE id IN (${placeholders})`,
    [String(errorMessage || 'unknown_error'), ...eventIds],
  );
};

export const getAnalyticsLastSuccessAt = async () => {
  const db = await getDb();
  const row = await db.getFirstAsync(
    'SELECT last_success_at FROM analytics_sync_state WHERE id = 1',
  );
  return row?.last_success_at || null;
};

export const setAnalyticsSyncAttempt = async () => {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO analytics_sync_state (id, last_attempt_at, updated_at)
     VALUES (1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
     ON CONFLICT(id) DO UPDATE SET
       last_attempt_at = CURRENT_TIMESTAMP,
       updated_at = CURRENT_TIMESTAMP`,
  );
};

export const setAnalyticsSyncSuccess = async () => {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO analytics_sync_state (id, last_attempt_at, last_success_at, updated_at)
     VALUES (1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
     ON CONFLICT(id) DO UPDATE SET
       last_attempt_at = CURRENT_TIMESTAMP,
       last_success_at = CURRENT_TIMESTAMP,
       updated_at = CURRENT_TIMESTAMP`,
  );
};

export const getAnalyticsDebugSnapshot = async () => {
  const db = await getDb();

  const unsynced = await db.getFirstAsync(
    'SELECT COUNT(*) AS count FROM analytics_events WHERE synced = 0',
  );
  const synced = await db.getFirstAsync(
    'SELECT COUNT(*) AS count FROM analytics_events WHERE synced = 1',
  );
  const failed = await db.getFirstAsync(
    'SELECT COUNT(*) AS count FROM analytics_events WHERE last_error IS NOT NULL',
  );
  const retries = await db.getFirstAsync(
    'SELECT COALESCE(SUM(retry_count), 0) AS total FROM analytics_events',
  );
  const syncState = await db.getFirstAsync(
    `SELECT last_attempt_at, last_success_at
     FROM analytics_sync_state
     WHERE id = 1`,
  );

  return {
    unsynced_count: Number(unsynced?.count || 0),
    synced_count: Number(synced?.count || 0),
    failed_count: Number(failed?.count || 0),
    retry_total: Number(retries?.total || 0),
    last_attempt_at: syncState?.last_attempt_at || null,
    last_success_at: syncState?.last_success_at || null,
  };
};
