import { navigate } from '../lib/router.js'
import { initialOf } from '../lib/format.js'

// 站内链接：保留 href（可以长按/新标签打开），点击时走站内跳转
export function Link({ to, children, ...rest }) {
  const onClick = (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    navigate(to)
  }
  return (
    <a href={'#' + to} onClick={onClick} {...rest}>
      {children}
    </a>
  )
}

export function Avatar({ nickname, color, size = 30 }) {
  return (
    <span
      aria-hidden="true"
      className="avatar"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.45), background: color || '#B07A57' }}
    >
      {initialOf(nickname)}
    </span>
  )
}

export function Brand() {
  return (
    <div className="brand">
      <span className="brand-seal" aria-hidden="true">
        隅
      </span>
      <span className="brand-name">一隅</span>
      <span className="brand-en">Corner</span>
    </div>
  )
}

export function Spinner({ label = '加载中…' }) {
  return (
    <div className="state" role="status">
      <span className="spinner" aria-hidden="true" />
      {label}
    </div>
  )
}
