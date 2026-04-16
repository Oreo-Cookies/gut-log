const express = require('express')
const cors = require('cors')
const path = require('path')
const app = express()

app.use(cors())
app.use(express.json())
// WeChat DevTools 内置代理不支持 keep-alive，强制关闭
app.use((_req, res, next) => { res.setHeader('Connection', 'close'); next() })

// 静态文件：上传的图片
app.use('/uploads', express.static(path.join(__dirname, '../../data/uploads')))

app.use('/api/meals', require('./routes/meals'))
app.use('/api/foods', require('./routes/foods'))
app.use('/api/analysis', require('./routes/analysis'))
app.use('/api/upload', require('./routes/upload'))

app.get('/health', (_req, res) => res.json({ ok: true }))

const PORT = process.env.PORT || 3000
app.listen(PORT, () => console.log(`gut-log backend running on :${PORT}`))
