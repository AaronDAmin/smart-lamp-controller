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
