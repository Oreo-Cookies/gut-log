<template>
  <view class="profile-page">

    <view class="header">
      <text class="title">我的</text>
    </view>

    <!-- 常用食物管理 -->
    <view class="section-title">常用食物</view>
    <view class="card food-list">
      <view v-for="food in customFoods" :key="food.id" class="food-row">
        <text class="food-name">{{ food.name }}</text>
        <text class="food-delete" @tap="deleteFood(food)">删除</text>
      </view>
      <view v-if="!customFoods.length" class="food-empty">
        <text>还没有自定义食物</text>
      </view>
      <!-- 添加 -->
      <view class="add-food-row" @tap="showAdd = true">
        <text class="add-food-icon">+</text>
        <text class="add-food-text">添加常用食物</text>
      </view>
    </view>

    <!-- 添加食物输入 -->
    <view v-if="showAdd" class="add-modal-mask" @tap.self="showAdd = false">
      <view class="add-modal">
        <text class="add-modal-title">添加食物</text>
        <input
          v-model="newFoodName"
          class="add-modal-input"
          placeholder="输入食物名称"
          :maxlength="10"
          :focus="true"
        />
        <view class="add-modal-actions">
          <view class="modal-btn cancel" @tap="showAdd = false">取消</view>
          <view class="modal-btn confirm" @tap="addFood">确定</view>
        </view>
      </view>
    </view>

    <!-- 数据统计（轻量） -->
    <view class="section-title">数据概览</view>
    <view class="card stats-card">
      <view class="stat-item">
        <text class="stat-num">{{ stats.total }}</text>
        <text class="stat-label">总记录数</text>
      </view>
      <view class="stat-divider" />
      <view class="stat-item">
        <text class="stat-num">{{ stats.days }}</text>
        <text class="stat-label">累计天数</text>
      </view>
      <view class="stat-divider" />
      <view class="stat-item">
        <text class="stat-num">{{ stats.okRate }}</text>
        <text class="stat-label">正常占比</text>
      </view>
    </view>

    <!-- 关于 -->
    <view class="section-title">关于</view>
    <view class="card about-card">
      <text class="about-text">养胃日记帮你找到饮食与感受的规律，不做评分，不给医疗建议。</text>
      <text class="about-version">版本 0.1.0 · MVP</text>
    </view>

  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import Taro, { useDidShow } from '@tarojs/taro'

const API_BASE = 'http://192.168.1.164:3000/api'
const USER_ID  = 1

interface Food { id: number; name: string }

const customFoods = ref<Food[]>([])
const showAdd     = ref(false)
const newFoodName = ref('')

interface Stats { total: number; days: number; okRate: string }
const stats = ref<Stats>({ total: 0, days: 0, okRate: '—' })

onMounted(() => loadData())
useDidShow(() => loadData())

async function loadData() {
  try {
    const [foodsRes, recentRes] = await Promise.all([
      Taro.request({ url: `${API_BASE}/foods?user_id=${USER_ID}` }),
      Taro.request({ url: `${API_BASE}/meals/recent?user_id=${USER_ID}&limit=90` }),
    ])

    customFoods.value = foodsRes.data.filter((f: any) => f.is_system === 0)

    const records: any[] = recentRes.data
    if (records.length) {
      const days = new Set(records.map((r: any) => r.meal_time.slice(0, 10))).size
      const okCount = records.filter((r: any) => r.feeling === '正常').length
      stats.value = {
        total: records.length,
        days,
        okRate: Math.round((okCount / records.length) * 100) + '%',
      }
    }
  } catch { /* 静默失败 */ }
}

async function addFood() {
  const name = newFoodName.value.trim()
  if (!name) return
  try {
    await Taro.request({
      url: `${API_BASE}/foods`,
      method: 'POST',
      data: { user_id: USER_ID, name },
    })
    newFoodName.value = ''
    showAdd.value = false
    await loadData()
  } catch {
    Taro.showToast({ title: '添加失败', icon: 'none' })
  }
}

async function deleteFood(food: Food) {
  // MVP 阶段后端暂无 DELETE /foods，前端仅做提示
  Taro.showToast({ title: '功能开发中', icon: 'none' })
}
</script>

<style lang="scss">
$green: #4a9d72;
$bg:    #fafaf8;

.profile-page {
  padding: 0 32rpx 80rpx;
  background: $bg;
  min-height: 100vh;
}

.header { padding: 64rpx 0 16rpx; }
.title  { font-size: 44rpx; font-weight: 700; color: #1a1a1a; }

.section-title {
  font-size: 24rpx; color: #aaa; font-weight: 500;
  margin: 40rpx 0 16rpx 4rpx;
}

.card {
  background: #fff;
  border-radius: 24rpx;
  padding: 8rpx 0;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,.04);
}

// ── 食物列表 ─────────────────────────────────────────────────
.food-row {
  display: flex; justify-content: space-between; align-items: center;
  padding: 28rpx 40rpx;
  border-bottom: 1rpx solid #f5f5f5;
}
.food-name   { font-size: 28rpx; color: #333; }
.food-delete { font-size: 24rpx; color: #d96b6b; }

.food-empty {
  padding: 32rpx 40rpx;
  font-size: 26rpx; color: #ccc;
}

.add-food-row {
  display: flex; align-items: center; gap: 16rpx;
  padding: 28rpx 40rpx;
}
.add-food-icon { font-size: 36rpx; color: $green; line-height: 1; }
.add-food-text { font-size: 28rpx; color: $green; }

// ── 添加弹窗 ─────────────────────────────────────────────────
.add-modal-mask {
  position: fixed; inset: 0;
  background: rgba(0,0,0,.4);
  display: flex; align-items: center; justify-content: center;
  z-index: 100;
}

.add-modal {
  width: 560rpx;
  background: #fff;
  border-radius: 28rpx;
  padding: 48rpx;
}

.add-modal-title {
  display: block;
  font-size: 32rpx; font-weight: 600; color: #1a1a1a;
  margin-bottom: 32rpx;
}

.add-modal-input {
  width: 100%; height: 80rpx;
  border: 2rpx solid #e8e8e8; border-radius: 16rpx;
  padding: 0 24rpx; font-size: 28rpx;
  margin-bottom: 32rpx; box-sizing: border-box;
}

.add-modal-actions { display: flex; gap: 20rpx; }

.modal-btn {
  flex: 1; height: 80rpx; border-radius: 40rpx;
  display: flex; align-items: center; justify-content: center;
  font-size: 28rpx; font-weight: 500;
  &.cancel  { background: #f5f5f5; color: #888; }
  &.confirm { background: $green;  color: #fff; }
}

// ── 统计 ─────────────────────────────────────────────────────
.stats-card {
  display: flex; align-items: center; padding: 40rpx 0;
}

.stat-item {
  flex: 1; display: flex; flex-direction: column;
  align-items: center; gap: 10rpx;
}

.stat-num   { font-size: 48rpx; font-weight: 700; color: $green; }
.stat-label { font-size: 22rpx; color: #aaa; }

.stat-divider { width: 1rpx; height: 60rpx; background: #f0f0f0; }

// ── 关于 ─────────────────────────────────────────────────────
.about-card { padding: 32rpx 40rpx; }
.about-text    { display: block; font-size: 26rpx; color: #666; line-height: 1.7; }
.about-version { display: block; font-size: 22rpx; color: #ccc; margin-top: 16rpx; }
</style>
