import Taro from '@tarojs/taro'

// ── 配置 ──────────────────────────────────────────────────────
export const BASE_URL = 'http://192.168.1.164:3000/api'
export const USER_ID  = 1   // TODO: 替换为真实登录态 user_id

// ── 类型 ──────────────────────────────────────────────────────
type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'

interface RequestOptions {
  url: string
  method?: Method
  data?: Record<string, unknown>
  /**
   * 静默模式：失败时不弹 Toast，由调用方自行处理错误提示。
   * 默认 false（即默认会弹 Toast）。
   */
  silent?: boolean
}

// ── 核心封装 ──────────────────────────────────────────────────
export async function request<T = unknown>(options: RequestOptions): Promise<T> {
  const { url, method = 'GET', data, silent = false } = options

  let res: Taro.request.SuccessCallbackResult<T>
  try {
    res = await Taro.request<T>({
      url: BASE_URL + url,
      method,
      data,
      header: { 'Content-Type': 'application/json' },
    })
  } catch (err: unknown) {
    // 网络层异常（无法连接等），catch 与业务错误路径完全分离
    if (!silent) Taro.showToast({ title: '网络异常，请稍后重试', icon: 'none' })
    return Promise.reject(err instanceof Error ? err : new Error(String(err)))
  }

  // 小程序 statusCode 2xx 视为成功
  const code = res.statusCode
  if (code >= 200 && code < 300) {
    return res.data
  }

  // 业务层错误：只在这里 toast 一次，不会再进 catch 重复提示
  const msg = (res.data as Record<string, unknown> | null)?.['message'] as string
    || `请求错误（${code}）`
  if (!silent) Taro.showToast({ title: msg, icon: 'none' })
  return Promise.reject(new Error(msg))
}

// ── 快捷方法 ──────────────────────────────────────────────────
export const get = <T = unknown>(
  url: string,
  silent = false,
) => request<T>({ url, method: 'GET', silent })

export const post = <T = unknown>(
  url: string,
  data?: Record<string, unknown>,
  silent = false,
) => request<T>({ url, method: 'POST', data, silent })

export const del = <T = unknown>(
  url: string,
  silent = false,
) => request<T>({ url, method: 'DELETE', silent })

export const put = <T = unknown>(
  url: string,
  data?: Record<string, unknown>,
  silent = false,
) => request<T>({ url, method: 'PUT', data, silent })
