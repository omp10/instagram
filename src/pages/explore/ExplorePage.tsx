import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ExploreGrid, LoadMore } from '../../components/explore/ExploreGrid'
import { SearchInput, SearchResults } from '../../components/layout/SearchPanel'
import { SearchIcon } from '../../components/ui/Icons'
import { Spinner } from '../../components/ui/Spinner'
import { postService } from '../../services'
import type { Post } from '../../services/types'
import { useMe } from '../../store/auth'

export default function ExplorePage() {
  const { pathname } = useLocation()
  if (pathname.startsWith('/explore/search')) return <SearchMode />
  return <ExploreFeed />
}

function ExploreFeed() {
  const me = useMe()
  const nav = useNavigate()
  const [posts, setPosts] = useState<Post[]>([])
  const [next, setNext] = useState<number | undefined>(0)
  const [loading, setLoading] = useState(false)
  const busy = useRef(false)

  const more = useCallback(() => {
    if (busy.current || next === undefined) return
    busy.current = true
    setLoading(true)
    postService.explore(me.id, next).then((r) => {
      setPosts((p) => [...p, ...r.posts])
      setNext(r.next)
      setLoading(false)
      busy.current = false
    })
  }, [me.id, next])

  useEffect(() => {
    more()
    // first page only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div>
      {/* mobile search bar */}
      <div className="sticky top-[var(--sat)] z-30 bg-bg px-4 py-2 md:hidden">
        <button
          type="button"
          onClick={() => nav('/explore/search')}
          className="flex h-9 w-full items-center gap-2 rounded-lg bg-btn px-3 text-left text-base text-fg-2"
        >
          <SearchIcon size={16} />
          Search
        </button>
      </div>
      <div className="mx-auto max-w-[975px] md:px-5 md:pt-6 md:pb-8">
        {posts.length === 0 ? (
          <div className="flex h-[60vh] items-center justify-center">
            <Spinner />
          </div>
        ) : (
          <ExploreGrid posts={posts} />
        )}
        {posts.length > 0 && <LoadMore onMore={more} loading={loading} done={next === undefined} />}
      </div>
    </div>
  )
}

/** `/explore/search`: input + recent searches / live results (mobile search page; also works on desktop). */
function SearchMode() {
  const nav = useNavigate()
  const [q, setQ] = useState('')
  return (
    <div className="mx-auto max-w-[600px]">
      <div className="sticky top-[var(--sat)] z-30 flex items-center gap-3 bg-bg px-4 py-2 md:pt-8">
        <div className="flex-1">
          <SearchInput value={q} onChange={setQ} autoFocus />
        </div>
        <button type="button" className="text-sm font-semibold" onClick={() => nav('/explore')}>
          Cancel
        </button>
      </div>
      <SearchResults q={q} />
    </div>
  )
}
