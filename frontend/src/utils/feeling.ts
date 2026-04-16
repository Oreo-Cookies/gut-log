/** 感受值 → Emoji */
export const FEELING_EMOJI: Record<string, string> = {
  正常: '🙂',
  微胀: '😐',
  胀:   '😣',
  反酸: '🔥',
}

/** 感受值 → CSS 类名（ok / mild / bad） */
export function feelingClass(feeling: string): 'ok' | 'mild' | 'bad' {
  if (feeling === '正常') return 'ok'
  if (feeling === '微胀') return 'mild'
  return 'bad'
}

/** 感受值 → Emoji 字符串（未知感受返回空字符串） */
export function feelingEmoji(feeling: string): string {
  return FEELING_EMOJI[feeling] ?? ''
}
