import { get, post, put, del, USER_ID } from '../utils/request'

// ── 类型 ──────────────────────────────────────────────────────
export interface Food {
  id: number
  name: string
  is_system?: number
}

export interface MealRecord {
  id: number
  meal_type: string
  meal_time: string
  food_ids: number[]
  amount: string
  eating_speed: string
  /** 后端存储为 0/1，前端创建时传 boolean */
  dry_food: number | boolean
  feeling: string
  /** 吃后感受文字描述（可选） */
  note?: string
  /** 食物图片 URL（可选） */
  image_url?: string
  _food_names?: string[]
}

export interface CreateMealPayload {
  meal_type: string
  food_ids: number[]
  amount: string
  eating_speed: string
  dry_food: boolean
  feeling: string
  meal_time?: string
  hunger_level?: string
  /** 吃后感受文字描述（可选） */
  note?: string
  /** 食物图片 URL（可选） */
  image_url?: string
}

export interface RiskFactor {
  tag: string
  count: number
  discomfortCount: number
  rate: number
}

export interface AnalysisData {
  ready: boolean
  message?: string
  total_records: number
  safe_tags: string[]
  high_risk: RiskFactor[]
  mid_risk: RiskFactor[]
  combos: string[]
  suggestions: string[]
}

// ── 食物 ──────────────────────────────────────────────────────
/** 获取当前用户的食物列表（静默：失败不弹 Toast，页面有离线兜底） */
export const getFoods = () =>
  get<Food[]>(`/foods?user_id=${USER_ID}`, true)

/** 新增自定义食物 */
export const createFood = (name: string) =>
  post<Food>('/foods', { user_id: USER_ID, name } as Record<string, unknown>)

/** 删除自定义食物（系统食物不可删） */
export const deleteFood = (id: number) =>
  del(`/foods/${id}?user_id=${USER_ID}`)

// ── 餐食记录 ──────────────────────────────────────────────────
/** 获取指定日期的餐食记录（静默：失败时页面保留空状态） */
export const getMealsByDate = (date: string) =>
  get<MealRecord[]>(`/meals?user_id=${USER_ID}&date=${date}`, true)

/** 获取最近 N 条餐食记录（静默：调用方按需处理错误） */
export const getRecentMeals = (limit = 60) =>
  get<MealRecord[]>(`/meals/recent?user_id=${USER_ID}&limit=${limit}`, true)

/** 新增餐食记录 */
export const createMeal = (payload: CreateMealPayload) =>
  post<MealRecord>('/meals', {
    user_id:      USER_ID,
    meal_time:    new Date().toISOString(),
    hunger_level: '一般',
    ...payload,
  } as Record<string, unknown>)

/** 更新餐食记录 */
export const updateMeal = (id: number, payload: Partial<CreateMealPayload>) =>
  put<MealRecord>(`/meals/${id}`, {
    user_id: USER_ID,
    ...payload,
  } as Record<string, unknown>)

/** 删除餐食记录 */
export const deleteMeal = (id: number) =>
  del(`/meals/${id}`)

// ── 分析 ──────────────────────────────────────────────────────
/** 获取饮食分析结果（静默：调用方自行处理空状态） */
export const getAnalysis = () =>
  get<AnalysisData>(`/analysis?user_id=${USER_ID}`, true)
