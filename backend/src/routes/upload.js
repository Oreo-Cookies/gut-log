const router = require('express').Router()
const multer = require('multer')
const path = require('path')
const fs = require('fs')

// 上传目录
const UPLOAD_DIR = path.join(__dirname, '../../../data/uploads')
fs.mkdirSync(UPLOAD_DIR, { recursive: true })

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg'
    cb(null, `${Date.now()}_${Math.random().toString(36).slice(2)}${ext}`)
  },
})

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true)
    else cb(new Error('只允许上传图片'))
  },
})

// POST /api/upload  — 上传食物图片
router.post('/', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: '未接收到文件' })
  // 返回可访问的静态 URL
  const url = `/uploads/${req.file.filename}`
  res.json({ url })
})

module.exports = router
