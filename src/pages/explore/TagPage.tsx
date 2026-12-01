import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { ExploreGrid } from '../../components/explore/ExploreGrid'
import { TopBar } from '../../components/layout/MobileNav'
import { Button } from '../../components/ui/Buttons'
import { Thumb } from '../../components/ui/Media'
import { Spinner } from '../../components/ui/Spinner'
import { T, fmt } from '../../constants/terms'
import { useQuery } from '../../hooks/useQuery'
import { postService } from '../../services'

export default function TagPage() {
  const tag = (useParams().tag ?? '').replace(/^#/, '')
  const { data: posts, loading } = useQuery(() => postService.byTag(tag), [tag], ['posts'])
  const [following, setFollowing] = useState(false)
  const top = posts?.slice().sort((a, b) => b.likes.length - a.likes.length)[0]

  return (
    <div>
      <TopBar title={`#${tag}`} />
      <div className="mx-auto max-w-[975px] md:px-5 md:pt-8 md:pb-8">
        <header className="flex items-center gap-6 px-4 py-5 md:gap-[72px] md:px-[60px] md:pb-11">
          <div className="h-[77px] w-[77px] shrink-0 overflow-hidden rounded-full bg-skeleton md:h-[152px] md:w-[152px]">
            {top?.media[0] && <Thumb media={top.media[0]} />}
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-[28px] leading-8 font-normal">#{tag}</h2>
            <div className="mt-1 text-sm">
              <span className="font-semibold">{fmt(posts?.length ?? 0)}</span> posts
            </div>
            <Button
              variant={following ? 'secondary' : 'primary'}
              className="mt-3 min-w-[110px]"
              onClick={() => setFollowing((f) => !f)}
            >
              {following ? T.following : T.follow}
            </Button>
          </div>
        </header>
        <h3 className="px-4 pb-3 text-sm font-semibold text-fg-2 md:px-0">Top posts</h3>
        {loading && !posts ? (
          <div className="flex justify-center py-10">
            <Spinner />
          </div>
        ) : posts && posts.length ? (
          <ExploreGrid posts={posts} />
        ) : (
          <div className="py-16 text-center text-sm text-fg-2">No posts yet.</div>
        )}
      </div>
    </div>
  )
}
