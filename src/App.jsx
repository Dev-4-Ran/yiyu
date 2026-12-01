import { useLayoutEffect } from 'react'
import { isConfigured } from './lib/supabase.js'
import { SessionProvider } from './lib/session.jsx'
import { getHomeScroll, useRoute } from './lib/router.js'
import Home from './pages/Home.jsx'
import PostDetail from './pages/PostDetail.jsx'
import Compose from './pages/Compose.jsx'
import Me from './pages/Me.jsx'
import Toast from './components/Toast.jsx'
import { Brand } from './components/common.jsx'

export default function App() {
  if (!isConfigured) return <SetupNotice />
  return (
    <SessionProvider>
      <Shell />
    </SessionProvider>
  )
}

function Shell() {
  const route = useRoute()
  const onHome = route.name === 'home'

  // 首页一直挂着（只是隐藏），这样从帖子返回时列表和滚动位置都还在
  useLayoutEffect(() => {
    window.scrollTo(0, onHome ? getHomeScroll() : 0)
  }, [route.key, onHome])

  return (
    <>
      <div hidden={!onHome}>
        <Home active={onHome} />
      </div>
      {route.name === 'post' && <PostDetail key={route.id} id={route.id} />}
      {route.name === 'new' && <Compose />}
      {route.name === 'me' && <Me />}
      <Toast />
    </>
  )
}

function SetupNotice() {
  return (
    <div className="container setup">
      <Brand />
      <h1>还差一步：连接 Supabase</h1>
      <p>
        把项目里的 <code>.env.example</code> 复制成 <code>.env</code>，填入 Supabase 的 URL 和 anon key，然后重新运行{' '}
        <code>npm run dev</code>。部署到 Vercel 时，在项目的 Environment Variables 里填同样两项。详见 README。
      </p>
    </div>
  )
}
