#!/usr/bin/env node
const mysql = require('mysql2/promise')
const fs = require('fs')
const path = require('path')
const vm = require('vm')

async function main() {
  const url = process.env.DATABASE_URL || process.argv[2]
  if (!url) {
    console.error('Missing DATABASE_URL. Set env var or pass as first arg.')
    process.exitCode = 2
    return
  }

  let pool
  try {
    pool = await mysql.createPool(url)
  } catch (err) {
    console.error('Failed to connect to DB:', err && err.message ? err.message : err)
    process.exitCode = 3
    return
  }

  try {
    console.log('Creating schema (if not exists) ...')

    await pool.execute(`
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

    await pool.execute(`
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

    await pool.execute(`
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

    await pool.execute(`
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

    // import users.json
    const usersPath = path.join(process.cwd(), 'data', 'users.json')
    let users = []
    try {
      const raw = fs.readFileSync(usersPath, 'utf8')
      users = JSON.parse(raw || '[]')
    } catch (e) {
      console.warn('No data/users.json found or invalid JSON — skipping users import')
    }

    let usersInserted = 0
    for (const u of users) {
      try {
        // hashed passwords expected
        await pool.execute(
          `INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name), password = VALUES(password), role = VALUES(role)`,
          [u.name || null, u.email, u.password, u.role || 'farmer']
        )
        usersInserted++
      } catch (err) {
        console.warn('Failed to insert user', u.email, err && err.message)
      }
    }

    // import devices from lib/devices.ts
    const devicesFile = path.join(process.cwd(), 'lib', 'devices.ts')
    let devices = []
    try {
      const content = fs.readFileSync(devicesFile, 'utf8')
      const start = content.indexOf('export const devices')
      if (start !== -1) {
        const arrStart = content.indexOf('[', start)
        const arrEnd = content.indexOf('];', arrStart)
        if (arrStart !== -1 && arrEnd !== -1) {
          const arrayText = content.slice(arrStart, arrEnd + 1)
          // Wrap into a module export and evaluate in a sandbox to get the array
          const wrapped = 'module.exports = ' + arrayText
          const sandbox = { module: {} }
          vm.runInNewContext(wrapped, sandbox)
          devices = sandbox.module.exports || []
        }
      }
    } catch (e) {
      console.warn('Failed to read lib/devices.ts — skipping devices import', e && e.message)
    }

    let devicesInserted = 0
    for (const d of devices) {
      try {
        const owner = d.ownerEmail || d.owner_email || null
        await pool.execute(
          `INSERT INTO devices (id, name, label, owner_email, latitude, longitude, location, status, battery) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE name=VALUES(name), label=VALUES(label), owner_email=VALUES(owner_email), latitude=VALUES(latitude), longitude=VALUES(longitude), location=VALUES(location), status=VALUES(status), battery=VALUES(battery)`,
          [d.id, d.name || null, d.label || null, owner, Number(d.lat || d.latitude || 0), Number(d.lng || d.longitude || 0), d.location || null, d.status || null, d.battery || null]
        )
        devicesInserted++
      } catch (err) {
        console.warn('Failed to insert device', d && d.id, err && err.message)
      }
    }

    console.log(`Migration complete — users: ${usersInserted}, devices: ${devicesInserted}`)
  } catch (err) {
    console.error('Migration failed:', err && err.message ? err.message : err)
    process.exitCode = 4
  } finally {
    try { await pool.end() } catch (e) {}
  }
}

main()
