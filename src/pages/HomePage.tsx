import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BRAND } from '../constants/brand'
import { StoriesTray } from '../components/feed/StoriesTray'
import { RightRail, SuggestionsCard } from '../components/feed/Suggestions'
import { MobileHomeHeader } from '../components/layout/MobileNav'
import { PostCard, PostSkeleton } from '../components/post/PostCard'
import { Spinner } from '../components/ui/Spinner'
import { subscribe } from '../lib/bus'
import { postService } from '../services'
import type { Post } from '../services/types'
import { useMe } from '../store/auth'

export default function HomePage() {
  const me = useMe()
  const [params] = useSearchParams()
  const mode = (params.get('variant') as 'following' | 'favorites' | null) ?? 'following'
  const [posts, setPosts] = useState<Post[] | null>(null)
  const [next, setNext] = useState<number | undefined>(0)
  const [loading, setLoading] = useState(false)
  const sentinel = useRef<HTMLDivElement>(null)

  const loadMore = useCallback(async () => {
    if (loading || next === undefined) return
    setLoading(true)
    const res = await postService.feed(me.id, { cursor: next, limit: 6, mode })
    setPosts((p) => [...(next === 0 ? [] : (p ?? [])), ...res.posts])
    setNext(res.next)
    setLoading(false)
  }, [loading, next, me.id, mode])

  // reset on mode change
  useEffect(() => {
    setPosts(null)
    setNext(0)
    window.scrollTo(0, 0)
  }, [mode])

  useEffect(() => {
    if (posts === null && next === 0) loadMore()
  }, [posts, next, loadMore])

  // keep loaded posts fresh after likes/saves/comments
  useEffect(
    () =>
      subscribe(['posts'], async () => {
        const ids = (posts ?? []).map((p) => p.id)
        const fresh = await Promise.all(ids.map((id) => postService.get(id)))
        setPosts(fresh.filter(Boolean) as Post[])
      }),
    [posts],
  )

  useEffect(() => {
    const el = sentinel.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && loadMore(), { rootMargin: '800px' })
    io.observe(el)
    return () => io.disconnect()
  }, [loadMore])

  return (
    <>
      <MobileHomeHeader />
      <div className="flex justify-center md:pt-[22px]">
        <div className="w-full max-w-[630px] md:flex md:justify-center">
          <div className="w-full md:max-w-[470px] md:pt-2 xl:max-w-[470px]">
            {mode === 'following' && !params.get('variant') && <StoriesTray />}
            {params.get('variant') && (
              <div className="hidden items-center justify-between pb-4 md:flex">
                <span className="text-xl font-bold capitalize">{mode}</span>
              </div>
            )}
            <div className="pt-1 md:pt-0">
              {posts === null && [0, 1].map((i) => <PostSkeleton key={i} />)}
              {posts?.map((p, i) => (
                <div key={p.id}>
                  <PostCard post={p} />
                  {i === 2 && mode === 'following' && <SuggestionsCard />}
                </div>
              ))}
              {posts?.length === 0 && mode === 'favorites' && (
                <div className="px-8 py-24 text-center">
                  <div className="text-xl font-bold">No favorites yet</div>
                  <div className="mt-2 text-sm text-fg-2">Add accounts to favorites from the ••• menu on their posts.</div>
                </div>
              )}
            </div>
            <div ref={sentinel} />
            {loading && posts !== null && <div className="flex justify-center py-6"><Spinner size={28} /></div>}
            {next === undefined && posts !== null && posts.length > 0 && <CaughtUp />}
          </div>
        </div>
        <RightRail />
      </div>
      <div className="h-16 md:h-0" />
      <span className="sr-only">{BRAND.name} feed</span>
    </>
  )
}

function CaughtUp() {
  return (
    <div className="flex flex-col items-center px-4 pt-6 pb-12 text-center">
      <span className="brand-gradient mb-4 flex h-24 w-24 items-center justify-center rounded-full p-[3px]">
        <span className="flex h-full w-full items-center justify-center rounded-full bg-bg">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="url(#cg)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <defs>
              <linearGradient id="cg" x1="0" y1="1" x2="1" y2="0">
                <stop offset="0" stopColor="var(--b1)" />
                <stop offset=".55" stopColor="var(--b2)" />
                <stop offset="1" stopColor="var(--b3)" />
              </linearGradient>
            </defs>
            <path d="m5 12.5 4.5 4.5L19 7.5" />
          </svg>
        </span>
      </span>
      <div className="text-xl">You're all caught up</div>
      <div className="mt-1 text-sm text-fg-2">You've seen all new posts from the past 3 days.</div>
    </div>
  )
}
