const router = require('express').Router()
const db = require('../db')

// GET /api/foods  — 食物列表（系统 + 用户自定义）
router.get('/', (req, res) => {
  const { user_id } = req.query
  const rows = db.prepare(`
    SELECT f.*, GROUP_CONCAT(t.name) AS tag_names
    FROM foods f
    LEFT JOIN food_tags ft ON ft.food_id = f.id
    LEFT JOIN tags t ON t.id = ft.tag_id
    WHERE f.is_system = 1 OR f.user_id = ?
    GROUP BY f.id
    ORDER BY f.is_system DESC, f.name ASC
  `).all(user_id)
  res.json(rows.map(r => ({ ...r, tags: r.tag_names ? r.tag_names.split(',') : [] })))
})

// POST /api/foods  — 用户自定义食物
router.post('/', (req, res) => {
  const { user_id, name } = req.body
  const result = db.prepare('INSERT INTO foods (name, is_system, user_id) VALUES (?, 0, ?)').run(name, user_id)
  res.json({ id: result.lastInsertRowid })
})

module.exports = router
