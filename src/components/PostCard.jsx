import { Link, Avatar } from './common.jsx'
import { HeartIcon } from './Icons.jsx'
import { imageUrl } from '../lib/supabase.js'
import { formatCount } from '../lib/format.js'

// 封面在卡片里显示的 高/宽 比例，限制在一个范围内，避免特别长或特别扁
export function cardAspect(post) {
  return Math.min(1.45, Math.max(0.75, post.cover_aspect || 1))
}

export default function PostCard({ post }) {
  return (
    <Link to={`/post/${post.id}`} className="card">
      <div className="card-cover" style={{ aspectRatio: `1 / ${cardAspect(post)}` }}>
        <img src={imageUrl(post.images[0])} alt={post.title} loading="lazy" />
      </div>
      <div className="card-body">
        <p className="card-title">{post.title}</p>
        <div className="card-meta">
          <span className="card-author">
            <Avatar nickname={post.author_nickname} color={post.author_color} size={18} />
            <span className="ellipsis">{post.author_nickname}</span>
          </span>
          <span className="card-likes">
            <HeartIcon size={13} strokeWidth={2} />
            {formatCount(post.like_count)}
          </span>
        </div>
      </div>
    </Link>
  )
}
