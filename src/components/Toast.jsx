import { useEffect, useState } from 'react'

export default function Toast() {
  const [message, setMessage] = useState('')
  useEffect(() => {
    let timer
    const show = (e) => {
      setMessage(e.detail)
      clearTimeout(timer)
      timer = setTimeout(() => setMessage(''), 2200)
    }
    window.addEventListener('toast', show)
    return () => {
      window.removeEventListener('toast', show)
      clearTimeout(timer)
    }
  }, [])
  return (
    <div className="toast-wrap" aria-live="polite">
      {message && <div className="toast">{message}</div>}
    </div>
  )
}
