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

// ── 字段迁移：为旧数据库补充新列（幂等）─────────────────────────
const existingCols = db.pragma('table_info(meal_records)').map(c => c.name)
if (!existingCols.includes('note')) {
  db.exec("ALTER TABLE meal_records ADD COLUMN note TEXT")
}
if (!existingCols.includes('image_url')) {
  db.exec("ALTER TABLE meal_records ADD COLUMN image_url TEXT")
}

module.exports = db
