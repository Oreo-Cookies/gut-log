-- ============================================================
-- 养胃日记 · 数据库 Schema (SQLite)
-- ============================================================

-- 用户表
CREATE TABLE IF NOT EXISTS users (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  openid     TEXT UNIQUE NOT NULL,        -- 微信 openid
  nickname   TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- 食物体系
-- ============================================================

-- 食物表（系统预置 + 用户自定义）
CREATE TABLE IF NOT EXISTS foods (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  name      TEXT NOT NULL,
  is_system INTEGER NOT NULL DEFAULT 1,   -- 1=系统, 0=用户自定义
  user_id   INTEGER,                      -- 自定义时归属的用户
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 标签表
-- category: '质地' | '产气' | '刺激性' | '蛋白质' | '烹饪方式' | '其他'
CREATE TABLE IF NOT EXISTS tags (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  name     TEXT NOT NULL,
  category TEXT NOT NULL
);

-- 食物-标签 多对多
CREATE TABLE IF NOT EXISTS food_tags (
  food_id INTEGER NOT NULL,
  tag_id  INTEGER NOT NULL,
  PRIMARY KEY (food_id, tag_id),
  FOREIGN KEY (food_id) REFERENCES foods(id),
  FOREIGN KEY (tag_id)  REFERENCES tags(id)
);

-- ============================================================
-- 饮食记录表（核心）
-- ============================================================
CREATE TABLE IF NOT EXISTS meal_records (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL,
  meal_time    DATETIME NOT NULL,             -- 就餐时间
  meal_type    TEXT NOT NULL,                 -- '早餐' | '午餐' | '晚餐'
  food_ids     TEXT NOT NULL,                 -- JSON: [1, 3, 7]
  amount       TEXT NOT NULL,                 -- '少' | '正常' | '多'
  eating_speed TEXT NOT NULL,                 -- '慢' | '正常' | '快'
  hunger_level TEXT NOT NULL,                 -- '不饿' | '一般' | '很饿'
  dry_food     INTEGER NOT NULL DEFAULT 0,    -- 0=否, 1=是
  feeling      TEXT NOT NULL,                 -- '正常' | '微胀' | '胀' | '反酸'
  note         TEXT,                          -- 吃后感受文字描述（可选）
  image_url    TEXT,                          -- 食物照片 URL（可选）
  created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- ============================================================
-- 预置数据：常见食物 & 标签
-- ============================================================

-- 开发用默认用户（id=1）
INSERT OR IGNORE INTO users (id, openid, nickname) VALUES (1, 'dev_user', '开发测试');

INSERT OR IGNORE INTO tags (id, name, category) VALUES
  (1,  '干主食',   '质地'),
  (2,  '湿主食',   '质地'),
  (3,  '易产气',   '产气'),
  (4,  '高脂肪',   '刺激性'),
  (5,  '辛辣',     '刺激性'),
  (6,  '高酸',     '刺激性'),
  (7,  '优质蛋白', '蛋白质'),
  (8,  '豆类',     '蛋白质'),
  (9,  '清淡烹饪', '烹饪方式'),
  (10, '油炸',     '烹饪方式');

INSERT OR IGNORE INTO foods (id, name, is_system) VALUES
  (1,  '米饭',   1),
  (2,  '粥',     1),
  (3,  '面条',   1),
  (4,  '馒头',   1),
  (5,  '馕',     1),
  (6,  '面包',   1),
  (7,  '鸡蛋',   1),
  (8,  '鸡肉',   1),
  (9,  '猪肉',   1),
  (10, '牛肉',   1),
  (11, '豆腐',   1),
  (12, '西兰花', 1),
  (13, '白菜',   1),
  (14, '番茄',   1),
  (15, '洋葱',   1);

-- 食物-标签关联
INSERT OR IGNORE INTO food_tags VALUES
  (1,  2),  -- 米饭 → 湿主食
  (2,  2),  -- 粥   → 湿主食
  (3,  2),  -- 面条 → 湿主食
  (4,  1),  -- 馒头 → 干主食
  (5,  1),  -- 馕   → 干主食
  (6,  1),  -- 面包 → 干主食
  (7,  7),  -- 鸡蛋 → 优质蛋白
  (8,  7),  -- 鸡肉 → 优质蛋白
  (9,  4),  -- 猪肉 → 高脂肪
  (10, 7),  -- 牛肉 → 优质蛋白
  (11, 8),  -- 豆腐 → 豆类
  (12, 3),  -- 西兰花 → 易产气
  (15, 3);  -- 洋葱   → 易产气
