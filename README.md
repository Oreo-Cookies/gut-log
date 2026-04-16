# 养胃日记 (Gut Log)

面向胃部不适人群的个性化饮食-症状分析小程序。

## 产品定位

不做评分，做规律分析；不给绝对结论，给个体化概率提示。  
设计原则：像温和的观察者，不是严格的医生。

## 技术栈

- **前端**：Taro 4.2 + Vue 3 + NutUI（微信小程序）
- **后端**：Node.js + Express + SQLite (better-sqlite3)
- **存储**：SQLite 文件（MVP 阶段，无需独立数据库服务）

## 项目结构

```
gut-log/
├── frontend/          # Taro 小程序前端
│   ├── src/
│   │   ├── pages/    # 页面：home/record/analysis/history/profile
│   │   └── app.ts
│   └── package.json
│
└── backend/           # Node.js 后端
    ├── src/
    │   ├── app.js           # Express 入口
    │   ├── db/
    │   │   ├── schema.sql   # 建表 + 预置食物/标签数据
    │   │   └── init.js      # 数据库初始化脚本
    │   └── routes/
    │       ├── meals.js     # 饮食记录 CRUD
    │       ├── foods.js     # 食物列表
    │       └── analysis.js  # 核心分析算法
    └── package.json
```

## 快速开始

### 后端

```bash
cd backend
npm install
npm run db:init    # 初始化数据库
npm run dev        # 启动开发服务器（默认 3000 端口）
```

### 前端

```bash
cd frontend
npm install
npm run dev:weapp  # 微信小程序开发模式
```

用微信开发者工具打开 `frontend` 目录即可预览。

## 核心功能

### 数据模型

- `users` — 微信 openid
- `foods` — 系统预置 + 用户自定义食物
- `tags` — 食物标签（质地/产气/刺激性/蛋白质/烹饪方式）
- `food_tags` — 食物-标签多对多关系
- `meal_records` — 核心表（meal_type/food_ids JSON/amount/eating_speed/hunger_level/dry_food/feeling）

### 分析算法

标签化 → 统计频率 → 计算风险概率 → 输出安全食物/高风险因子/组合触发/建议

触发条件：≥ 3 条记录

## API 接口

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/meals` | GET | 获取饮食记录列表 |
| `/api/meals` | POST | 创建饮食记录 |
| `/api/meals/:id` | PUT | 更新饮食记录 |
| `/api/meals/:id` | DELETE | 删除饮食记录 |
| `/api/foods` | GET | 获取食物列表 |
| `/api/analysis` | GET | 获取个性化分析结果 |

## 开发计划

- [x] 后端骨架搭建
- [x] 数据库设计与初始化
- [x] 核心分析算法实现
- [ ] 前端页面开发（优先级：home > record > analysis > history > profile）
- [ ] 微信登录集成
- [ ] 数据可视化

## License

MIT
