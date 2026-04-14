<template>
  <view class="record-page">
    <!-- 顶部标题 -->
    <view class="header">
      <text class="title">记录这一餐</text>
    </view>

    <!-- [1] 餐别 -->
    <view class="section">
      <text class="label">这是</text>
      <view class="pill-group">
        <view
          v-for="item in MEAL_TYPES"
          :key="item"
          class="pill"
          :class="{ active: form.meal_type === item }"
          @tap="form.meal_type = item"
        >{{ item }}</view>
      </view>
    </view>

    <!-- [2] 吃了什么 -->
    <view class="section">
      <text class="label">吃了什么</text>
      <view class="food-grid">
        <view
          v-for="food in foodList"
          :key="food.id"
          class="food-chip"
          :class="{ selected: form.food_ids.includes(food.id) }"
          @tap="toggleFood(food.id)"
        >{{ food.name }}</view>
        <!-- 自定义 -->
        <view class="food-chip custom" @tap="showCustomInput = true">+ 其他</view>
      </view>
      <!-- 自定义食物输入 -->
      <view v-if="showCustomInput" class="custom-input-row">
        <input
          v-model="customFoodName"
          class="custom-input"
          placeholder="输入食物名称"
          :maxlength="10"
          :focus="true"
          @confirm="addCustomFood"
        />
        <view class="custom-confirm" @tap="addCustomFood">确定</view>
      </view>
    </view>

    <!-- [3] 吃了多少 -->
    <view class="section">
      <text class="label">吃了多少</text>
      <view class="pill-group">
        <view
          v-for="item in AMOUNTS"
          :key="item"
          class="pill"
          :class="{ active: form.amount === item }"
          @tap="form.amount = item"
        >{{ item }}</view>
      </view>
    </view>

    <!-- [4] 吃饭速度 -->
    <view class="section">
      <text class="label">吃饭速度</text>
      <view class="pill-group">
        <view
          v-for="item in SPEEDS"
          :key="item"
          class="pill"
          :class="{ active: form.eating_speed === item }"
          @tap="form.eating_speed = item"
        >{{ item }}</view>
      </view>
    </view>

    <!-- [5] 是否干食 -->
    <view class="section">
      <text class="label">是否干食</text>
      <view class="pill-group">
        <view
          class="pill"
          :class="{ active: form.dry_food === false }"
          @tap="form.dry_food = false"
        >否</view>
        <view
          class="pill"
          :class="{ active: form.dry_food === true }"
          @tap="form.dry_food = true"
        >是（如馕、馒头等）</view>
      </view>
    </view>

    <!-- [6] 吃后感觉（最重要） -->
    <view class="section">
      <text class="label">吃后感觉</text>
      <view class="feeling-group">
        <view
          v-for="item in FEELINGS"
          :key="item.value"
          class="feeling-card"
          :class="{ active: form.feeling === item.value }"
          @tap="form.feeling = item.value"
        >
          <text class="feeling-emoji">{{ item.emoji }}</text>
          <text class="feeling-text">{{ item.label }}</text>
        </view>
      </view>
    </view>

    <!-- 保存按钮 -->
    <view class="footer">
      <view
        class="save-btn"
        :class="{ disabled: !canSubmit }"
        @tap="submit"
      >保存</view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import Taro from '@tarojs/taro'

// ── 常量 ──────────────────────────────────────────────────────
const MEAL_TYPES = ['早餐', '午餐', '晚餐']
const AMOUNTS    = ['少', '正常', '多']
const SPEEDS     = ['慢', '正常', '快']
const FEELINGS   = [
  { value: '正常', label: '正常',  emoji: '🙂' },
  { value: '微胀', label: '微胀',  emoji: '😐' },
  { value: '胀',   label: '胀',    emoji: '😣' },
  { value: '反酸', label: '反酸',  emoji: '🔥' },
]

// ── 表单状态 ──────────────────────────────────────────────────
const form = reactive({
  meal_type:   '早餐',
  food_ids:    [] as number[],
  amount:      '正常',
  eating_speed:'正常',
  dry_food:    false,
  feeling:     '正常',
})

// ── 食物列表 ──────────────────────────────────────────────────
interface Food { id: number; name: string }
const foodList = ref<Food[]>([])
const showCustomInput = ref(false)
const customFoodName  = ref('')

onMounted(async () => {
  // 首页传入的餐别参数优先，否则按时间推断
  const params = Taro.getCurrentInstance().router?.params
  if (params?.meal_type && MEAL_TYPES.includes(params.meal_type as string)) {
    form.meal_type = params.meal_type as string
  } else {
    const hour = new Date().getHours()
    if (hour >= 5  && hour < 10) form.meal_type = '早餐'
    else if (hour >= 10 && hour < 15) form.meal_type = '午餐'
    else form.meal_type = '晚餐'
  }

  await loadFoods()
})

async function loadFoods() {
  try {
    // TODO: 替换为真实 user_id
    const res = await Taro.request({ url: `${API_BASE}/foods?user_id=1` })
    foodList.value = res.data
  } catch {
    // 离线兜底：常见食物
    foodList.value = [
      { id: 1,  name: '米饭' },
      { id: 2,  name: '粥'   },
      { id: 3,  name: '面条' },
      { id: 4,  name: '馒头' },
      { id: 5,  name: '馕'   },
      { id: 7,  name: '鸡蛋' },
      { id: 8,  name: '鸡肉' },
      { id: 12, name: '西兰花' },
      { id: 13, name: '白菜' },
      { id: 14, name: '番茄' },
    ]
  }
}

function toggleFood(id: number) {
  const idx = form.food_ids.indexOf(id)
  if (idx === -1) form.food_ids.push(id)
  else form.food_ids.splice(idx, 1)
}

async function addCustomFood() {
  const name = customFoodName.value.trim()
  if (!name) return
  try {
    const res = await Taro.request({
      url: `${API_BASE}/foods`,
      method: 'POST',
      data: { user_id: 1, name },
    })
    const newFood = { id: res.data.id, name }
    foodList.value.push(newFood)
    form.food_ids.push(newFood.id)
  } catch {
    // 离线时用负数临时 id
    const tmpId = -(Date.now())
    foodList.value.push({ id: tmpId, name })
    form.food_ids.push(tmpId)
  }
  customFoodName.value = ''
  showCustomInput.value = false
}

// ── 提交 ──────────────────────────────────────────────────────
const canSubmit = computed(() => form.food_ids.length > 0)

async function submit() {
  if (!canSubmit.value) return
  try {
    await Taro.request({
      url: `${API_BASE}/meals`,
      method: 'POST',
      data: {
        user_id: 1,
        meal_time: new Date().toISOString(),
        meal_type: form.meal_type,
        food_ids:  form.food_ids,
        amount:    form.amount,
        eating_speed: form.eating_speed,
        hunger_level: '一般',   // MVP 暂时固定，可后续加字段
        dry_food:  form.dry_food,
        feeling:   form.feeling,
      },
    })
    Taro.showToast({ title: '已保存 ~', icon: 'success', duration: 1200 })
    setTimeout(() => Taro.navigateBack(), 1300)
  } catch {
    Taro.showToast({ title: '保存失败，请重试', icon: 'none' })
  }
}

const API_BASE = 'http://192.168.1.164:3000/api'
</script>

<style lang="scss">
.record-page {
  padding: 0 32rpx 160rpx;
  background: #fafaf8;
  min-height: 100vh;
}

.header {
  padding: 48rpx 0 24rpx;
  .title {
    font-size: 40rpx;
    font-weight: 600;
    color: #1a1a1a;
  }
}

.section {
  margin-bottom: 48rpx;
}

.label {
  display: block;
  font-size: 28rpx;
  color: #888;
  margin-bottom: 20rpx;
}

// 胶囊选项
.pill-group {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.pill {
  padding: 16rpx 32rpx;
  border-radius: 40rpx;
  background: #fff;
  border: 2rpx solid #e8e8e8;
  font-size: 28rpx;
  color: #555;
  transition: all 0.15s;

  &.active {
    background: #4a9d72;
    border-color: #4a9d72;
    color: #fff;
    font-weight: 500;
  }
}

// 食物网格
.food-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.food-chip {
  padding: 14rpx 28rpx;
  border-radius: 12rpx;
  background: #fff;
  border: 2rpx solid #e8e8e8;
  font-size: 26rpx;
  color: #444;

  &.selected {
    background: #e8f5ee;
    border-color: #4a9d72;
    color: #4a9d72;
    font-weight: 500;
  }

  &.custom {
    border-style: dashed;
    color: #aaa;
  }
}

.custom-input-row {
  display: flex;
  align-items: center;
  margin-top: 16rpx;
  gap: 16rpx;
}

.custom-input {
  flex: 1;
  height: 72rpx;
  border: 2rpx solid #ddd;
  border-radius: 12rpx;
  padding: 0 24rpx;
  font-size: 28rpx;
  background: #fff;
}

.custom-confirm {
  padding: 16rpx 28rpx;
  background: #4a9d72;
  color: #fff;
  border-radius: 12rpx;
  font-size: 26rpx;
}

// 感受卡片
.feeling-group {
  display: flex;
  gap: 20rpx;
}

.feeling-card {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10rpx;
  padding: 28rpx 0;
  border-radius: 20rpx;
  background: #fff;
  border: 2rpx solid #e8e8e8;

  &.active {
    border-color: #4a9d72;
    background: #f0f9f4;
  }
}

.feeling-emoji { font-size: 44rpx; }
.feeling-text  { font-size: 24rpx; color: #555; }

// 底部保存
.footer {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 24rpx 32rpx;
  background: #fafaf8;
  border-top: 1rpx solid #f0f0f0;
}

.save-btn {
  height: 96rpx;
  border-radius: 48rpx;
  background: #4a9d72;
  color: #fff;
  font-size: 32rpx;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;

  &.disabled {
    background: #ccc;
  }
}
</style>
