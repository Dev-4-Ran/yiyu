import { useEffect, useState } from 'react'
import { useSession } from '../lib/session.jsx'
import { fetchFavoritePosts, fetchUserPosts } from '../lib/api.js'
import { toast } from '../lib/router.js'
import { NICKNAME_MAX } from '../lib/constants.js'
import { Avatar, Brand, Link, Spinner } from '../components/common.jsx'
import Masonry from '../components/Masonry.jsx'
import BottomNav from '../components/BottomNav.jsx'

export default function Me() {
  const { user, profile, ready, requireProfile, rename } = useSession()
  const [tab, setTab] = useState('mine')
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(false)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('')

  useEffect(() => {
    if (!user || !profile) return
    let alive = true
    setLoading(true)
    const fetcher = tab === 'mine' ? fetchUserPosts : fetchFavoritePosts
    fetcher(user.id)
      .then((list) => alive && setPosts(list))
      .catch((err) => {
        console.error(err)
        if (alive) toast('加载失败，请重试')
      })
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [tab, user, profile])

  async function saveName(e) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    try {
      await rename(trimmed)
      setEditing(false)
      toast('昵称已更新')
    } catch (err) {
      console.error(err)
      toast('保存失败，请重试')
    }
  }

  return (
    <div className="page page-me">
      <header className="home-header">
        <div className="container home-header-row">
          <Link to="/" aria-label="回到首页">
            <Brand />
          </Link>
        </div>
      </header>

      <main className="container">
        {!ready ? (
          <Spinner />
        ) : !profile ? (
          <div className="state empty">
            <p>你还没有身份。起个昵称，就能发帖、收藏和评论。</p>
            <button className="btn btn-primary" onClick={() => requireProfile()}>
              起个昵称
            </button>
          </div>
        ) : (
          <>
            <section className="profile-card">
              <Avatar nickname={profile.nickname} color={profile.avatar_color} size={56} />
              {editing ? (
                <form className="rename" onSubmit={saveName}>
                  <label htmlFor="rename" className="sr-only">
                    新昵称
                  </label>
                  <input
                    id="rename"
                    className="text-input"
                    value={name}
                    maxLength={NICKNAME_MAX}
                    autoFocus
                    onChange={(e) => setName(e.target.value)}
                  />
                  <button type="submit" className="btn btn-primary btn-small">
                    保存
                  </button>
                  <button type="button" className="btn btn-text" onClick={() => setEditing(false)}>
                    取消
                  </button>
                </form>
              ) : (
                <div className="profile-name-row">
                  <span className="profile-name">{profile.nickname}</span>
                  <button
                    className="link-btn"
                    onClick={() => {
                      setName(profile.nickname)
                      setEditing(true)
                    }}
                  >
                    改昵称
                  </button>
                </div>
              )}
              <p className="muted small">
                你的身份保存在这个浏览器里。清除浏览器数据、换设备或用无痕模式，会变成一个新身份。
              </p>
            </section>

            <div className="tabs" role="tablist" aria-label="我的内容">
              <button role="tab" aria-selected={tab === 'mine'} className={'tab' + (tab === 'mine' ? ' active' : '')} onClick={() => setTab('mine')}>
                我发的
              </button>
              <button role="tab" aria-selected={tab === 'fav'} className={'tab' + (tab === 'fav' ? ' active' : '')} onClick={() => setTab('fav')}>
                我收藏的
              </button>
            </div>

            <div className="feed">
              {loading ? (
                <Spinner />
              ) : posts.length === 0 ? (
                <div className="state empty">
                  <p>{tab === 'mine' ? '还没有分享过角落' : '还没有收藏'}</p>
                  {tab === 'mine' && (
                    <Link to="/new" className="btn btn-primary">
                      分享我的一隅
                    </Link>
                  )}
                </div>
              ) : (
                <Masonry posts={posts} />
              )}
            </div>
          </>
        )}
      </main>

      <BottomNav current="me" />
    </div>
  )
}
