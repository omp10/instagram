/**
 * App vocabulary. Change any word here and the whole UI follows.
 * (Internally the data model still uses likes / followers / reels.)
 */
export const T = {
  like: 'Slay', // verb on buttons / menus
  liked: 'Slayed', // "Slayed by maya and 12 others"
  likes: (n: number) => (n === 1 ? '1 slay' : `${fmt(n)} slays`),
  likeAction: 'slayed', // notifications: "maya slayed your post"
  unlike: 'Unslay',

  follow: 'Stan',
  following: 'Stanning', // button state + profile count label
  unfollow: 'Unstan',
  followBack: 'Stan back',
  followers: 'stans', // profile count label
  followersTitle: 'Stans',
  followingTitle: 'Stanning',
  followAction: 'started stanning you.',
  followedBy: 'Stanned by',
  followsYou: 'Stans you',
  suggested: 'Suggested for you',

  reel: 'Vibe',
  reels: 'Vibes',

  story: 'Story',
  post: 'Post',
} as const

export function fmt(n: number): string {
  if (n < 10_000) return n.toLocaleString('en-US')
  if (n < 1_000_000) return `${(n / 1000).toFixed(n < 100_000 ? 1 : 0).replace(/\.0$/, '')}K`
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
}
