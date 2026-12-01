import { useEffect, useRef, useState } from 'react'
import {
  addComment,
  deleteComment,
  deletePost,
  fetchComments,
  fetchMyReactions,
  fetchPost,
  setFavorited,
  setLiked,
} from '../lib/api.js'
import { imageUrl } from '../lib/supabase.js'
import { useSession } from '../lib/session.jsx'
import { emitFeedRefresh, goBack, navigate, toast } from '../lib/router.js'
import { formatCount, formatTime } from '../lib/format.js'
import { COMMENT_MAX } from '../lib/constants.js'
import { Avatar, Spinner } from '../components/common.jsx'
import { BackIcon, CloseIcon, CommentIcon, HeartIcon, ShareIcon, StarIcon, TrashIcon } from '../components/Icons.jsx'

export default function PostDetail({ id }) {
  const { user, profile, ready, requireProfile } = useSession()
  const [post, setPost] = useState(null)
  const [status, setStatus] = useState('loading') // loading | ok | missing | error
  const [comments, setComments] = useState([])
  const [liked, setLikedState] = useState(false)
  const [favorited, setFavState] = useState(false)
  const [counts, setCounts] = useState({ like: 0, favorite: 0 })
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let alive = true
    setStatus('loading')
    Promise.all([fetchPost(id), fetchComments(id)])
      .then(([p, c]) => {
        if (!alive) return
        if (!p) return setStatus('missing')
        setPost(p)
        setComments(c)
        setCounts({ like: p.like_count, favorite: p.favorite_count })
        setStatus('ok')
      })
      .catch((err) => {
        console.error(err)
        if (alive) setStatus('error')
      })
    return () => {
      alive = false
    }
  }, [id])

  // 我有没有点过赞 / 收藏过
  // （如果用户已经在这页点过了，就以本地状态为准，避免查询结果晚到把刚点的赞覆盖掉）
  const touched = useRef(false)
  useEffect(() => {
    if (!ready || !user) return
    let alive = true
    fetchMyReactions(id, user.id)
      .then((r) => {
        if (!alive || touched.current) return
        setLikedState(r.liked)
        setFavState(r.favorited)
      })
      .catch(console.error)
    return () => {
      alive = false
    }
  }, [id, user, ready])

  async function toggleLike() {
    const s = await requireProfile()
    if (!s) return
    touched.current = true
    const next = !liked
    setLikedState(next)
    setCounts((c) => ({ ...c, like: c.like + (next ? 1 : -1) }))
    try {
      await setLiked(id, s.user.id, next)
    } catch (err) {
      console.error(err)
      setLikedState(!next)
      setCounts((c) => ({ ...c, like: c.like + (next ? -1 : 1) }))
      toast('操作失败，请重试')
    }
  }

  async function toggleFavorite() {
    const s = await requireProfile()
    if (!s) return
    touched.current = true
    const next = !favorited
    setFavState(next)
    setCounts((c) => ({ ...c, favorite: c.favorite + (next ? 1 : -1) }))
    try {
      await setFavorited(id, s.user.id, next)
      toast(next ? '已收藏，可以在「我的」里找到' : '已取消收藏')
    } catch (err) {
      console.error(err)
      setFavState(!next)
      setCounts((c) => ({ ...c, favorite: c.favorite + (next ? -1 : 1) }))
      toast('操作失败，请重试')
    }
  }

  async function share() {
    const url = window.location.href
    try {
      if (navigator.share) {
        await navigator.share({ title: post.title, text: `「${post.title}」— 一隅 Corner`, url })
      } else {
        await navigator.clipboard.writeText(url)
        toast('链接已复制')
      }
    } catch {
      // 用户取消分享，不用处理
    }
  }

  async function removePost() {
    if (!window.confirm('确定删除这篇帖子吗？照片和评论会一起删除，无法恢复。')) return
    setBusy(true)
    try {
      await deletePost(post)
      emitFeedRefresh()
      toast('已删除')
      navigate('/', { replace: true })
    } catch (err) {
      console.error(err)
      toast('删除失败，请重试')
      setBusy(false)
    }
  }

  if (status !== 'ok') {
    return (
      <div className="page page-detail">
        <TopBar />
        {status === 'loading' && <Spinner />}
        {status === 'missing' && <div className="state">这篇帖子不见了，可能已经被作者删除</div>}
        {status === 'error' && <div className="state">加载失败，请检查网络后刷新页面</div>}
      </div>
    )
  }

  const isMine = user && user.id === post.author_id

  return (
    <div className="page page-detail">
      <TopBar>
        <Avatar nickname={post.author_nickname} color={post.author_color} size={32} />
        <span className="topbar-name ellipsis">{post.author_nickname}</span>
        {isMine && (
          <button className="icon-btn" aria-label="删除这篇帖子" onClick={removePost} disabled={busy}>
            <TrashIcon size={21} />
          </button>
        )}
        <button className="icon-btn" aria-label="分享" onClick={share}>
          <ShareIcon size={21} />
        </button>
      </TopBar>

      <main className="detail-main">
        <Carousel images={post.images} title={post.title} aspect={post.cover_aspect} />

        <article className="detail-article">
          <h1 className="detail-title">{post.title}</h1>
          {post.body && <div className="detail-body">{post.body}</div>}
          {post.tags.length > 0 && (
            <div className="tag-row">
              {post.tags.map((t) => (
                <span key={t} className="tag">
                  #{t}
                </span>
              ))}
            </div>
          )}
          <p className="muted small">{formatTime(post.created_at)}</p>
        </article>

        <Comments
          post={post}
          comments={comments}
          setComments={setComments}
          me={user && profile ? user : null}
          counts={counts}
          liked={liked}
          favorited={favorited}
          onLike={toggleLike}
          onFavorite={toggleFavorite}
          requireProfile={requireProfile}
        />
      </main>
    </div>
  )
}

function TopBar({ children }) {
  return (
    <header className="topbar">
      <button className="icon-btn" aria-label="返回" onClick={goBack}>
        <BackIcon />
      </button>
      {children}
    </header>
  )
}

function Carousel({ images, title, aspect }) {
  const [index, setIndex] = useState(0)
  const track = useRef(null)
  const onScroll = () => {
    const el = track.current
    if (el) setIndex(Math.round(el.scrollLeft / el.clientWidth))
  }
  const go = (i) => {
    const el = track.current
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' })
  }
  // 按封面比例定高度，限制在 3:4 到 4:3 之间
  const ratio = Math.min(1.33, Math.max(0.75, aspect || 1))
  return (
    <div className="carousel" style={{ aspectRatio: `1 / ${ratio}` }}>
      <div className="carousel-track" ref={track} onScroll={onScroll}>
        {images.map((path, i) => (
          <img
            key={path}
            src={imageUrl(path)}
            alt={images.length > 1 ? `${title}（第 ${i + 1} 张）` : title}
            loading={i === 0 ? 'eager' : 'lazy'}
          />
        ))}
      </div>
      {images.length > 1 && (
        <>
          <span className="carousel-count">
            {index + 1} / {images.length}
          </span>
          <div className="carousel-dots">
            {images.map((_, i) => (
              <button
                key={i}
                className={'dot' + (i === index ? ' active' : '')}
                aria-label={`第 ${i + 1} 张`}
                onClick={() => go(i)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function Comments({ post, comments, setComments, me, counts, liked, favorited, onLike, onFavorite, requireProfile }) {
  const [text, setText] = useState('')
  const [replyTo, setReplyTo] = useState(null) // 要回复的评论
  const [sending, setSending] = useState(false)
  const inputRef = useRef(null)

  const top = comments.filter((c) => !c.parent_id)
  const repliesOf = (cid) => comments.filter((c) => c.parent_id === cid)

  function startReply(c) {
    setReplyTo(c)
    if (inputRef.current) inputRef.current.focus()
  }

  async function send(e) {
    e.preventDefault()
    const body = text.trim()
    if (!body || sending) return
    const s = await requireProfile()
    if (!s) return
    setSending(true)
    try {
      // 回复统一挂在第一层评论下面；回复别人的回复时，在开头写上「回复 某某：」
      const parentId = replyTo ? replyTo.parent_id || replyTo.id : null
      const finalBody = replyTo && replyTo.parent_id ? `回复 ${replyTo.author.nickname}：${body}` : body
      const c = await addComment({ postId: post.id, userId: s.user.id, body: finalBody, parentId })
      setComments((list) => list.concat(c))
      setText('')
      setReplyTo(null)
    } catch (err) {
      console.error(err)
      toast('评论没发出去，请重试')
    } finally {
      setSending(false)
    }
  }

  async function remove(c) {
    if (!window.confirm('删除这条评论？')) return
    try {
      await deleteComment(c.id)
      setComments((list) => list.filter((x) => x.id !== c.id && x.parent_id !== c.id))
    } catch (err) {
      console.error(err)
      toast('删除失败，请重试')
    }
  }

  const renderComment = (c, small) => (
    <div key={c.id} className={small ? 'reply' : 'comment'}>
      <Avatar nickname={c.author && c.author.nickname} color={c.author && c.author.avatar_color} size={small ? 22 : 30} />
      <div className="comment-main">
        <p className="comment-name">
          {c.author ? c.author.nickname : '已注销'}
          {c.author_id === post.author_id && <span className="badge">作者</span>}
        </p>
        <p className="comment-body">{c.body}</p>
        <p className="comment-meta">
          {formatTime(c.created_at)}
          <button className="link-btn" onClick={() => startReply(c)}>
            回复
          </button>
          {me && me.id === c.author_id && (
            <button className="link-btn" onClick={() => remove(c)}>
              删除
            </button>
          )}
        </p>
        {!small && repliesOf(c.id).length > 0 && (
          <div className="replies">{repliesOf(c.id).map((r) => renderComment(r, true))}</div>
        )}
      </div>
    </div>
  )

  return (
    <>
      <section className="comments" aria-label="评论">
        <h2 className="comments-title">共 {comments.length} 条评论</h2>
        {comments.length === 0 && <p className="muted">还没有评论，来说第一句吧</p>}
        {top.map((c) => renderComment(c, false))}
      </section>

      <form className="action-bar" onSubmit={send}>
        <div className="action-input-wrap">
          {replyTo && (
            <span className="replying">
              回复 {replyTo.author ? replyTo.author.nickname : ''}
              <button type="button" className="icon-btn tiny" aria-label="取消回复" onClick={() => setReplyTo(null)}>
                <CloseIcon size={14} />
              </button>
            </span>
          )}
          <label htmlFor="comment-input" className="sr-only">
            写评论
          </label>
          <input
            id="comment-input"
            ref={inputRef}
            className="action-input"
            placeholder="说点什么……"
            value={text}
            maxLength={COMMENT_MAX}
            enterKeyHint="send"
            onChange={(e) => setText(e.target.value)}
          />
        </div>
        {text.trim() ? (
          <button type="submit" className="btn btn-primary btn-small" disabled={sending}>
            {sending ? '发送中' : '发送'}
          </button>
        ) : (
          <>
            <button
              type="button"
              className={'action-btn' + (liked ? ' liked' : '')}
              aria-label="点赞"
              aria-pressed={liked}
              onClick={onLike}
            >
              <HeartIcon filled={liked} />
              {formatCount(counts.like)}
            </button>
            <button
              type="button"
              className={'action-btn' + (favorited ? ' favorited' : '')}
              aria-label="收藏"
              aria-pressed={favorited}
              onClick={onFavorite}
            >
              <StarIcon filled={favorited} />
              {formatCount(counts.favorite)}
            </button>
            <button type="button" className="action-btn" aria-label="评论" onClick={() => inputRef.current && inputRef.current.focus()}>
              <CommentIcon />
              {formatCount(comments.length)}
            </button>
          </>
        )}
      </form>
    </>
  )
}
