<template>
  <view class="history-page">

    <view class="header">
      <text class="title">历史记录</text>
    </view>

    <view v-if="!groupedRecords.length" class="empty-state">
      <text class="empty-emoji">📋</text>
      <text class="empty-text">还没有记录，去记一餐吧</text>
    </view>

    <view v-else class="group-list">
      <view v-for="group in groupedRecords" :key="group.date" class="day-group">

        <!-- 日期分组标题 -->
        <text class="day-label">{{ group.dateLabel }}</text>

        <!-- 当天各餐 -->
        <view
          v-for="record in group.records"
          :key="record.id"
          class="record-card"
          @tap="openDetail(record)"
        >
          <view class="record-left">
            <text class="record-type">{{ record.meal_type }}</text>
            <text class="record-foods">{{ record._food_names.slice(0, 4).join('、') }}</text>
          </view>
          <view class="record-right">
            <text class="record-feeling">{{ feelingEmoji(record.feeling) }}</text>
            <text class="record-feeling-label" :class="feelingClass(record.feeling)">
              {{ record.feeling }}
            </text>
          </view>
        </view>

      </view>
    </view>

    <!-- 详情弹窗 -->
    <view v-if="detail" class="detail-mask" @tap.self="detail = null">
      <view class="detail-sheet">
        <view class="detail-header">
          <text class="detail-title">{{ detail.meal_type }}</text>
          <text class="detail-time">{{ formatTime(detail.meal_time) }}</text>
        </view>
        <view class="detail-row">
          <text class="detail-label">吃了</text>
          <text class="detail-value">{{ detail._food_names.join('、') || '—' }}</text>
        </view>
        <view class="detail-row">
          <text class="detail-label">食量</text>
          <text class="detail-value">{{ detail.amount }}</text>
        </view>
        <view class="detail-row">
          <text class="detail-label">速度</text>
          <text class="detail-value">{{ detail.eating_speed }}</text>
        </view>
        <view class="detail-row">
          <text class="detail-label">干食</text>
          <text class="detail-value">{{ detail.dry_food ? '是' : '否' }}</text>
        </view>
        <view class="detail-row">
          <text class="detail-label">感受</text>
          <text class="detail-value">{{ feelingEmoji(detail.feeling) }} {{ detail.feeling }}</text>
        </view>
        <view class="detail-delete" @tap="deleteRecord(detail)">删除这条记录</view>
      </view>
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
const USER_ID  = 1

interface MealRecord {
  id: number
  meal_type: string
  meal_time: string
  food_ids: number[]
  amount: string
  eating_speed: string
  dry_food: number
  feeling: string
  _food_names: string[]
}

const records  = ref<MealRecord[]>([])
const foodMap  = ref<Record<number, string>>({})
const detail   = ref<MealRecord | null>(null)

onMounted(() => loadData())
useDidShow(() => loadData())

async function loadData() {
  try {
    const [recentRes, foodsRes] = await Promise.all([
      Taro.request({ url: `${API_BASE}/meals/recent?user_id=${USER_ID}&limit=60` }),
      Taro.request({ url: `${API_BASE}/foods?user_id=${USER_ID}` }),
    ])
    foodMap.value = Object.fromEntries(foodsRes.data.map((f: any) => [f.id, f.name]))
    records.value = recentRes.data.map((r: any) => ({
      ...r,
      _food_names: r.food_ids.map((id: number) => foodMap.value[id] || '').filter(Boolean),
    }))
  } catch {
    Taro.showToast({ title: '加载失败', icon: 'none' })
  }
}

// 按日期分组
const groupedRecords = computed(() => {
  const map = new Map<string, MealRecord[]>()
  for (const r of records.value) {
    const date = dayjs(r.meal_time).format('YYYY-MM-DD')
    if (!map.has(date)) map.set(date, [])
    map.get(date)!.push(r)
  }
  return Array.from(map.entries()).map(([date, recs]) => ({
    date,
    dateLabel: formatDateLabel(date),
    records: recs,
  }))
})

function formatDateLabel(date: string) {
  const d = dayjs(date)
  const today = dayjs().startOf('day')
  const diff  = today.diff(d, 'day')
  if (diff === 0) return '今天'
  if (diff === 1) return '昨天'
  return d.format('M月D日 dddd')
}

function formatTime(t: string) {
  return dayjs(t).format('HH:mm')
}

function openDetail(r: MealRecord) {
  detail.value = r
}

async function deleteRecord(r: MealRecord) {
  const confirmed = await new Promise<boolean>(resolve =>
    Taro.showModal({
      title: '删除这条记录？',
      content: '删除后不可恢复',
      confirmText: '删除',
      confirmColor: '#d96b6b',
      success: ({ confirm }) => resolve(confirm),
    })
  )
  if (!confirmed) return
  try {
    await Taro.request({ url: `${API_BASE}/meals/${r.id}`, method: 'DELETE' })
    detail.value = null
    await loadData()
  } catch {
    Taro.showToast({ title: '删除失败', icon: 'none' })
  }
}

const FEELING_EMOJI: Record<string, string> = {
  正常: '🙂', 微胀: '😐', 胀: '😣', 反酸: '🔥',
}
function feelingEmoji(f: string) { return FEELING_EMOJI[f] || '' }
function feelingClass(f: string) {
  if (f === '正常') return 'ok'
  if (f === '微胀') return 'mild'
  return 'bad'
}
</script>

<style lang="scss">
$green: #4a9d72;
$bg:    #fafaf8;

.history-page {
  padding: 0 32rpx 80rpx;
  background: $bg;
  min-height: 100vh;
}

.header {
  padding: 64rpx 0 40rpx;
}
.title { font-size: 44rpx; font-weight: 700; color: #1a1a1a; }

// ── 空状态 ───────────────────────────────────────────────────
.empty-state {
  padding-top: 200rpx;
  display: flex; flex-direction: column; align-items: center; gap: 24rpx;
}
.empty-emoji { font-size: 80rpx; }
.empty-text  { font-size: 28rpx; color: #bbb; }

// ── 分组列表 ─────────────────────────────────────────────────
.group-list { display: flex; flex-direction: column; gap: 8rpx; }

.day-group { margin-bottom: 32rpx; }

.day-label {
  display: block;
  font-size: 24rpx;
  color: #aaa;
  font-weight: 500;
  margin-bottom: 16rpx;
  padding-left: 4rpx;
}

.record-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #fff;
  border-radius: 20rpx;
  padding: 28rpx 32rpx;
  margin-bottom: 12rpx;
  box-shadow: 0 2rpx 10rpx rgba(0,0,0,.03);
}

.record-left { display: flex; flex-direction: column; gap: 8rpx; }
.record-type  { font-size: 28rpx; font-weight: 600; color: #222; }
.record-foods { font-size: 24rpx; color: #888; }

.record-right { display: flex; flex-direction: column; align-items: center; gap: 4rpx; }
.record-feeling { font-size: 40rpx; }
.record-feeling-label {
  font-size: 20rpx;
  &.ok   { color: $green; }
  &.mild { color: #e09b3d; }
  &.bad  { color: #d96b6b; }
}

// ── 详情弹窗 ─────────────────────────────────────────────────
.detail-mask {
  position: fixed; inset: 0;
  background: rgba(0,0,0,.4);
  display: flex; align-items: flex-end;
  z-index: 100;
}

.detail-sheet {
  width: 100%;
  background: #fff;
  border-radius: 32rpx 32rpx 0 0;
  padding: 48rpx 48rpx 80rpx;
}

.detail-header {
  display: flex; align-items: baseline;
  gap: 16rpx; margin-bottom: 40rpx;
}
.detail-title { font-size: 36rpx; font-weight: 700; color: #1a1a1a; }
.detail-time  { font-size: 24rpx; color: #bbb; }

.detail-row {
  display: flex; gap: 24rpx;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #f4f4f4;
}
.detail-label { font-size: 26rpx; color: #aaa; width: 80rpx; flex-shrink: 0; }
.detail-value { font-size: 26rpx; color: #333; flex: 1; }

.detail-delete {
  margin-top: 48rpx;
  text-align: center;
  font-size: 26rpx;
  color: #d96b6b;
}
</style>
