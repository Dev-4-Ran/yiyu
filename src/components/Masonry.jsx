import { useEffect, useState } from 'react'
import PostCard, { cardAspect } from './PostCard.jsx'

function columnsFor(width) {
  if (width >= 1024) return 4
  if (width >= 680) return 3
  return 2
}

function useColumnCount() {
  const [count, setCount] = useState(() => columnsFor(window.innerWidth))
  useEffect(() => {
    const onResize = () => setCount(columnsFor(window.innerWidth))
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return count
}

// 瀑布流：每张卡片放进当前最矮的那一列
export default function Masonry({ posts }) {
  const count = useColumnCount()
  const columns = Array.from({ length: count }, () => ({ height: 0, items: [] }))
  for (const post of posts) {
    let shortest = columns[0]
    for (const col of columns) if (col.height < shortest.height) shortest = col
    shortest.items.push(post)
    shortest.height += cardAspect(post) + 0.32 // 0.32 ≈ 标题和作者栏的高度
  }
  return (
    <div className="masonry">
      {columns.map((col, i) => (
        <div className="masonry-col" key={i}>
          {col.items.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      ))}
    </div>
  )
}
