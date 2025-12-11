import mysql from 'mysql2/promise'

let pool: mysql.Pool | null = null

export function getPool() {
  if (pool) return pool
  const databaseUrl = process.env.DATABASE_URL
  if (!databaseUrl) return null as any
  pool = mysql.createPool(databaseUrl)
  return pool
}

export async function ensureSchema() {
  const p = getPool()
  if (!p) return

  // Create users table if not exists with indexes for fast lookups
  await p.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255),
      email VARCHAR(255) NOT NULL,
      password VARCHAR(255) NOT NULL,
      role VARCHAR(50) DEFAULT 'farmer',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_users_email (email),
      KEY idx_users_role (role),
      KEY idx_users_role_email (role, email)
    ) ENGINE=InnoDB;
  `)

  // Create devices table - indexed for fast geo and owner lookups
  await p.execute(`
    CREATE TABLE IF NOT EXISTS devices (
      id VARCHAR(64) PRIMARY KEY,
      name VARCHAR(255),
      label VARCHAR(255),
      owner_email VARCHAR(255),
      latitude DOUBLE NOT NULL,
      longitude DOUBLE NOT NULL,
      location VARCHAR(255),
      status VARCHAR(32),
      battery VARCHAR(32),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      KEY idx_devices_owner (owner_email),
      KEY idx_devices_geo (latitude, longitude),
      KEY idx_devices_status (status)
    ) ENGINE=InnoDB;
  `)

  // Create device_readings table - high-cardinality, optimize with composite indexes
  await p.execute(`
    CREATE TABLE IF NOT EXISTS device_readings (
      id BIGINT AUTO_INCREMENT PRIMARY KEY,
      device_id VARCHAR(64) NOT NULL,
      ts TIMESTAMP NOT NULL,
      temperature FLOAT,
      soil_moisture FLOAT,
      humidity FLOAT,
      raw JSON,
      INDEX idx_readings_device_ts (device_id, ts),
      INDEX idx_readings_ts (ts),
      CONSTRAINT fk_readings_device FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE CASCADE
    ) ENGINE=InnoDB;
  `)

  // Create alerts table
  await p.execute(`
    CREATE TABLE IF NOT EXISTS alerts (
      id BIGINT AUTO_INCREMENT PRIMARY KEY,
      device_id VARCHAR(64),
      level VARCHAR(32) NOT NULL,
      message TEXT,
      acknowledged TINYINT(1) DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_alerts_device (device_id),
      INDEX idx_alerts_level (level),
      CONSTRAINT fk_alerts_device FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE SET NULL
    ) ENGINE=InnoDB;
  `)
}
