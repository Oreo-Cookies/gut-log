<template>
  <view class="analysis-page">

    <!-- 数据不足 -->
    <view v-if="!data.ready" class="empty-state">
      <text class="empty-emoji">🌱</text>
      <text class="empty-title">还在积累数据</text>
      <text class="empty-desc">{{ data.message }}</text>
      <view class="empty-btn" @tap="goRecord">去记录一餐</view>
    </view>

    <block v-else>

      <!-- 模块1：总结卡片 -->
      <view class="card summary-card">
        <text class="card-title">你最近的饮食规律</text>
        <view class="summary-list">
          <view v-for="tag in data.safe_tags.slice(0, 2)" :key="tag" class="summary-item safe">
            <text class="summary-icon">✔</text>
            <text class="summary-text">{{ tagLabel(tag) }}对你整体较稳定</text>
          </view>
          <view v-for="f in data.high_risk.slice(0, 2)" :key="f.tag" class="summary-item danger">
            <text class="summary-icon">!</text>
            <text class="summary-text">食用「{{ f.tag }}」后不适概率较高（{{ f.discomfortCount }}/{{ f.count }}）</text>
          </view>
          <view v-if="behaviorTip" class="summary-item warn">
            <text class="summary-icon">△</text>
            <text class="summary-text">{{ behaviorTip }}</text>
          </view>
        </view>
      </view>

      <!-- 模块2：风险因子 -->
      <view v-if="allRisk.length" class="card">
        <text class="card-title">风险因素</text>
        <view class="risk-list">
          <view v-for="f in allRisk" :key="f.tag" class="risk-row">
            <view class="risk-meta">
              <text class="risk-tag">{{ f.tag }}</text>
              <text class="risk-rate" :class="rateClass(f.rate)">{{ pct(f.rate) }}</text>
            </view>
            <view class="bar-bg">
              <view class="bar-fill" :class="rateClass(f.rate)" :style="{ width: pct(f.rate) }" />
            </view>
            <text class="risk-hint">出现 {{ f.count }} 次，其中 {{ f.discomfortCount }} 次不适</text>
          </view>
        </view>
      </view>

      <!-- 模块3：组合触发 -->
      <view v-if="data.combos.length" class="card">
        <text class="card-title">组合风险</text>
        <view class="combo-list">
          <view v-for="c in data.combos" :key="c" class="combo-item">
            <text class="combo-icon">⚡</text>
            <text class="combo-text">{{ c }}</text>
          </view>
        </view>
      </view>

      <!-- 模块4：建议 -->
      <view class="card suggest-card">
        <text class="card-title">给你的建议</text>
        <view class="suggest-list">
          <view v-for="(s, i) in data.suggestions" :key="i" class="suggest-item">
            <text class="suggest-bullet">·</text>
            <text class="suggest-text">{{ s }}</text>
          </view>
        </view>
      </view>

      <text class="footnote">基于最近 {{ data.total_records }} 条记录 · 仅供个人参考</text>

    </block>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import Taro from '@tarojs/taro'

const API_BASE = 'http://192.168.1.164:3000/api'

interface RiskFactor {
  tag: string
  count: number
  discomfortCount: number
  rate: number
}

interface AnalysisData {
  ready: boolean
  message?: string
  total_records: number
  safe_tags: string[]
  high_risk: RiskFactor[]
  mid_risk: RiskFactor[]
  combos: string[]
  suggestions: string[]
}

const data = ref<AnalysisData>({
  ready: false,
  message: '再记录几餐，分析就出来了 ~',
  total_records: 0,
  safe_tags: [],
  high_risk: [],
  mid_risk: [],
  combos: [],
  suggestions: [],
})

// 高风险 + 中风险合并展示（高风险在前）
const allRisk = computed(() =>
  [...data.value.high_risk, ...data.value.mid_risk]
    .sort((a, b) => b.rate - a.rate)
    .slice(0, 5)
)

// 行为层面的提示（从 suggestions 里挑含"速度/量"的一条）
const behaviorTip = computed(() =>
  data.value.suggestions.find(s => s.includes('速度') || s.includes('量') || s.includes('吃撑'))
)

onMounted(() => fetchAnalysis())

async function fetchAnalysis() {
  try {
    const res = await Taro.request({ url: `${API_BASE}/analysis?user_id=1` })
    data.value = res.data
  } catch {
    Taro.showToast({ title: '加载失败，请重试', icon: 'none' })
  }
}

function goRecord() {
  Taro.navigateTo({ url: '/pages/record/index' })
}

function pct(rate: number) {
  return Math.round(rate * 100) + '%'
}

function rateClass(rate: number) {
  if (rate >= 0.6) return 'high'
  if (rate >= 0.3) return 'mid'
  return 'low'
}

// 把内部标签名转为更自然的表达
const TAG_LABELS: Record<string, string> = {
  湿主食: '米饭、粥类',
  干主食: '干主食',
  优质蛋白: '蛋白质类',
  清淡烹饪: '清淡烹饪',
}
function tagLabel(tag: string) {
  return TAG_LABELS[tag] || tag
}
</script>

<style lang="scss">
$green:  #4a9d72;
$amber:  #e09b3d;
$red:    #d96b6b;
$bg:     #fafaf8;
$card:   #ffffff;

.analysis-page {
  padding: 32rpx 32rpx 80rpx;
  background: $bg;
  min-height: 100vh;
}

// ── 卡片通用 ─────────────────────────────────────────────────
.card {
  background: $card;
  border-radius: 24rpx;
  padding: 40rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 2rpx 16rpx rgba(0,0,0,.04);
}

.card-title {
  display: block;
  font-size: 30rpx;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: 32rpx;
}

// ── 总结卡片 ─────────────────────────────────────────────────
.summary-card { border-top: 6rpx solid $green; }

.summary-list { display: flex; flex-direction: column; gap: 20rpx; }

.summary-item {
  display: flex;
  align-items: flex-start;
  gap: 16rpx;
  padding: 20rpx 24rpx;
  border-radius: 16rpx;
  font-size: 28rpx;
  line-height: 1.6;

  &.safe   { background: #f0f9f4; .summary-icon { color: $green; } }
  &.danger { background: #fef5f5; .summary-icon { color: $red; } }
  &.warn   { background: #fef9ee; .summary-icon { color: $amber; } }
}

.summary-icon {
  font-size: 26rpx;
  font-weight: 700;
  flex-shrink: 0;
  margin-top: 4rpx;
}

.summary-text { color: #444; flex: 1; }

// ── 风险条形图 ───────────────────────────────────────────────
.risk-list { display: flex; flex-direction: column; gap: 32rpx; }

.risk-row { display: flex; flex-direction: column; gap: 10rpx; }

.risk-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.risk-tag  { font-size: 28rpx; color: #333; font-weight: 500; }

.risk-rate {
  font-size: 26rpx; font-weight: 600;
  &.high { color: $red; }
  &.mid  { color: $amber; }
  &.low  { color: $green; }
}

.bar-bg {
  height: 16rpx;
  background: #f0f0f0;
  border-radius: 8rpx;
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: 8rpx;
  transition: width 0.6s ease;
  &.high { background: $red; }
  &.mid  { background: $amber; }
  &.low  { background: $green; }
}

.risk-hint { font-size: 22rpx; color: #aaa; }

// ── 组合风险 ─────────────────────────────────────────────────
.combo-list { display: flex; flex-direction: column; gap: 20rpx; }

.combo-item {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 20rpx 24rpx;
  background: #fff8ee;
  border-radius: 16rpx;
  border-left: 6rpx solid $amber;
}

.combo-icon { font-size: 30rpx; }
.combo-text { font-size: 28rpx; color: #555; line-height: 1.5; }

// ── 建议 ─────────────────────────────────────────────────────
.suggest-card { border-top: 6rpx solid $green; }

.suggest-list { display: flex; flex-direction: column; gap: 20rpx; }

.suggest-item {
  display: flex;
  align-items: flex-start;
  gap: 16rpx;
}

.suggest-bullet { font-size: 36rpx; color: $green; line-height: 1.2; flex-shrink: 0; }
.suggest-text   { font-size: 28rpx; color: #444; line-height: 1.6; }

// ── 空状态 ───────────────────────────────────────────────────
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 160rpx;
  gap: 24rpx;
}

.empty-emoji { font-size: 80rpx; }
.empty-title { font-size: 36rpx; font-weight: 600; color: #333; }
.empty-desc  { font-size: 28rpx; color: #999; text-align: center; line-height: 1.6; }

.empty-btn {
  margin-top: 16rpx;
  padding: 24rpx 64rpx;
  background: $green;
  color: #fff;
  border-radius: 48rpx;
  font-size: 30rpx;
  font-weight: 500;
}

// ── 底部说明 ─────────────────────────────────────────────────
.footnote {
  display: block;
  text-align: center;
  font-size: 22rpx;
  color: #ccc;
  margin-top: 16rpx;
}
</style>
