const router = require('express').Router()
const db = require('../db')

const DISCOMFORT = new Set(['微胀', '胀', '反酸', '烧心', '恶心', '胃痛', '消化慢', '腹泻', '胀气'])

// 从 note 文字中判断是否描述了不适（关键词匹配）
const DISCOMFORT_KEYWORDS = ['胀', '反酸', '烧心', '恶心', '不舒服', '难受', '疼', '痛', '酸', '腹泻', '拉肚', '消化慢', '消化不好', '撑']
function noteHasDiscomfort(note) {
  if (!note) return false
  return DISCOMFORT_KEYWORDS.some(kw => note.includes(kw))
}

// 综合判断是否不适：feeling 字段 OR note 关键词
function isDiscomfort(r) {
  return DISCOMFORT.has(r.feeling) || noteHasDiscomfort(r.note)
}

// GET /api/analysis?user_id=  — 核心分析接口
router.get('/', (req, res) => {
  const { user_id } = req.query

  const records = db.prepare(`
    SELECT * FROM meal_records
    WHERE user_id = ? AND meal_time >= datetime('now', '-7 days')
    ORDER BY meal_time DESC
  `).all(user_id)

  if (records.length < 3) {
    return res.json({ ready: false, message: '再记录几餐，分析就出来了 ~' })
  }

  // ── 标签风险统计 ──────────────────────────────────────────
  const tagCount = {}      // 标签出现次数
  const tagDiscomfort = {} // 标签对应不适次数

  records.forEach(r => {
    const foodIds = JSON.parse(r.food_ids)
    const hasDiscomfort = isDiscomfort(r)

    foodIds.forEach(fid => {
      const tags = db.prepare(`
        SELECT t.name FROM tags t
        JOIN food_tags ft ON ft.tag_id = t.id
        WHERE ft.food_id = ?
      `).all(fid)

      tags.forEach(({ name }) => {
        tagCount[name] = (tagCount[name] || 0) + 1
        if (hasDiscomfort) tagDiscomfort[name] = (tagDiscomfort[name] || 0) + 1
      })
    })
  })

  // ── 行为风险统计 ──────────────────────────────────────────
  const behaviorStats = {
    amount: { 多: { total: 0, discomfort: 0 } },
    eating_speed: { 快: { total: 0, discomfort: 0 } },
    dry_food: { 1: { total: 0, discomfort: 0 } },
  }

  records.forEach(r => {
    const d = isDiscomfort(r)
    if (r.amount === '多') { behaviorStats.amount['多'].total++; if (d) behaviorStats.amount['多'].discomfort++ }
    if (r.eating_speed === '快') { behaviorStats.eating_speed['快'].total++; if (d) behaviorStats.eating_speed['快'].discomfort++ }
    if (r.dry_food === 1) { behaviorStats.dry_food[1].total++; if (d) behaviorStats.dry_food[1].discomfort++ }
  })

  // ── 计算风险 ──────────────────────────────────────────────
  const riskFactors = Object.entries(tagCount)
    .filter(([, count]) => count >= 2)
    .map(([tag, count]) => {
      const discomfortCount = tagDiscomfort[tag] || 0
      return { tag, count, discomfortCount, rate: discomfortCount / count }
    })
    .filter(f => f.rate > 0)
    .sort((a, b) => b.rate - a.rate)

  const highRisk = riskFactors.filter(f => f.rate >= 0.6)
  const midRisk  = riskFactors.filter(f => f.rate >= 0.3 && f.rate < 0.6)

  // ── 安全食物 ──────────────────────────────────────────────
  const safeTags = Object.entries(tagCount)
    .filter(([tag, count]) => count >= 2 && (tagDiscomfort[tag] || 0) === 0)
    .map(([tag]) => tag)

  // ── 组合分析（简化版） ────────────────────────────────────
  const combos = []
  if (highRisk.length >= 2) {
    combos.push(`${highRisk[0].tag} + ${highRisk[1].tag} → 更容易不适`)
  }

  // ── 建议 ──────────────────────────────────────────────────
  const suggestions = []
  if (highRisk.some(f => f.tag === '干主食')) suggestions.push('优先选择米饭、粥等湿润主食')
  if (highRisk.some(f => f.tag === '易产气')) suggestions.push('减少西兰花、洋葱等易产气食物')
  if (behaviorStats.amount['多'].rate > 0.5) suggestions.push('控制每餐饮食量，避免吃撑')
  if (behaviorStats.eating_speed['快'].rate > 0.5) suggestions.push('放慢进食速度，细嚼慢咽')
  if (suggestions.length === 0) suggestions.push('继续保持目前的饮食节奏 ~')

  res.json({
    ready: true,
    total_records: records.length,
    safe_tags: safeTags,
    high_risk: highRisk,
    mid_risk: midRisk,
    combos,
    suggestions,
  })
})

module.exports = router
