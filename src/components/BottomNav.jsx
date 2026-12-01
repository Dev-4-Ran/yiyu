import { Link } from './common.jsx'
import { HomeIcon, PlusIcon, UserIcon } from './Icons.jsx'

// 手机底部导航（宽屏时隐藏，入口在顶部）
export default function BottomNav({ current }) {
  return (
    <nav className="bottom-nav" aria-label="主导航">
      <Link to="/" className={'nav-item' + (current === 'home' ? ' active' : '')} aria-current={current === 'home' ? 'page' : undefined}>
        <HomeIcon />
        首页
      </Link>
      <Link to="/new" className="nav-add" aria-label="分享我的一隅">
        <PlusIcon />
      </Link>
      <Link to="/me" className={'nav-item' + (current === 'me' ? ' active' : '')} aria-current={current === 'me' ? 'page' : undefined}>
        <UserIcon />
        我的
      </Link>
    </nav>
  )
}
