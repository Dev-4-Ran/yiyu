import { supabase, BUCKET } from './supabase.js'
import { compressImage } from './image.js'
import { AVATAR_COLORS } from './constants.js'

export const PAGE_SIZE = 20

function check({ data, error }) {
  if (error) throw error
  return data
}

// ---------- 资料 ----------

export async function getProfile(userId) {
  return check(await supabase.from('profiles').select('*').eq('id', userId).maybeSingle())
}

export async function saveProfile(userId, nickname, existingColor) {
  const avatar_color = existingColor || AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)]
  return check(
    await supabase
      .from('profiles')
      .upsert({ id: userId, nickname: nickname.trim(), avatar_color })
      .select()
      .single(),
  )
}

// ---------- 帖子列表 ----------

export async function fetchFeed({ sort = 'hot', tag = null, page = 0 }) {
  let q = supabase.from('post_feed').select('*')
  if (tag) q = q.contains('tags', [tag])
  q =
    sort === 'latest'
      ? q.order('created_at', { ascending: false })
      : q.order('hot_score', { ascending: false }).order('id', { ascending: false })
  const from = page * PAGE_SIZE
  const posts = check(await q.range(from, from + PAGE_SIZE - 1))
  return { posts, hasMore: posts.length === PAGE_SIZE }
}

export async function fetchPost(id) {
  return check(await supabase.from('post_feed').select('*').eq('id', id).maybeSingle())
}

export async function fetchUserPosts(userId) {
  return check(
    await supabase
      .from('post_feed')
      .select('*')
      .eq('author_id', userId)
      .order('created_at', { ascending: false }),
  )
}

export async function fetchFavoritePosts(userId) {
  const favs = check(
    await supabase
      .from('favorites')
      .select('post_id')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
  )
  if (favs.length === 0) return []
  const ids = favs.map((f) => f.post_id)
  const posts = check(await supabase.from('post_feed').select('*').in('id', ids))
  const byId = new Map(posts.map((p) => [p.id, p]))
  return ids.map((id) => byId.get(id)).filter(Boolean) // 保持收藏的先后顺序
}

// ---------- 点赞 / 收藏 ----------

export async function fetchMyReactions(postId, userId) {
  const [likes, favs] = await Promise.all([
    supabase.from('likes').select('post_id').eq('post_id', postId).eq('user_id', userId),
    supabase.from('favorites').select('post_id').eq('post_id', postId).eq('user_id', userId),
  ])
  return { liked: check(likes).length > 0, favorited: check(favs).length > 0 }
}

async function toggle(table, postId, userId, on) {
  if (on) {
    const { error } = await supabase.from(table).insert({ post_id: postId, user_id: userId })
    if (error && error.code !== '23505') throw error // 23505 = 已经点过了，忽略
  } else {
    check(await supabase.from(table).delete().eq('post_id', postId).eq('user_id', userId))
  }
}

export const setLiked = (postId, userId, on) => toggle('likes', postId, userId, on)
export const setFavorited = (postId, userId, on) => toggle('favorites', postId, userId, on)

// ---------- 评论 ----------

const COMMENT_FIELDS = 'id, post_id, parent_id, body, created_at, author_id, author:profiles(nickname, avatar_color)'

export async function fetchComments(postId) {
  return check(
    await supabase
      .from('comments')
      .select(COMMENT_FIELDS)
      .eq('post_id', postId)
      .order('created_at', { ascending: true }),
  )
}

export async function addComment({ postId, userId, body, parentId = null }) {
  return check(
    await supabase
      .from('comments')
      .insert({ post_id: postId, author_id: userId, body: body.trim(), parent_id: parentId })
      .select(COMMENT_FIELDS)
      .single(),
  )
}

export async function deleteComment(id) {
  check(await supabase.from('comments').delete().eq('id', id))
}

// ---------- 发帖 / 删帖 ----------

export async function createPost({ userId, title, body, tags, files, onProgress }) {
  const uploaded = []
  let coverAspect = 1
  try {
    for (let i = 0; i < files.length; i++) {
      onProgress && onProgress(`正在上传第 ${i + 1} / ${files.length} 张照片…`)
      const { blob, aspect } = await compressImage(files[i])
      if (i === 0) coverAspect = Math.min(5, Math.max(0.2, aspect))
      const path = `${userId}/${Date.now()}-${i}-${Math.random().toString(36).slice(2, 8)}.jpg`
      check(await supabase.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg' }))
      uploaded.push(path)
    }
    onProgress && onProgress('正在发布…')
    const post = check(
      await supabase
        .from('posts')
        .insert({
          author_id: userId,
          title: title.trim(),
          body: body.trim(),
          tags,
          images: uploaded,
          cover_aspect: coverAspect,
        })
        .select('id')
        .single(),
    )
    return post.id
  } catch (err) {
    // 发布失败时，把已经传上去的照片删掉，免得留下垃圾文件
    if (uploaded.length) await supabase.storage.from(BUCKET).remove(uploaded)
    throw err
  }
}

export async function deletePost(post) {
  check(await supabase.from('posts').delete().eq('id', post.id))
  if (post.images && post.images.length) {
    await supabase.storage.from(BUCKET).remove(post.images)
  }
}
