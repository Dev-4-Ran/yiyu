export function formatTime(iso) {
  const t = new Date(iso)
  const diff = (Date.now() - t.getTime()) / 1000
  if (diff < 60) return '刚刚'
  if (diff < 3600) return `${Math.floor(diff / 60)} 分钟前`
  if (diff < 86400) return `${Math.floor(diff / 3600)} 小时前`
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)} 天前`
  const sameYear = t.getFullYear() === new Date().getFullYear()
  return sameYear
    ? `${t.getMonth() + 1}月${t.getDate()}日`
    : `${t.getFullYear()}年${t.getMonth() + 1}月${t.getDate()}日`
}

export function formatCount(n) {
  if (!n) return '0'
  if (n >= 10000) return `${(n / 10000).toFixed(1).replace(/\.0$/, '')}万`
  return String(n)
}

// 头像上显示的字：昵称第一个字
export function initialOf(nickname) {
  return (nickname || '?').trim().slice(0, 1) || '?'
}
