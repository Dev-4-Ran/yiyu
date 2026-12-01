import { useEffect, useRef, useState } from 'react'
import { NICKNAME_MAX } from '../lib/constants.js'

export default function NicknameDialog({ onSubmit, onCancel }) {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const inputRef = useRef(null)

  useEffect(() => {
    if (inputRef.current) inputRef.current.focus()
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  async function submit(e) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return setError('昵称不能为空')
    setBusy(true)
    setError('')
    try {
      await onSubmit(trimmed)
    } catch (err) {
      console.error(err)
      setError('没能创建身份，请稍后再试')
      setBusy(false)
    }
  }

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <form
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="nick-title"
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
      >
        <h2 id="nick-title" className="modal-title">
          先起个昵称吧
        </h2>
        <p className="modal-text">有了昵称就能发帖、点赞、收藏和评论，不需要注册。</p>
        <label htmlFor="nickname" className="field-label">
          昵称
        </label>
        <input
          id="nickname"
          ref={inputRef}
          className="text-input"
          value={name}
          maxLength={NICKNAME_MAX}
          placeholder={`最多 ${NICKNAME_MAX} 个字`}
          onChange={(e) => setName(e.target.value)}
        />
        <p className="modal-hint">
          你的身份保存在这个浏览器里。清除浏览器数据、换设备或用无痕模式，会变成一个新身份。
        </p>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            取消
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? '请稍候…' : '好了'}
          </button>
        </div>
      </form>
    </div>
  )
}
