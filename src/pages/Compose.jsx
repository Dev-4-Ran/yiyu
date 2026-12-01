import { useEffect, useRef, useState } from 'react'
import { createPost } from '../lib/api.js'
import { useSession } from '../lib/session.jsx'
import { emitFeedRefresh, goBack, navigate, toast } from '../lib/router.js'
import { BODY_MAX, MAX_IMAGES, MAX_TAGS, STARTERS, TAGS, TITLE_MAX } from '../lib/constants.js'
import { CloseIcon, PlusIcon } from '../components/Icons.jsx'

export default function Compose() {
  const { requireProfile } = useSession()
  const [photos, setPhotos] = useState([]) // { file, url }
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [tags, setTags] = useState([])
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const fileInput = useRef(null)
  const photosRef = useRef(photos)
  photosRef.current = photos

  // 离开页面时释放预览图占用的内存
  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.url)), [])

  const publishing = Boolean(progress)
  const canPublish = photos.length > 0 && title.trim().length > 0 && !publishing

  function addFiles(e) {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name))
    e.target.value = ''
    const room = MAX_IMAGES - photos.length
    if (files.length > room) toast(`最多 ${MAX_IMAGES} 张照片`)
    const added = files.slice(0, room).map((file) => ({ file, url: URL.createObjectURL(file) }))
    setPhotos((list) => list.concat(added))
  }

  function removePhoto(i) {
    setPhotos((list) => {
      URL.revokeObjectURL(list[i].url)
      return list.filter((_, j) => j !== i)
    })
  }

  function addStarter(text) {
    setBody((b) => (b ? b.replace(/\s*$/, '') + '\n' + text : text))
  }

  function toggleTag(t) {
    setTags((list) => {
      if (list.includes(t)) return list.filter((x) => x !== t)
      if (list.length >= MAX_TAGS) {
        toast(`最多选 ${MAX_TAGS} 个风格`)
        return list
      }
      return list.concat(t)
    })
  }

  function cancel() {
    const dirty = photos.length || title.trim() || body.trim()
    if (dirty && !window.confirm('还没发布，确定离开吗？写的内容不会保存。')) return
    goBack()
  }

  async function publish() {
    if (!canPublish) return
    setError('')
    const s = await requireProfile()
    if (!s) return
    setProgress('准备中…')
    try {
      const id = await createPost({
        userId: s.user.id,
        title,
        body,
        tags,
        files: photos.map((p) => p.file),
        onProgress: setProgress,
      })
      emitFeedRefresh()
      toast('发布成功')
      navigate(`/post/${id}`, { replace: true })
    } catch (err) {
      console.error(err)
      setError(err && err.message && err.message.startsWith('无法读取') ? err.message : '发布失败，请检查网络后重试')
      setProgress('')
    }
  }

  return (
    <div className="page page-compose">
      <header className="topbar compose-bar">
        <button className="btn btn-text" onClick={cancel} disabled={publishing}>
          取消
        </button>
        <h1 className="compose-title">分享你的一隅</h1>
        <button className="btn btn-primary btn-small" onClick={publish} disabled={!canPublish}>
          {publishing ? '发布中' : '发布'}
        </button>
      </header>

      <main className="compose-main">
        {progress && (
          <p className="notice" role="status">
            {progress}
          </p>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className="photo-grid">
          {photos.map((p, i) => (
            <div key={p.url} className="photo-cell">
              <img src={p.url} alt={`已选照片 ${i + 1}`} />
              {i === 0 && <span className="cover-badge">封面</span>}
              <button className="photo-remove" aria-label={`移除第 ${i + 1} 张`} onClick={() => removePhoto(i)} disabled={publishing}>
                <CloseIcon size={14} />
              </button>
            </div>
          ))}
          {photos.length < MAX_IMAGES && (
            <button className="photo-add" onClick={() => fileInput.current && fileInput.current.click()} disabled={publishing}>
              <PlusIcon size={24} />
              添加照片
              <span className="small">
                {photos.length} / {MAX_IMAGES}
              </span>
            </button>
          )}
          <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={addFiles} />
        </div>

        <div className="field">
          <label htmlFor="post-title" className="field-label">
            标题
          </label>
          <input
            id="post-title"
            className="title-input"
            placeholder="给这个角落起个名字"
            value={title}
            maxLength={TITLE_MAX}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="post-body" className="field-label">
            正文
          </label>
          <textarea
            id="post-body"
            className="body-input"
            placeholder="说说这个角落：它的设计理念、你最得意的小巧思、背后的小故事……"
            value={body}
            maxLength={BODY_MAX}
            onChange={(e) => setBody(e.target.value)}
          />
          <p className="field-label">不知从何写起？点一个开头</p>
          <div className="chip-wrap">
            {STARTERS.map((s) => (
              <button key={s} type="button" className="starter" onClick={() => addStarter(s)}>
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <p className="field-label">选择风格（最多 {MAX_TAGS} 个）</p>
          <div className="chip-wrap">
            {TAGS.map((t) => (
              <button
                key={t}
                type="button"
                className={'chip' + (tags.includes(t) ? ' selected' : '')}
                aria-pressed={tags.includes(t)}
                onClick={() => toggleTag(t)}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {!canPublish && !publishing && <p className="muted small">加至少一张照片、写上标题，就可以发布了</p>}
      </main>
    </div>
  )
}
