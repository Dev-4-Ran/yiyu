import { useEffect, useState } from 'react'

// 极简的 hash 路由：#/、#/post/12、#/new、#/me
// 用 hash 的好处是部署到任何静态托管都不用配置重写规则。

let homeScrollY = 0

if (typeof history !== 'undefined' && 'scrollRestoration' in history) {
  history.scrollRestoration = 'manual'
}

export function parseRoute(hash) {
  const path = (hash || '').replace(/^#/, '') || '/'
  const m = path.match(/^\/post\/(\d+)$/)
  if (m) return { name: 'post', id: Number(m[1]), key: path }
  if (path === '/new') return { name: 'new', key: path }
  if (path === '/me') return { name: 'me', key: path }
  return { name: 'home', key: '/' }
}

function emit() {
  window.dispatchEvent(new Event('routechange'))
}

function rememberHomeScroll() {
  if (parseRoute(window.location.hash).name === 'home') homeScrollY = window.scrollY
}

export function navigate(to, { replace = false } = {}) {
  rememberHomeScroll()
  const url = '#' + to
  if (replace) history.replaceState({ inApp: true }, '', url)
  else history.pushState({ inApp: true }, '', url)
  emit()
}

// 返回：如果是站内跳过来的就后退，否则（比如直接打开分享链接）回首页
export function goBack() {
  if (history.state && history.state.inApp) history.back()
  else navigate('/', { replace: true })
}

export function getHomeScroll() {
  return homeScrollY
}

export function useRoute() {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash))
  useEffect(() => {
    const update = () => setRoute(parseRoute(window.location.hash))
    window.addEventListener('routechange', update)
    window.addEventListener('popstate', update)
    window.addEventListener('hashchange', update)
    return () => {
      window.removeEventListener('routechange', update)
      window.removeEventListener('popstate', update)
      window.removeEventListener('hashchange', update)
    }
  }, [])
  return route
}

// 页面间的小广播：发帖/删帖后刷新首页，显示提示
export function emitFeedRefresh() {
  window.dispatchEvent(new Event('feed:refresh'))
}

export function toast(message) {
  window.dispatchEvent(new CustomEvent('toast', { detail: message }))
}
