import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { supabase } from './supabase.js'
import { getProfile, saveProfile } from './api.js'
import NicknameDialog from '../components/NicknameDialog.jsx'

// 免登录身份：
// 第一次点赞/收藏/评论/发帖时，弹窗让用户起个昵称，
// 然后用 Supabase 的「匿名登录」在这个浏览器里创建一个身份。
// 只浏览的人不会创建任何身份。

const SessionContext = createContext(null)

export function SessionProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [ready, setReady] = useState(false)
  const [asking, setAsking] = useState(false)
  const waiting = useRef([])

  useEffect(() => {
    let alive = true
    supabase.auth.getSession().then(async ({ data }) => {
      const u = data.session ? data.session.user : null
      if (!alive) return
      setUser(u)
      if (u) {
        try {
          const p = await getProfile(u.id)
          if (alive) setProfile(p)
        } catch (err) {
          console.error(err)
        }
      }
      if (alive) setReady(true)
    })
    return () => {
      alive = false
    }
  }, [])

  // 需要身份的操作先调用它：有身份直接返回；没有就弹出昵称框，用户取消则返回 null
  const requireProfile = useCallback(() => {
    if (user && profile) return Promise.resolve({ user, profile })
    return new Promise((resolve) => {
      waiting.current.push(resolve)
      setAsking(true)
    })
  }, [user, profile])

  const finish = (result) => {
    setAsking(false)
    waiting.current.splice(0).forEach((resolve) => resolve(result))
  }

  async function submitNickname(nickname) {
    let u = user
    if (!u) {
      const { data, error } = await supabase.auth.signInAnonymously()
      if (error) throw error
      u = data.user
      setUser(u)
    }
    const p = await saveProfile(u.id, nickname, profile && profile.avatar_color)
    setProfile(p)
    finish({ user: u, profile: p })
  }

  async function rename(nickname) {
    const p = await saveProfile(user.id, nickname, profile && profile.avatar_color)
    setProfile(p)
    return p
  }

  const value = { user, profile, ready, requireProfile, rename }

  return (
    <SessionContext.Provider value={value}>
      {children}
      {asking && <NicknameDialog onSubmit={submitNickname} onCancel={() => finish(null)} />}
    </SessionContext.Provider>
  )
}

export function useSession() {
  return useContext(SessionContext)
}
