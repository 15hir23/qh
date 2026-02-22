const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const { v4: uuidv4 } = require('uuid');

const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'qhop.db');

if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

const db = new Database(DB_PATH);

db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS guests (
        id TEXT PRIMARY KEY,
        room TEXT UNIQUE NOT NULL,
        first_name TEXT,
        last_name TEXT NOT NULL,
        email TEXT,
        phone TEXT,
        status TEXT DEFAULT 'checked_in',
        check_in TEXT,
        check_out TEXT
    );

    CREATE TABLE IF NOT EXISTS room_bindings (
        id TEXT PRIMARY KEY,
        device_id TEXT UNIQUE NOT NULL,
        room TEXT NOT NULL,
        guest_id TEXT,
        guest_name TEXT,
        guest_last_name TEXT,
        bound_at TEXT NOT NULL,
        last_seen TEXT NOT NULL,
        expires_at TEXT,
        active INTEGER DEFAULT 1,
        FOREIGN KEY (guest_id) REFERENCES guests(id)
    );

    CREATE TABLE IF NOT EXISTS device_locations (
        id TEXT PRIMARY KEY,
        device_id TEXT UNIQUE NOT NULL,
        location_id TEXT NOT NULL,
        location_label TEXT,
        scanned_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS locations (
        id TEXT PRIMARY KEY,
        label TEXT NOT NULL,
        description TEXT,
        type TEXT DEFAULT 'public',
        zone_id TEXT
    );

    CREATE TABLE IF NOT EXISTS room_qr_codes (
        id TEXT PRIMARY KEY,
        guest_name TEXT NOT NULL,
        room TEXT NOT NULL,
        email TEXT,
        token TEXT NOT NULL,
        url TEXT NOT NULL,
        created_at TEXT NOT NULL
    );
`);

function seedGuests() {
    const count = db.prepare('SELECT COUNT(*) AS count FROM guests').get().count;
    if (count > 0) return;

    const guests = [
        {
            id: 'G001',
            room: '512',
            first_name: 'Alexandra',
            last_name: 'Victoria',
            email: 'alex.victoria@email.com',
            phone: '+1234567890'
        },
        {
            id: 'G002',
            room: '305',
            first_name: 'John',
            last_name: 'Smith',
            email: 'john.smith@email.com',
            phone: '+1234567891'
        }
    ];

    const stmt = db.prepare(`
        INSERT INTO guests (id, room, first_name, last_name, email, phone)
        VALUES (@id, @room, @first_name, @last_name, @email, @phone)
    `);

    const insertMany = db.transaction((rows) => {
        for (const row of rows) {
            stmt.run(row);
        }
    });

    insertMany(guests);
}

function seedLocations() {
    const count = db.prepare('SELECT COUNT(*) AS count FROM locations').get().count;
    if (count > 0) return;

    const locations = [
        { id: 'POOL_CABANA_5', label: 'Pool Cabana 5', description: 'Poolside cabana near the main bar', type: 'public', zone_id: 'pool' },
        { id: 'BEACH_A12', label: 'Beach Chair A12', description: 'Row A, chair 12 on the private beach', type: 'public', zone_id: 'beach' },
        { id: 'LOBBY_BAR_3', label: 'Lobby Bar Table 3', description: 'High-top table 3 in the lobby bar', type: 'public', zone_id: 'lobby' },
        { id: 'ROOM_512', label: 'Room 512', description: 'In-room QR code for suite 512', type: 'room', zone_id: 'room' }
    ];

    const stmt = db.prepare(`
        INSERT INTO locations (id, label, description, type, zone_id)
        VALUES (@id, @label, @description, @type, @zone_id)
    `);

    const insertMany = db.transaction((rows) => {
        for (const row of rows) {
            stmt.run(row);
        }
    });

    insertMany(locations);
}

seedGuests();
seedLocations();

function getGuestByRoom(room) {
    return db.prepare('SELECT * FROM guests WHERE room = ?').get(room);
}

function getGuestById(guestId) {
    return db.prepare('SELECT * FROM guests WHERE id = ?').get(guestId);
}

function createOrUpdateBinding({ deviceId, guest }) {
    const now = new Date().toISOString();
    const bindingId = uuidv4();

    const existing = db.prepare('SELECT * FROM room_bindings WHERE device_id = ?').get(deviceId);

    const guestRecord = guest?.id ? getGuestById(guest.id) : null;
    const guestId = guestRecord?.id || null;
    const derivedName = guestRecord
        ? [guestRecord.first_name, guestRecord.last_name].filter(Boolean).join(' ').trim()
        : null;
    const guestName = guest?.name || derivedName || null;
    const guestLastName = guest?.lastName || guestRecord?.last_name || null;
    const roomNumber = guest?.room || guestRecord?.room || null;

    if (existing) {
        db.prepare(`
            UPDATE room_bindings
            SET room = @room,
                guest_id = @guest_id,
                guest_name = @guest_name,
                guest_last_name = @guest_last_name,
                bound_at = @bound_at,
                last_seen = @last_seen,
                active = 1,
                expires_at = NULL
            WHERE device_id = @device_id
        `).run({
            room: roomNumber,
            guest_id: guestId,
            guest_name: guestName || guest?.name || null,
            guest_last_name: guestLastName,
            bound_at: existing.bound_at,
            last_seen: now,
            device_id: deviceId
        });

        return db.prepare('SELECT * FROM room_bindings WHERE device_id = ?').get(deviceId);
    }

    db.prepare(`
        INSERT INTO room_bindings (id, device_id, room, guest_id, guest_name, guest_last_name, bound_at, last_seen, active)
        VALUES (@id, @device_id, @room, @guest_id, @guest_name, @guest_last_name, @bound_at, @last_seen, 1)
    `).run({
        id: bindingId,
        device_id: deviceId,
        room: roomNumber,
        guest_id: guestId,
        guest_name: guestName || guest?.name || null,
        guest_last_name: guestLastName,
        bound_at: now,
        last_seen: now
    });

    return db.prepare('SELECT * FROM room_bindings WHERE id = ?').get(bindingId);
}

function getBindingByDevice(deviceId) {
    return db.prepare('SELECT * FROM room_bindings WHERE device_id = ? AND active = 1').get(deviceId);
}

function getActiveRoomBindings(limit = 100) {
    const safeLimit = Number.isFinite(Number(limit)) ? Number(limit) : 100;
    return db.prepare(`
        SELECT id, device_id, room, guest_id, guest_name, guest_last_name, bound_at, last_seen, expires_at, active
        FROM room_bindings
        WHERE active = 1
        ORDER BY datetime(last_seen) DESC
        LIMIT ?
    `).all(Math.max(1, Math.min(safeLimit, 500)));
}

function touchBinding(deviceId) {
    const now = new Date().toISOString();
    db.prepare(`
        UPDATE room_bindings
        SET last_seen = @now
        WHERE device_id = @device_id
          AND active = 1
    `).run({ now, device_id: deviceId });
}

function unbindDevice(deviceId) {
    db.prepare(`
        UPDATE room_bindings
        SET active = 0,
            expires_at = @expires_at
        WHERE device_id = @device_id
    `).run({
        device_id: deviceId,
        expires_at: new Date().toISOString()
    });
}

function upsertDeviceLocation({ deviceId, locationId, locationLabel }) {
    const now = new Date().toISOString();
    const existing = db.prepare('SELECT * FROM device_locations WHERE device_id = ?').get(deviceId);

    if (existing) {
        db.prepare(`
            UPDATE device_locations
            SET location_id = @location_id,
                location_label = @location_label,
                scanned_at = @scanned_at
            WHERE device_id = @device_id
        `).run({
            location_id: locationId,
            location_label: locationLabel,
            scanned_at: now,
            device_id: deviceId
        });
    } else {
        db.prepare(`
            INSERT INTO device_locations (id, device_id, location_id, location_label, scanned_at)
            VALUES (@id, @device_id, @location_id, @location_label, @scanned_at)
        `).run({
            id: uuidv4(),
            device_id: deviceId,
            location_id: locationId,
            location_label: locationLabel,
            scanned_at: now
        });
    }

    return db.prepare('SELECT * FROM device_locations WHERE device_id = ?').get(deviceId);
}

function getDeviceLocation(deviceId) {
    return db.prepare('SELECT * FROM device_locations WHERE device_id = ?').get(deviceId);
}

function getLocationByToken(token) {
    if (!token) return null;
    try {
        const decoded = JSON.parse(Buffer.from(token, 'base64').toString('utf8'));
        if (!decoded.locationId) return null;

        const location = db.prepare('SELECT * FROM locations WHERE id = ?').get(decoded.locationId);
        if (!location) return null;

        return {
            ...location,
            original: decoded
        };
    } catch (error) {
        console.error('Failed to decode location token', error);
        return null;
    }
}

function getGuestFromToken(token) {
    if (!token) return null;

    try {
        const decoded = JSON.parse(Buffer.from(token, 'base64').toString('utf8'));
        if (!decoded.room) return null;

        const guest = getGuestByRoom(decoded.room);
        if (guest) {
            const fullName = `${guest.first_name ? `${guest.first_name} ` : ''}${guest.last_name}`.trim();

            return {
                id: guest.id,
                name: fullName,
                lastName: guest.last_name,
                room: guest.room,
                email: guest.email,
                phone: guest.phone,
                tokenPayload: decoded
            };
        }

        const tokenName = decoded.name || decoded.guestName || '';
        const tokenLastName =
            decoded.lastName ||
            (tokenName ? tokenName.split(' ').slice(-1)[0] : '') ||
            '';

        return {
            id: decoded.id || `G-${decoded.room}`,
            name: tokenName || `Guest ${decoded.room}`,
            lastName: tokenLastName,
            room: decoded.room,
            email: decoded.email || null,
            phone: decoded.phone || null,
            tokenPayload: decoded,
            isTokenGuest: true
        };
    } catch (error) {
        console.error('Failed to decode guest token', error);
        return null;
    }
}

function saveQrCode({ guestName, room, email, token, url }) {
    const id = uuidv4();
    const createdAt = new Date().toISOString();

    console.log('[QR DB] saving qr code', { guestName, room, email, tokenPreview: token.slice(0, 12), url, createdAt });

    db.prepare(`
        INSERT INTO room_qr_codes (id, guest_name, room, email, token, url, created_at)
        VALUES (@id, @guest_name, @room, @email, @token, @url, @created_at)
    `).run({
        id,
        guest_name: guestName,
        room,
        email,
        token,
        url,
        created_at: createdAt
    });

    return db.prepare('SELECT * FROM room_qr_codes WHERE id = ?').get(id);
}

function getRecentQrCodes(limit = 50) {
    return db.prepare(`
        SELECT id, guest_name, room, email, url, token, created_at
        FROM room_qr_codes
        ORDER BY datetime(created_at) DESC
        LIMIT ?
    `).all(limit);
}

module.exports = {
    getGuestByRoom,
    getGuestById,
    getGuestFromToken,
    createOrUpdateBinding,
    getBindingByDevice,
    getActiveRoomBindings,
    touchBinding,
    unbindDevice,
    upsertDeviceLocation,
    getDeviceLocation,
    getLocationByToken,
    saveQrCode,
    getRecentQrCodes,
    db
};


