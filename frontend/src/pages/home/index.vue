<template>
  <view class="home-page">

    <!-- 顶部：日期 + 状态语 -->
    <view class="header">
      <text class="date">{{ dateStr }}</text>
      <text class="status-line">{{ statusLine }}</text>
    </view>

    <!-- 今日三餐卡片 -->
    <view class="meal-cards">
      <view
        v-for="meal in meals"
        :key="meal.type"
        class="meal-card"
        :class="{ recorded: meal.record }"
        @tap="onMealTap(meal)"
      >
        <view class="meal-left">
          <text class="meal-type">{{ meal.type }}</text>
          <text class="meal-foods" v-if="meal.record">{{ meal.foods }}</text>
          <text class="meal-empty" v-else>未记录</text>
        </view>
        <view class="meal-right">
          <text v-if="meal.record" class="feeling-badge" :class="feelingClass(meal.record.feeling)">
            {{ feelingEmoji(meal.record.feeling) }}
          </text>
          <text v-else class="add-icon">+</text>
        </view>
      </view>
    </view>

    <!-- 主按钮 -->
    <view class="fab" @tap="goRecord">
      <text class="fab-text">记录一餐</text>
    </view>

    <!-- 底部：轻量分析提示 -->
    <view v-if="hint" class="hint-bar" @tap="goAnalysis">
      <text class="hint-icon">💡</text>
      <text class="hint-text">{{ hint }}</text>
      <text class="hint-arrow">›</text>
    </view>

  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import Taro, { useDidShow } from '@tarojs/taro'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'

dayjs.locale('zh-cn')

const API_BASE = 'http://192.168.1.164:3000/api'
const USER_ID  = 1  // TODO: 替换为真实 user_id

// ── 日期 ─────────────────────────────────────────────────────
const today   = dayjs()
const dateStr = today.format('M月D日 dddd')

// ── 三餐状态 ─────────────────────────────────────────────────
interface MealRecord {
  id: number
  meal_type: string
  food_ids: number[]
  feeling: string
  _food_names?: string[]
}

interface MealSlot {
  type:   '早餐' | '午餐' | '晚餐'
  record: MealRecord | null
  foods:  string
}

const meals = ref<MealSlot[]>([
  { type: '早餐', record: null, foods: '' },
  { type: '午餐', record: null, foods: '' },
  { type: '晚餐', record: null, foods: '' },
])

// ── 分析提示语 ───────────────────────────────────────────────
const hint = ref('')

// ── 状态语（顶部轻提示） ─────────────────────────────────────
const recordedCount = computed(() => meals.value.filter(m => m.record).length)

const statusLine = computed(() => {
  if (recordedCount.value === 0) return '今天还没记录，点下方开始吧'
  if (recordedCount.value === 1) return '已记录 1 餐，继续加油'
  if (recordedCount.value === 2) return '已记录 2 餐，再记一餐就完整了'
  return '今日三餐都记录了 👍'
})

// ── 生命周期 ─────────────────────────────────────────────────
onMounted(() => loadData())
useDidShow(() => loadData())   // 从记录页返回后刷新

async function loadData() {
  await Promise.all([loadTodayMeals(), loadHint()])
}

async function loadTodayMeals() {
  try {
    const date = today.format('YYYY-MM-DD')
    const [mealsRes, foodsRes] = await Promise.all([
      Taro.request({ url: `${API_BASE}/meals?user_id=${USER_ID}&date=${date}` }),
      Taro.request({ url: `${API_BASE}/foods?user_id=${USER_ID}` }),
    ])

    const foodMap: Record<number, string> = {}
    for (const f of foodsRes.data) foodMap[f.id] = f.name

    const byType: Record<string, MealRecord> = {}
    for (const r of mealsRes.data) byType[r.meal_type] = r

    meals.value = meals.value.map(slot => {
      const record = byType[slot.type] || null
      const foods  = record
        ? record.food_ids.map((id: number) => foodMap[id] || '').filter(Boolean).slice(0, 3).join('、')
        : ''
      return { ...slot, record, foods }
    })
  } catch { /* 网络异常时保留空状态 */ }
}

async function loadHint() {
  try {
    const res = await Taro.request({ url: `${API_BASE}/analysis?user_id=${USER_ID}` })
    const d = res.data
    if (!d.ready) { hint.value = ''; return }

    if (d.high_risk.length) {
      const top = d.high_risk[0]
      hint.value = `你吃「${top.tag}」后容易不适，查看分析 →`
    } else if (d.safe_tags.length) {
      hint.value = '你最近饮食状态不错，看看详细分析'
    } else {
      hint.value = ''
    }
  } catch {
    hint.value = ''
  }
}

// ── 交互 ─────────────────────────────────────────────────────
function onMealTap(meal: MealSlot) {
  if (meal.record) {
    // 已记录 → 查看详情（MVP 暂时跳转历史页）
    Taro.switchTab({ url: '/pages/history/index' })
  } else {
    goRecord(meal.type)
  }
}

function goRecord(presetType?: string) {
  const type = typeof presetType === 'string' ? presetType : ''
  Taro.navigateTo({ url: `/pages/record/index${type ? `?meal_type=${type}` : ''}` })
}

function goAnalysis() {
  Taro.switchTab({ url: '/pages/analysis/index' })
}

// ── 感受样式 ─────────────────────────────────────────────────
const FEELING_EMOJI: Record<string, string> = {
  正常: '🙂', 微胀: '😐', 胀: '😣', 反酸: '🔥',
}
function feelingEmoji(f: string) { return FEELING_EMOJI[f] || '🙂' }
function feelingClass(f: string) {
  if (f === '正常') return 'ok'
  if (f === '微胀') return 'mild'
  return 'bad'
}
</script>

<style lang="scss">
$green: #4a9d72;
$bg:    #fafaf8;

.home-page {
  padding: 0 32rpx 160rpx;
  background: $bg;
  min-height: 100vh;
}

// ── 顶部 ─────────────────────────────────────────────────────
.header {
  padding: 64rpx 0 40rpx;
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.date {
  font-size: 44rpx;
  font-weight: 700;
  color: #1a1a1a;
}

.status-line {
  font-size: 26rpx;
  color: #999;
}

// ── 三餐卡片 ─────────────────────────────────────────────────
.meal-cards {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

.meal-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #fff;
  border-radius: 24rpx;
  padding: 36rpx 40rpx;
  border: 2rpx solid #f0f0f0;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,.03);

  &.recorded {
    border-color: #e0f0e8;
    background: #fafffe;
  }
}

.meal-left {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}

.meal-type {
  font-size: 30rpx;
  font-weight: 600;
  color: #222;
}

.meal-foods {
  font-size: 26rpx;
  color: #666;
  max-width: 480rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.meal-empty {
  font-size: 26rpx;
  color: #ccc;
}

.meal-right { flex-shrink: 0; }

.feeling-badge {
  font-size: 44rpx;
  &.ok   { opacity: 1; }
  &.mild { opacity: 0.85; }
  &.bad  { opacity: 1; }
}

.add-icon {
  font-size: 44rpx;
  color: #ddd;
  font-weight: 300;
  line-height: 1;
}

// ── 主按钮 ───────────────────────────────────────────────────
.fab {
  position: fixed;
  bottom: 120rpx;
  left: 50%;
  transform: translateX(-50%);
  width: 480rpx;
  height: 96rpx;
  background: $green;
  border-radius: 48rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8rpx 32rpx rgba(74,157,114,.35);
}

.fab-text {
  font-size: 32rpx;
  font-weight: 600;
  color: #fff;
  letter-spacing: 4rpx;
}

// ── 分析提示条 ───────────────────────────────────────────────
.hint-bar {
  position: fixed;
  bottom: 32rpx;
  left: 32rpx;
  right: 32rpx;
  background: #fff;
  border-radius: 20rpx;
  padding: 24rpx 32rpx;
  display: flex;
  align-items: center;
  gap: 16rpx;
  box-shadow: 0 4rpx 24rpx rgba(0,0,0,.08);
}

.hint-icon { font-size: 30rpx; flex-shrink: 0; }
.hint-text { flex: 1; font-size: 26rpx; color: #555; line-height: 1.5; }
.hint-arrow { font-size: 36rpx; color: #ccc; flex-shrink: 0; }
</style>
