const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');

async function setup() {
    const dbPath = path.resolve(__dirname, 'database.sqlite');
    const db = await open({
        filename: dbPath,
        driver: sqlite3.Database
    });

    await db.exec(`
        CREATE TABLE IF NOT EXISTS commands (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL,
            description TEXT NOT NULL,
            response TEXT NOT NULL,
            file_path TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS audit_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_name TEXT NOT NULL,
            action TEXT NOT NULL,
            target TEXT NOT NULL,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS settings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            key TEXT UNIQUE NOT NULL,
            value TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS giveaways (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            guild_id TEXT NOT NULL,
            channel_id TEXT NOT NULL,
            message_id TEXT NOT NULL,
            prize TEXT NOT NULL,
            winners_count INTEGER DEFAULT 1,
            end_time DATETIME NOT NULL,
            required_role TEXT,
            rigged_user_id TEXT,
            status TEXT DEFAULT 'active', -- 'active', 'ended'
            description TEXT,
            image_url TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS giveaway_entries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            giveaway_id INTEGER NOT NULL,
            user_id TEXT NOT NULL,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(giveaway_id, user_id),
            FOREIGN KEY(giveaway_id) REFERENCES giveaways(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS giveaway_blacklist (
            user_id TEXT PRIMARY KEY,
            reason TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    `);

    // Verify and add missing columns
    const tableInfo = await db.all("PRAGMA table_info(commands)");
    const existingColumns = tableInfo.map(c => c.name);

    const requiredColumns = [
        { name: 'usage_count', type: 'INTEGER DEFAULT 0' },
        { name: 'required_role', type: 'TEXT' },
        { name: 'embed_config', type: 'TEXT' },
        { name: 'is_menu', type: 'INTEGER DEFAULT 0' },
        { name: 'menu_data', type: 'TEXT' },
        { name: 'is_test_only', type: 'INTEGER DEFAULT 0' }
    ];

    for (const col of requiredColumns) {
        if (!existingColumns.includes(col.name)) {
            try {
                await db.exec(`ALTER TABLE commands ADD COLUMN ${col.name} ${col.type}`);
                console.log(`Added column ${col.name} to commands table`);
            } catch (err) {
                console.error(`Error adding column ${col.name}:`, err.message);
            }
        }
    }

    // Update giveaways table columns
    const giveawayTableInfo = await db.all("PRAGMA table_info(giveaways)");
    const existingGiveawayColumns = giveawayTableInfo.map(c => c.name);
    const giveawayColumns = [
        { name: 'description', type: 'TEXT' },
        { name: 'image_url', type: 'TEXT' }
    ];

    for (const col of giveawayColumns) {
        if (!existingGiveawayColumns.includes(col.name)) {
            try {
                await db.exec(`ALTER TABLE giveaways ADD COLUMN ${col.name} ${col.type}`);
                console.log(`Added column ${col.name} to giveaways table`);
            } catch (err) {
                console.error(`Error adding column ${col.name}:`, err.message);
            }
        }
    }

    console.log(`Database schema verified/updated at ${dbPath}`);
    return db;
}

module.exports = { setup };
