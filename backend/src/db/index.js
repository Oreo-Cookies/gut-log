const Database = require('better-sqlite3')
const fs = require('fs')
const path = require('path')

const DB_PATH = path.join(__dirname, '../../data/gut-log.db')
const SCHEMA_PATH = path.join(__dirname, 'schema.sql')

// 确保 data 目录存在
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true })

const db = new Database(DB_PATH)
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

// 初始化时执行 schema
const schema = fs.readFileSync(SCHEMA_PATH, 'utf8')
db.exec(schema)

module.exports = db
