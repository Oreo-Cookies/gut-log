<template>
  <view class="record-page">
    <!-- 顶部标题 -->
    <view class="header">
      <text class="title">{{ isEdit ? '修改这一餐' : '记录这一餐' }}</text>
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
          :class="{ selected: form.food_ids.includes(food.id), deletable: deletingId === food.id }"
          @tap="onFoodTap(food)"
          @longpress="onFoodLongPress(food)"
        >
          <text>{{ food.name }}</text>
          <text v-if="deletingId === food.id" class="food-chip-del" @tap.stop="confirmDeleteFood(food)">✕</text>
        </view>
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

    <!-- [5] 吃后感觉（多选） -->
    <view class="section">
      <text class="label">吃后感觉 <text class="label-hint">可多选</text></text>
      <view class="feeling-group">
        <view
          v-for="item in FEELINGS"
          :key="item.value"
          class="feeling-card"
          :class="[`feeling-card--${item.group}`, { active: form.feelings.includes(item.value) }]"
          @tap="toggleFeeling(item.value)"
        >
          <text class="feeling-emoji">{{ item.emoji }}</text>
          <text class="feeling-text">{{ item.label }}</text>
        </view>
      </view>
    </view>

    <!-- [6] 感受描述（可选） -->
    <view class="section">
      <text class="label">感受描述 <text class="label-hint">选填</text></text>
      <textarea
        v-model="form.note"
        class="note-input"
        placeholder="详细描述一下吃完后的感受，如：饭后半小时开始胀气…"
        :maxlength="200"
        auto-height
      />
      <text class="note-count">{{ form.note.length }}/200</text>
    </view>

    <!-- [7] 食物图片（可选） -->
    <view class="section">
      <text class="label">食物图片 <text class="label-hint">选填</text></text>
      <view class="image-picker" @tap="pickImage">
        <view v-if="imagePreview" class="image-preview-wrap">
          <image class="image-preview" :src="imagePreview" mode="aspectFill" />
          <view class="image-remove" @tap.stop="removeImage">✕</view>
        </view>
        <view v-else class="image-placeholder">
          <text class="image-placeholder-icon">📷</text>
          <text class="image-placeholder-text">拍照或选择图片</text>
        </view>
      </view>
      <text v-if="uploading" class="upload-tip">上传中…</text>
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
import { getFoods, createFood, deleteFood, createMeal, updateMeal, getMealsByDate } from '../../api/index'
import type { Food } from '../../api/index'
import { BASE_URL } from '../../utils/request'

// ── 常量 ──────────────────────────────────────────────────────
const MEAL_TYPES = ['早餐', '早午餐', '午餐', '晚餐', '夜宵', '加餐'] as const
type MealType = typeof MEAL_TYPES[number]
const isMealType = (v: string): v is MealType => (MEAL_TYPES as readonly string[]).includes(v)
const AMOUNTS    = ['少', '正常', '多']
const SPEEDS     = ['慢', '正常', '快']
const FEELINGS   = [
  { value: '舒适',   label: '舒适',   emoji: '🙂', group: 'good' },
  { value: '正常',   label: '正常',   emoji: '😌', group: 'good' },
  { value: '微胀',   label: '微胀',   emoji: '😐', group: 'mild' },
  { value: '胀气',   label: '胀气',   emoji: '😣', group: 'mild' },
  { value: '反酸',   label: '反酸',   emoji: '🔥', group: 'mild' },
  { value: '烧心',   label: '烧心',   emoji: '😫', group: 'bad'  },
  { value: '恶心',   label: '恶心',   emoji: '🤢', group: 'bad'  },
  { value: '胃痛',   label: '胃痛',   emoji: '😖', group: 'bad'  },
  { value: '消化慢', label: '消化慢', emoji: '🐢', group: 'bad'  },
  { value: '腹泻',   label: '腹泻',   emoji: '💦', group: 'bad'  },
]

// ── 编辑模式 ──────────────────────────────────────────────────
const isEdit  = ref(false)
const editId  = ref<number | null>(null)

// ── 表单状态 ──────────────────────────────────────────────────
const form = reactive({
  meal_type:    '早餐',
  food_ids:     [] as number[],
  amount:       '正常',
  eating_speed: '正常',
  feelings:     [] as string[],   // 多选，至少选一项
  note:         '',               // 感受描述（可选）
})

// ── 食物列表 ──────────────────────────────────────────────────
const foodList = ref<Food[]>([])
const showCustomInput = ref(false)
const customFoodName  = ref('')
const deletingId      = ref<number | null>(null)  // 当前处于"待删除"状态的食物 id

onMounted(async () => {
  const params = Taro.getCurrentInstance().router?.params

  // 编辑模式：携带 id 参数时，从后端拉取原始记录回填
  if (params?.id) {
    const id = Number(params.id)
    isEdit.value  = true
    editId.value  = id

    // 先加载食物列表，再回填（需要 foodList 才能正确渲染已选项）
    await loadFoods()

    try {
      // 通过日期接口拿到当天记录，从中找到目标 id
      const date = params.date as string   // 首页跳转时带上 date
      const list  = await getMealsByDate(date)
      const record = list.find(r => r.id === id)
      if (record) {
        form.meal_type    = record.meal_type
        form.food_ids     = [...record.food_ids]
        form.amount       = record.amount
        form.eating_speed = record.eating_speed
        form.feelings     = record.feeling ? record.feeling.split('、') : []
        form.note         = record.note ?? ''
        if (record.image_url) {
          imagePreview.value = record.image_url
          imageUrl.value     = record.image_url
        }
      }
    } catch {
      Taro.showToast({ title: '加载记录失败', icon: 'none' })
    }
    return
  }

  // 新增模式：按餐别参数或时间推断
  if (params?.meal_type && isMealType(params.meal_type as string)) {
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
    foodList.value = await getFoods()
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

function onFoodTap(food: Food) {
  // 若当前处于删除模式，点击任意位置退出
  if (deletingId.value !== null) {
    deletingId.value = null
    return
  }
  const idx = form.food_ids.indexOf(food.id)
  if (idx === -1) form.food_ids.push(food.id)
  else form.food_ids.splice(idx, 1)
}

function onFoodLongPress(food: Food) {
  // 系统食物不允许删除
  if (food.is_system) return
  deletingId.value = food.id
}

async function confirmDeleteFood(food: Food) {
  deletingId.value = null
  // 从列表和已选中移除（乐观更新）
  foodList.value = foodList.value.filter(f => f.id !== food.id)
  form.food_ids = form.food_ids.filter(id => id !== food.id)
  // 负数 id 是离线临时食物，无需请求后端
  if (food.id < 0) return
  try {
    await deleteFood(food.id)
  } catch {
    // 删除失败时回滚
    foodList.value.push(food)
    Taro.showToast({ title: '删除失败，请重试', icon: 'none' })
  }
}

async function addCustomFood() {
  const name = customFoodName.value.trim()
  if (!name) return

  // 乐观更新：先用临时 id 立即显示在食物列表并选中，给用户即时回馈
  const tmpId = -(Date.now())
  foodList.value.push({ id: tmpId, name })
  form.food_ids.push(tmpId)
  customFoodName.value = ''
  showCustomInput.value = false

  // 后台同步到服务器，成功后用真实 id 替换临时 id
  try {
    const newFood = await createFood(name)
    // 后端只返回 id 时，用本地 name 补全
    if (!newFood.name) newFood.name = name

    const listIdx = foodList.value.findIndex(f => f.id === tmpId)
    if (listIdx !== -1) foodList.value[listIdx] = newFood
    const selIdx = form.food_ids.indexOf(tmpId)
    if (selIdx !== -1) form.food_ids[selIdx] = newFood.id
  } catch {
    // 离线场景：保留临时 id，提交时后端会忽略负数 id（可在 submit 里过滤）
  }
}

function toggleFeeling(value: string) {
  const idx = form.feelings.indexOf(value)
  if (idx === -1) form.feelings.push(value)
  else form.feelings.splice(idx, 1)
}

// ── 图片上传 ──────────────────────────────────────────────────
const imagePreview = ref('')   // 本地预览路径
const imageUrl     = ref('')   // 服务器返回的可访问 URL
const uploading    = ref(false)

async function pickImage() {
  try {
    const res = await Taro.chooseImage({ count: 1, sizeType: ['compressed'], sourceType: ['album', 'camera'] })
    const tempPath = res.tempFilePaths[0]
    imagePreview.value = tempPath
    imageUrl.value = ''
    uploading.value = true
    // 上传到后端
    const uploadRes = await Taro.uploadFile({
      url: BASE_URL + '/upload',
      filePath: tempPath,
      name: 'file',
    })
    const data = JSON.parse(uploadRes.data) as { url?: string; error?: string }
    if (data.url) {
      // BASE_URL 去掉末尾 /api，拼上相对路径
      imageUrl.value = BASE_URL.replace(/\/api$/, '') + data.url
    } else {
      Taro.showToast({ title: '图片上传失败', icon: 'none' })
      imagePreview.value = ''
    }
  } catch {
    // 用户取消或网络失败
    imagePreview.value = ''
    imageUrl.value = ''
  } finally {
    uploading.value = false
  }
}

function removeImage() {
  imagePreview.value = ''
  imageUrl.value = ''
}

// ── 提交 ──────────────────────────────────────────────────────
const canSubmit = computed(() => form.food_ids.length > 0)

async function submit() {
  if (!canSubmit.value) return
  try {
    const payload = {
      meal_type:    form.meal_type,
      food_ids:     form.food_ids.filter(id => id > 0),
      amount:       form.amount,
      eating_speed: form.eating_speed,
      dry_food:     false,
      feeling:      form.feelings.join('、') || '正常',
      note:         form.note.trim() || undefined,
      image_url:    imageUrl.value || undefined,
    }
    if (isEdit.value && editId.value !== null) {
      await updateMeal(editId.value, payload)
    } else {
      await createMeal(payload)
    }
    Taro.showToast({ title: '已保存 ~', icon: 'success', duration: 1200 })
    setTimeout(() => Taro.navigateBack(), 1300)
  } catch {
    Taro.showToast({ title: '保存失败，请重试', icon: 'none' })
  }
}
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

  &.deletable {
    border-color: #e05c5c;
    background: #fff5f5;
    color: #e05c5c;
  }

  &.custom {
    border-style: dashed;
    color: #aaa;
  }
}

.food-chip-del {
  margin-left: 8rpx;
  font-size: 22rpx;
  color: #e05c5c;
  font-weight: 700;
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
  flex-wrap: wrap;
  gap: 20rpx;
}

.feeling-card {
  width: fit-content;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10rpx;
  padding: 28rpx 18rpx;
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

// ── 感受描述文本框 ────────────────────────────────────────────
.note-input {
  width: 100%;
  min-height: 160rpx;
  padding: 24rpx;
  border: 2rpx solid #e8e8e8;
  border-radius: 16rpx;
  background: #fff;
  font-size: 28rpx;
  color: #333;
  line-height: 1.6;
  box-sizing: border-box;
}

.note-count {
  display: block;
  text-align: right;
  font-size: 22rpx;
  color: #ccc;
  margin-top: 8rpx;
}

// ── 图片选取 ──────────────────────────────────────────────────
.image-picker {
  width: 100%;
  border-radius: 16rpx;
  overflow: hidden;
}

.image-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16rpx;
  height: 240rpx;
  border: 2rpx dashed #d0d0d0;
  border-radius: 16rpx;
  background: #fafaf8;
}
.image-placeholder-icon { font-size: 56rpx; }
.image-placeholder-text { font-size: 26rpx; color: #bbb; }

.image-preview-wrap {
  position: relative;
  width: 100%;
  height: 360rpx;
}
.image-preview {
  width: 100%;
  height: 100%;
  border-radius: 16rpx;
  display: block;
}
.image-remove {
  position: absolute;
  top: 16rpx;
  right: 16rpx;
  width: 56rpx;
  height: 56rpx;
  border-radius: 50%;
  background: rgba(0,0,0,.5);
  color: #fff;
  font-size: 28rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.upload-tip {
  display: block;
  font-size: 24rpx;
  color: #aaa;
  margin-top: 12rpx;
}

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
