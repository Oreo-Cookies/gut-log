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
    <MealDetailModal
      :visible="!!detail"
      :detail="detail"
      :show-delete="true"
      @close="detail = null"
      @delete="deleteRecord"
    />

  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import Taro, { useDidShow } from '@tarojs/taro'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import { getFoods, getRecentMeals, deleteMeal } from '../../api/index'
import type { MealRecord } from '../../api/index'
import { feelingEmoji, feelingClass } from '../../utils/feeling'
import MealDetailModal from '../../components/MealDetailModal.vue'

dayjs.locale('zh-cn')

// MealRecord._food_names 为可选，本地扩展为必有
type MealWithFoods = MealRecord & { _food_names: string[] }

const records = ref<MealWithFoods[]>([])
const detail  = ref<MealWithFoods | null>(null)

useDidShow(() => loadData())

async function loadData() {
  try {
    const [recentList, foodList] = await Promise.all([
      getRecentMeals(60),
      getFoods(),
    ])
    const foodMap: Record<number, string> = {}
    for (const f of foodList) foodMap[f.id] = f.name

    records.value = recentList.map(r => ({
      ...r,
      _food_names: r.food_ids.map(id => foodMap[id] ?? '').filter(Boolean),
    }))
  } catch {
    Taro.showToast({ title: '加载失败', icon: 'none' })
  }
}

// 按日期分组
const groupedRecords = computed(() => {
  const map = new Map<string, MealWithFoods[]>()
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
  const diff = dayjs().startOf('day').diff(d, 'day')
  if (diff === 0) return '今天'
  if (diff === 1) return '昨天'
  return d.format('M月D日 dddd')
}

function openDetail(r: MealWithFoods) {
  detail.value = r
}

async function deleteRecord(r: MealWithFoods) {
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
    await deleteMeal(r.id)
    detail.value = null
    await loadData()
  } catch {
    Taro.showToast({ title: '删除失败', icon: 'none' })
  }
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
</style>
