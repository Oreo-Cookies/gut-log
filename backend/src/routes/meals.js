const router = require('express').Router()
const db = require('../db')

// POST /api/meals  — 新增记录
router.post('/', (req, res) => {
  const { user_id, meal_time, meal_type, food_ids, amount, eating_speed, hunger_level, dry_food, feeling } = req.body
  const stmt = db.prepare(`
    INSERT INTO meal_records (user_id, meal_time, meal_type, food_ids, amount, eating_speed, hunger_level, dry_food, feeling)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  const result = stmt.run(user_id, meal_time, meal_type, JSON.stringify(food_ids), amount, eating_speed, hunger_level, dry_food ? 1 : 0, feeling)
  res.json({ id: result.lastInsertRowid })
})

// GET /api/meals?user_id=&date=YYYY-MM-DD  — 按日期查询
router.get('/', (req, res) => {
  const { user_id, date } = req.query
  const rows = db.prepare(`
    SELECT * FROM meal_records
    WHERE user_id = ? AND date(meal_time) = ?
    ORDER BY meal_time ASC
  `).all(user_id, date)
  res.json(rows.map(r => ({ ...r, food_ids: JSON.parse(r.food_ids) })))
})

// GET /api/meals/recent?user_id=&limit=  — 最近 N 条
router.get('/recent', (req, res) => {
  const { user_id, limit = 30 } = req.query
  const rows = db.prepare(`
    SELECT * FROM meal_records
    WHERE user_id = ?
    ORDER BY meal_time DESC
    LIMIT ?
  `).all(user_id, Number(limit))
  res.json(rows.map(r => ({ ...r, food_ids: JSON.parse(r.food_ids) })))
})

// DELETE /api/meals/:id
router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM meal_records WHERE id = ?').run(req.params.id)
  res.json({ ok: true })
})

module.exports = router
