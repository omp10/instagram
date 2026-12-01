import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { User } from '../../services/types'
import { Verified } from '../ui/Verified'

/** Turns @mentions and #tags into links. */
export function RichText({ text }: { text: string }) {
  const parts = text.split(/([@#][\p{L}\d._]+)/gu)
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('@') ? (
          <Link key={i} to={`/${p.slice(1).replace(/\.$/, '')}`} className="text-link">{p}</Link>
        ) : p.startsWith('#') ? (
          <Link key={i} to={`/explore/tags/${p.slice(1)}`} className="text-link">{p}</Link>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  )
}

/** "username caption… more" — collapses to ~2 lines like the feed. */
export function Caption({ author, text, clamp = true }: { author: User; text: string; clamp?: boolean }) {
  const [open, setOpen] = useState(!clamp)
  const long = text.length > 110 || text.includes('\n')
  const shown = open || !long ? text : text.split('\n')[0].slice(0, 100).trimEnd()
  return (
    <div className="text-sm leading-[18px] whitespace-pre-line">
      <Link to={`/${author.username}`} className="mr-1 inline-flex items-center gap-1 font-semibold">
        {author.username}
        {author.verified && <Verified size={12} />}
      </Link>
      <RichText text={shown} />
      {!open && long && (
        <>
          ...{' '}
          <button className="text-fg-2" onClick={() => setOpen(true)}>more</button>
        </>
      )}
    </div>
  )
}
