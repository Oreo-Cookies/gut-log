<template>
  <view v-if="visible && detail" class="detail-mask" @tap.self="$emit('close')">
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
        <text class="detail-label">感受</text>
        <text class="detail-value">{{ feelingEmoji(detail.feeling) }} {{ detail.feeling }}</text>
      </view>
      <view v-if="detail.note" class="detail-row">
        <text class="detail-label">备注</text>
        <text class="detail-value detail-note">{{ detail.note }}</text>
      </view>
      <view v-if="detail.image_url" class="detail-image-wrap">
        <image class="detail-image" :src="detail.image_url" mode="aspectFill" />
      </view>

      <!-- 底部操作按钮 -->
      <view class="detail-actions">
        <view v-if="showEdit" class="detail-edit-btn" @tap="$emit('edit', detail)">修改</view>
        <view v-if="showDelete" class="detail-delete-btn" @tap="$emit('delete', detail)">删除</view>
        <view class="detail-close-btn" @tap="$emit('close')">关闭</view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import dayjs from 'dayjs'
import { feelingEmoji } from '../utils/feeling'
import type { MealRecord } from '../api/index'

type MealWithFoods = MealRecord & { _food_names: string[]; note?: string; image_url?: string }

defineProps<{
  visible: boolean
  detail: MealWithFoods | null
  showEdit?: boolean
  showDelete?: boolean
}>()

defineEmits<{
  close: []
  edit: [record: MealWithFoods]
  delete: [record: MealWithFoods]
}>()

function formatTime(t: string) {
  return dayjs(t).format('HH:mm')
}
</script>

<style lang="scss" scoped>
.detail-mask {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,.4);
  display: flex;
  align-items: flex-end;
  z-index: 100;
}

.detail-sheet {
  width: 100%;
  background: #fff;
  border-radius: 32rpx 32rpx 0 0;
  padding: 48rpx 48rpx 80rpx;
  max-height: 80vh;
  overflow-y: auto;
}

.detail-header {
  display: flex;
  align-items: baseline;
  gap: 16rpx;
  margin-bottom: 40rpx;
}
.detail-title { font-size: 36rpx; font-weight: 700; color: #1a1a1a; }
.detail-time  { font-size: 24rpx; color: #bbb; }

.detail-row {
  display: flex;
  gap: 24rpx;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #f4f4f4;
}
.detail-label { font-size: 26rpx; color: #aaa; width: 80rpx; flex-shrink: 0; }
.detail-value { font-size: 26rpx; color: #333; flex: 1; }
.detail-note  { color: #555; line-height: 1.6; white-space: pre-wrap; }

.detail-image-wrap {
  margin-top: 32rpx;
  border-radius: 16rpx;
  overflow: hidden;
}
.detail-image {
  width: 100%;
  height: 360rpx;
  border-radius: 16rpx;
  display: block;
}

.detail-actions {
  margin-top: 48rpx;
  display: flex;
  gap: 24rpx;
}

.detail-edit-btn {
  flex: 1;
  text-align: center;
  font-size: 28rpx;
  font-weight: 500;
  color: #fff;
  background: #4a9d72;
  border-radius: 48rpx;
  padding: 20rpx 0;
}

.detail-delete-btn {
  flex: 1;
  text-align: center;
  font-size: 28rpx;
  font-weight: 500;
  color: #d96b6b;
  background: #fff5f5;
  border-radius: 48rpx;
  padding: 20rpx 0;
}

.detail-close-btn {
  flex: 1;
  text-align: center;
  font-size: 28rpx;
  color: #aaa;
  background: #f5f5f5;
  border-radius: 48rpx;
  padding: 20rpx 0;
}
</style>
