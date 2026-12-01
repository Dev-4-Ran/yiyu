import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchFeed } from '../lib/api.js'
import { TAGS } from '../lib/constants.js'
import { Brand, Link, Spinner } from '../components/common.jsx'
import { PlusIcon } from '../components/Icons.jsx'
import Masonry from '../components/Masonry.jsx'
import BottomNav from '../components/BottomNav.jsx'

const SORTS = [
  { id: 'hot', label: '推荐' },
  { id: 'latest', label: '最新' },
]

export default function Home({ active }) {
  const [sort, setSort] = useState('hot')
  const [tag, setTag] = useState(null)
  const [posts, setPosts] = useState([])
  const [page, setPage] = useState(0)
  const [hasMore, setHasMore] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [version, setVersion] = useState(0)
  const requestId = useRef(0)
  const sentinel = useRef(null)

  // 加载第 p 页；reset 为 true 时清空重来
  const load = useCallback(
    async (p, reset) => {
      const id = ++requestId.current
      setLoading(true)
      setError(null)
      if (reset) {
        setPosts([])
        setHasMore(true)
      }
      try {
        const res = await fetchFeed({ sort, tag, page: p })
        if (id !== requestId.current) return // 已经有更新的请求了，丢弃这次结果
        setPosts((prev) => {
          const base = reset ? [] : prev
          const seen = new Set(base.map((x) => x.id))
          return base.concat(res.posts.filter((x) => !seen.has(x.id)))
        })
        setPage(p)
        setHasMore(res.hasMore)
      } catch (err) {
        console.error(err)
        if (id === requestId.current) setError('加载失败，请检查网络后重试')
      } finally {
        if (id === requestId.current) setLoading(false)
      }
    },
    [sort, tag],
  )

  // 换排序 / 换标签 / 需要刷新时，从第一页重新加载
  useEffect(() => {
    load(0, true)
  }, [load, version])

  const loadMore = useCallback(() => load(page + 1, false), [load, page])
  const retry = () => (posts.length ? loadMore() : load(0, true))

  // 滚到底部自动加载下一页
  useEffect(() => {
    if (!active || !hasMore || loading || error || posts.length === 0 || !sentinel.current) return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) loadMore()
      },
      { rootMargin: '600px' },
    )
    io.observe(sentinel.current)
    return () => io.disconnect()
  }, [active, hasMore, loading, error, posts.length, loadMore])

  // 发帖、删帖后刷新
  useEffect(() => {
    const refresh = () => setVersion((v) => v + 1)
    window.addEventListener('feed:refresh', refresh)
    return () => window.removeEventListener('feed:refresh', refresh)
  }, [])

  return (
    <div className="page page-home">
      <header className="home-header">
        <div className="container home-header-row">
          <Brand />
          <div className="desktop-only header-actions">
            <Link to="/me" className="btn btn-ghost">
              我的
            </Link>
            <Link to="/new" className="btn btn-primary">
              <PlusIcon size={18} />
              分享我的一隅
            </Link>
          </div>
        </div>
        <p className="container slogan">斯是小室，亦有清欢</p>
        <div className="container tabs" role="tablist" aria-label="排序">
          {SORTS.map((s) => (
            <button
              key={s.id}
              role="tab"
              aria-selected={sort === s.id}
              className={'tab' + (sort === s.id ? ' active' : '')}
              onClick={() => setSort(s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>
      </header>

      <div className="container chips" role="group" aria-label="按风格筛选">
        <button className={'chip' + (tag === null ? ' active' : '')} aria-pressed={tag === null} onClick={() => setTag(null)}>
          全部
        </button>
        {TAGS.map((t) => (
          <button key={t} className={'chip' + (tag === t ? ' active' : '')} aria-pressed={tag === t} onClick={() => setTag(t)}>
            {t}
          </button>
        ))}
      </div>

      <main className="container feed">
        <Masonry posts={posts} />
        {loading && <Spinner />}
        {error && (
          <div className="state">
            {error}
            <button className="btn btn-ghost" onClick={retry}>
              重试
            </button>
          </div>
        )}
        {!loading && !error && posts.length === 0 && (
          <div className="state empty">
            <p>{tag ? `还没有人分享「${tag}」风格的角落` : '这里还空空的'}</p>
            <Link to="/new" className="btn btn-primary">
              来当第一个
            </Link>
          </div>
        )}
        {!loading && !error && !hasMore && posts.length > 0 && <p className="state end">· 已经到底啦 ·</p>}
        <div ref={sentinel} aria-hidden="true" />
      </main>

      <BottomNav current="home" />
    </div>
  )
}
