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
    <view v-if="hint && !hintDismissed" class="hint-bar">
      <text class="hint-icon">💡</text>
      <text class="hint-text" @tap="goAnalysis">{{ hint }}</text>
      <text class="hint-arrow" @tap="goAnalysis">›</text>
      <text class="hint-close" @tap.stop="dismissHint">✕</text>
    </view>

    <!-- 餐食详情弹窗 -->
    <MealDetailModal
      :visible="!!detail"
      :detail="detail"
      :show-edit="true"
      @close="detail = null"
      @edit="goEdit"
    />

  </view>
</template>

<script lang="ts">
import { defineComponent, ref, computed } from 'vue'
import Taro from '@tarojs/taro'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import { getFoods, getMealsByDate, getAnalysis } from '../../api/index'
import type { MealRecord } from '../../api/index'
import { feelingEmoji, feelingClass } from '../../utils/feeling'
import MealDetailModal from '../../components/MealDetailModal.vue'

dayjs.locale('zh-cn')

// ── 三餐状态 ─────────────────────────────────────────────────
interface MealSlot {
  type:   '早餐' | '午餐' | '晚餐'
  record: MealRecord | null
  foods:  string
}

// 带食物名称的餐食记录（用于详情弹窗）
type MealWithFoods = MealRecord & { _food_names: string[]; note?: string; image_url?: string }

// 分析提示条今日关闭的存储 key
const HINT_DISMISS_KEY = 'hint_dismiss_date'

export default defineComponent({
  components: { MealDetailModal },
  onLoad() {
    console.log('[home] onLoad fired')
    this.loadData()
  },
  onShow() {
    console.log('[home] onShow fired')
    this.loadData()
  },
  setup() {
    const dateStr = ref('')
    const meals = ref<MealSlot[]>([
      { type: '早餐', record: null, foods: '' },
      { type: '午餐', record: null, foods: '' },
      { type: '晚餐', record: null, foods: '' },
    ])

    // ── 分析提示语 ───────────────────────────────────────────────
    const hint = ref('')
    const hintDismissed = ref(false)

    // ── 餐食详情弹窗 ─────────────────────────────────────────────
    const detail = ref<MealWithFoods | null>(null)
    // 用于详情弹窗展示食物名称的映射（loadTodayMeals 里填充）
    let _foodMap: Record<number, string> = {}

    // ── 状态语（顶部轻提示） ─────────────────────────────────────
    const statusLine = computed(() => {
      const count = meals.value.filter(m => m.record).length
      if (count === 0) return '今天还没记录，点下方开始吧'
      if (count === 1) return '已记录 1 餐，继续加油'
      if (count === 2) return '已记录 2 餐，再记一餐就完整了'
      return '今日三餐都记录了 👍'
    })

    // ── 数据加载 ─────────────────────────────────────────────────
    async function loadData() {
      console.log('[home] loadData called')
      // 每次进入页面重新取日期，防止跨日时显示旧日期
      const today = dayjs()
      dateStr.value = today.format('M月D日 dddd')
      // 检查今日是否已关闭提示条
      const dismissDate = Taro.getStorageSync('hint_dismiss_date')
      hintDismissed.value = dismissDate === today.format('YYYY-MM-DD')
      await Promise.all([loadTodayMeals(today), loadHint()])
    }

    async function loadTodayMeals(today: dayjs.Dayjs) {
      try {
        const date = today.format('YYYY-MM-DD')
        const [mealList, foodList] = await Promise.all([
          getMealsByDate(date),
          getFoods(),
        ])

        _foodMap = {}
        for (const f of foodList) _foodMap[f.id] = f.name

        const byType: Record<string, MealRecord> = {}
        for (const r of mealList) byType[r.meal_type] = r

        meals.value = meals.value.map(slot => {
          const record = byType[slot.type] ?? null
          const foods  = record
            ? record.food_ids.map(id => _foodMap[id] ?? '').filter(Boolean).slice(0, 3).join('、')
            : ''
          return { ...slot, record, foods }
        })
      } catch { /* 网络异常时保留空状态 */ }
    }

    async function loadHint() {
      try {
        const d = await getAnalysis()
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
        // 已记录 → 直接弹出详情，不跳转历史页
        detail.value = {
          ...meal.record,
          _food_names: meal.record.food_ids.map(id => _foodMap[id] ?? '').filter(Boolean),
        }
      } else {
        goRecord(meal.type)
      }
    }

    function goEdit(record: MealWithFoods) {
      detail.value = null
      const date = dayjs(record.meal_time).format('YYYY-MM-DD')
      Taro.navigateTo({ url: `/pages/record/index?id=${record.id}&date=${date}` })
    }

    function goRecord(presetType?: string) {
      const type = typeof presetType === 'string' ? presetType : ''
      Taro.navigateTo({ url: `/pages/record/index${type ? `?meal_type=${type}` : ''}` })
    }

    function goAnalysis() {
      Taro.switchTab({ url: '/pages/analysis/index' })
    }

    function dismissHint() {
      hintDismissed.value = true
      Taro.setStorageSync('hint_dismiss_date', dayjs().format('YYYY-MM-DD'))
    }

    function formatTime(t: string) {
      return dayjs(t).format('HH:mm')
    }

    return {
      dateStr,
      meals,
      hint,
      hintDismissed,
      detail,
      statusLine,
      loadData,
      onMealTap,
      goEdit,
      goRecord,
      goAnalysis,
      dismissHint,
      formatTime,
      feelingEmoji,
      feelingClass,
    }
  },
})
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

.hint-icon  { font-size: 30rpx; flex-shrink: 0; }
.hint-text  { flex: 1; font-size: 26rpx; color: #555; line-height: 1.5; }
.hint-arrow { font-size: 36rpx; color: #ccc; flex-shrink: 0; }
.hint-close {
  font-size: 28rpx;
  color: #bbb;
  flex-shrink: 0;
  padding: 4rpx 8rpx;
}
</style>
