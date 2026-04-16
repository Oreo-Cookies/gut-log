const router = require('express').Router()
const db = require('../db')

// POST /api/meals  — 新增记录
router.post('/', (req, res) => {
  const { user_id, meal_time, meal_type, food_ids, amount, eating_speed, hunger_level, dry_food, feeling, note, image_url } = req.body
  const stmt = db.prepare(`
    INSERT INTO meal_records (user_id, meal_time, meal_type, food_ids, amount, eating_speed, hunger_level, dry_food, feeling, note, image_url)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  const result = stmt.run(user_id, meal_time, meal_type, JSON.stringify(food_ids), amount, eating_speed, hunger_level, dry_food ? 1 : 0, feeling, note ?? null, image_url ?? null)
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

// PUT /api/meals/:id  — 更新记录
router.put('/:id', (req, res) => {
  const { meal_type, food_ids, amount, eating_speed, hunger_level, dry_food, feeling, note, image_url } = req.body
  const existing = db.prepare('SELECT * FROM meal_records WHERE id = ?').get(req.params.id)
  if (!existing) return res.status(404).json({ message: '记录不存在' })

  db.prepare(`
    UPDATE meal_records
    SET meal_type = ?, food_ids = ?, amount = ?, eating_speed = ?,
        hunger_level = ?, dry_food = ?, feeling = ?, note = ?, image_url = ?
    WHERE id = ?
  `).run(
    meal_type    ?? existing.meal_type,
    food_ids     ? JSON.stringify(food_ids) : existing.food_ids,
    amount       ?? existing.amount,
    eating_speed ?? existing.eating_speed,
    hunger_level ?? existing.hunger_level,
    dry_food !== undefined ? (dry_food ? 1 : 0) : existing.dry_food,
    feeling      ?? existing.feeling,
    note         !== undefined ? note : existing.note,
    image_url    !== undefined ? image_url : existing.image_url,
    req.params.id
  )

  const updated = db.prepare('SELECT * FROM meal_records WHERE id = ?').get(req.params.id)
  res.json({ ...updated, food_ids: JSON.parse(updated.food_ids) })
})

module.exports = router
