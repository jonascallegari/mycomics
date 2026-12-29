// db.js — topo do arquivo, temporário para debug
console.log('APP_DATA_DIR recebido:', process.env.APP_DATA_DIR);
console.log('__dirname:', __dirname);

const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path'); // Não esqueça de importar o path

// Se APP_DATA_DIR existir (produção), usa caminho absoluto fora do repositório.
// Se não existir (ambiente local), cai no comportamento antigo (pasta do próprio projeto).
const dbFile = process.env.APP_DATA_DIR
    ? path.join(process.env.APP_DATA_DIR, 'database', 'icdb.db')
    : path.join(__dirname, process.env.DB_FILE || 'icdb.db');

async function initDB() {
    const db = await open({
        filename: dbFile,
        driver: sqlite3.Database
    });

    await db.exec(`
        CREATE TABLE IF NOT EXISTS comics (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT,
            publisher TEXT,
            year INTEGER,
            genre TEXT
        );

        CREATE TABLE IF NOT EXISTS characters (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            alias TEXT,
            publisher TEXT,
            first_appearance TEXT
        );

        CREATE TABLE IF NOT EXISTS creators (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            role TEXT,
            nationality TEXT,
            birth_year INTEGER
        );

        CREATE TABLE IF NOT EXISTS comic_characters (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            comic_id INTEGER,
            character_id INTEGER
        );

        CREATE TABLE IF NOT EXISTS comic_creators (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            comic_id INTEGER,
            creator_id INTEGER,
            role TEXT
        );

        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE,
            email TEXT UNIQUE,
            password TEXT
        );

        CREATE TABLE IF NOT EXISTS user_collections (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            comic_id INTEGER,
            status TEXT,
            rating INTEGER
        );

        CREATE TABLE IF NOT EXISTS user_comics (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            comic_id INTEGER NOT NULL,
            status TEXT,
            rating INTEGER,
            notes TEXT,
            added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(user_id, comic_id),
            FOREIGN KEY(user_id) REFERENCES users(id),
            FOREIGN KEY(comic_id) REFERENCES comics(id)
        );
    `);

    const userColumns = await db.all(`PRAGMA table_info(users)`);
    const existingColumns = new Set(userColumns.map(column => column.name));
    const addColumn = async (name, definition) => {
        if (!existingColumns.has(name)) {
            await db.exec(`ALTER TABLE users ADD COLUMN ${name} ${definition}`);
            existingColumns.add(name);
        }
    };

    await addColumn('role', 'TEXT DEFAULT \'user\'');
    await addColumn('is_active', 'INTEGER DEFAULT 1');
    await addColumn('email_verified', 'INTEGER DEFAULT 1');
    await addColumn('avatar', 'TEXT');
    await addColumn('bio', 'TEXT');
    await addColumn('favorite_character_id', 'INTEGER');
    await addColumn('favorite_comic_id', 'INTEGER');
    await addColumn('created_at', 'DATETIME DEFAULT CURRENT_TIMESTAMP');
    await addColumn('updated_at', 'DATETIME DEFAULT CURRENT_TIMESTAMP');

    await db.exec(`
        UPDATE users
        SET role = 'user'
        WHERE role IS NULL OR role = '';

        UPDATE users
        SET is_active = 1
        WHERE is_active IS NULL;

        CREATE TABLE IF NOT EXISTS email_verifications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            token TEXT NOT NULL UNIQUE,
            expires_at DATETIME NOT NULL,
            used INTEGER DEFAULT 0,
            FOREIGN KEY(user_id) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS password_resets (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            token TEXT NOT NULL UNIQUE,
            expires_at DATETIME NOT NULL,
            used INTEGER DEFAULT 0,
            FOREIGN KEY(user_id) REFERENCES users(id)
        );

        CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
        CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
        CREATE INDEX IF NOT EXISTS idx_email_verifications_token ON email_verifications(token);
        CREATE INDEX IF NOT EXISTS idx_password_resets_token ON password_resets(token);
    `);

    return db;
}

module.exports = initDB();