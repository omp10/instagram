/**
 * Static demo data. All people are fictional. Media lives in /public/demo (see CREDITS.md).
 *
 * DEMO LOGIN — email: demo@picora.app  (or username: alex.rivera)  password: picora123
 */
import type {
  Account, AppNotification, Comment, Highlight, Message, Post, Story, StoryItem, Thread, User,
} from '../services/types'

export const DEMO_CREDENTIALS = { email: 'demo@picora.app', username: 'alex.rivera', password: 'picora123' }

export const PHOTO_COUNT = 110
export const STORY_BG_COUNT = 30
export const REEL_COUNT = 14

export interface DB {
  version: number
  users: User[]
  accounts: Account[]
  posts: Post[]
  comments: Comment[]
  stories: Story[]
  highlights: Highlight[]
  threads: Thread[]
  messages: Message[]
  notifications: AppNotification[]
  recents: Record<string, import('../services/types').RecentSearch[]>
  session: string | null
}

// Deterministic PRNG so the seed is the same every time.
function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 2 ** 32
  }
}

const people: [string, string, number, string, string?, boolean?][] = [
  // username, full name, avatar #, bio, category, verified
  ['alex.rivera', 'Alex Rivera', 10, 'Coffee, cameras & long walks 📷\nBased in Lisbon', 'Photographer'],
  ['mayawanders', 'Maya Lindqvist', 1, '✈️ 42 countries and counting\nSlow travel · film photos', 'Travel blogger', true],
  ['theo.cooks', 'Theo Marquez', 2, 'Home cook. Weekend baker. 🍞\nRecipes in highlights', 'Chef'],
  ['juniper.reads', 'Juniper Hale', 3, 'Books, tea and rainy afternoons ☕📚', 'Writer'],
  ['felix.frames', 'Felix Novak', 4, 'Street + architecture photography\nPrints available ↓', 'Photographer', true],
  ['noor.studio', 'Noor Haddad', 5, 'Designer making calm interfaces ✦', 'Product designer'],
  ['sienna.trails', 'Sienna Brooks', 6, 'Trail runner · mountain person 🏔️', 'Athlete'],
  ['ivy.sketches', 'Ivy Tanaka', 7, 'Sketchbook every day. Commissions open 🎨', 'Artist'],
  ['leo.motion', 'Leo Petrov', 8, 'Cinematographer. Moving pictures 🎬', 'Video creator'],
  ['amara.style', 'Amara Nwosu', 9, 'Colour, texture, vintage finds 🧵', 'Fashion', true],
  ['priya.pages', 'Priya Raman', 11, 'Poems on Sundays ✍️', 'Author'],
  ['milo.waves', 'Milo Hart', 12, 'Surf at dawn, guitar at dusk 🌊🎸', 'Musician'],
  ['clara.bloom', 'Clara Weiss', 13, 'Plant mum to 63 green babies 🌿', 'Gardener'],
  ['bjorn.brews', 'Björn Aldersen', 14, 'Small-batch coffee roaster ☕', 'Coffee shop'],
  ['rafael.codes', 'Rafael Ortiz', 15, 'Building things for the web 💻', 'Developer'],
  ['lena.moves', 'Lena Fischer', 16, 'Yoga · pilates · breathe 🧘', 'Coach'],
  ['omar.outdoors', 'Omar Siddiqui', 17, 'Camping, canoes and campfire food 🔥', 'Explorer'],
  ['ruby.rose.art', 'Ruby Callahan', 18, 'Oil paintings & studio chaos 🖌️', 'Painter'],
  ['walt.garden', 'Walter Greene', 19, 'Retired. Growing tomatoes. 🍅', ''],
  ['zoe.freckles', 'Zoe Marin', 20, 'Just a girl and her film camera 🎞️', ''],
]

const captions = [
  'Golden hour never misses ✨',
  'Some places stay with you long after you leave.',
  'Sunday reset. Slow mornings only ☕',
  'Can we go back here please? 🥹',
  'Little details make the big picture.',
  'Took the long way home and found this.',
  'Not every day is perfect, but this one came close.',
  'Out of office 🌿',
  'Collecting moments, not things.',
  'POV: you finally took the weekend off.',
  'Swipe for the view that made me stop the car →',
  'The light today was unreal. No filter needed (ok, a tiny one).',
  'This is your sign to go outside 🌤️',
  'Quiet corners of the city.',
  'Weekend dump 📸',
  'Tell me a better way to spend an afternoon. I’ll wait.',
  'New week, new chapter.',
  'Stayed up way too late editing these. Worth it.',
  'Throwback to the best trip of my life.',
  'Simple things.',
]
const tags = ['#travel', '#photography', '#weekend', '#goldenhour', '#nature', '#citylife', '#coffee', '#film', '#explore', '#minimal', '#sunset', '#mood', '#art', '#food', '#design']
const locations = ['Lisbon, Portugal', 'Kyoto, Japan', 'Reykjavík, Iceland', 'Cape Town', 'Brooklyn, New York', 'Lake Bled, Slovenia', 'Copenhagen', 'Marrakech', 'Vancouver, BC', 'Amalfi Coast', 'Mexico City', 'Seoul', 'Edinburgh', 'Banff National Park', 'Melbourne']
const commentBank = [
  'This is stunning 😍', 'Wow!! Where is this?', 'Obsessed with these colours', 'Need this print on my wall',
  '🔥🔥🔥', 'Take me with you next time', 'The composition here 👏', 'Okay this is unreal',
  'Missing this place so much', 'Love this so much ❤️', 'Such a vibe', 'Absolutely beautiful',
  'Wait this is so good', 'Saving this for inspo', 'Teach me your ways 🙌', 'Goals honestly',
  'The second one!!', 'Can’t stop looking at this', 'Breathtaking', 'You always find the best spots',
]
const replyBank = ['Thank you!! 🥰', 'Haha right?', 'Next time for sure 🙌', 'It’s even better in person', 'Appreciate you ❤️', '😂😂']
const reelCaptions = [
  'Wait for it… 🌊', 'Morning ritual ☀️', 'Sound on 🔊', 'This view though', 'Can’t stop watching this',
  'A little bit of calm for your feed', 'Rate this 1–10', 'Nature’s screensaver', 'Main character energy',
  'Weekend loading…', 'Do you see it too?', 'Tag someone who needs this', 'Slow down for a sec', 'POV: you finally got outside',
]
const audios = ['Original audio', 'Lo-fi Sunrise · Picora Sounds', 'Ocean Drift · Calm Beats', 'City Lights · Night Drive', 'Acoustic Morning · Folk Tape']

const H = 3600_000
const D = 24 * H

export function createSeed(now = Date.now()): DB {
  const r = rng(7)
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)]
  const users: User[] = people.map(([username, fullName, av, bio, category, verified], i) => ({
    id: `u${i}`,
    username,
    fullName,
    avatar: `/demo/avatars/a${av}.jpg`,
    bio,
    category: category || undefined,
    verified: !!verified,
    website: i === 4 ? 'felixnovak.example' : i === 1 ? 'mayawanders.example' : undefined,
    followers: [],
    following: [],
    favorites: i === 0 ? ['u1', 'u3', 'u9'] : [],
    createdAt: now - 400 * D,
  }))
  const ids = users.map((u) => u.id)
  // Follow graph: demo user follows 14 accounts (leaves 5 for suggestions); others follow randomly.
  const follow = (a: string, b: string) => {
    const ua = users.find((u) => u.id === a)!
    const ub = users.find((u) => u.id === b)!
    if (a === b || ua.following.includes(b)) return
    ua.following.push(b)
    ub.followers.push(a)
  }
  ids.slice(1, 15).forEach((id) => follow('u0', id))
  ids.slice(1).forEach((id, i) => {
    if (i % 4 !== 3) follow(id, 'u0')
    ids.forEach((other) => {
      if (r() < 0.45) follow(id, other)
    })
  })

  // Posts
  const posts: Post[] = []
  let photo = 1
  let pid = 1
  const authorsForPosts = ids.slice(1)
  // Give the demo account a few posts too.
  const plan: string[] = []
  while (plan.length < 80) plan.push(authorsForPosts[plan.length % authorsForPosts.length])
  ;[9, 21, 33, 45, 57, 69].forEach((i) => (plan[i] = 'u0'))
  for (let i = 0; i < plan.length && photo <= PHOTO_COUNT; i++) {
    const n = r() < 0.3 ? Math.min(2 + Math.floor(r() * 3), PHOTO_COUNT - photo + 1) : 1
    const media = Array.from({ length: n }, () => {
      // newest posts get the last (more scenic) photos of the set
      const p = PHOTO_COUNT + 1 - photo++
      return { type: 'image' as const, src: `/demo/posts/p${p}.jpg`, ratio: p % 4 === 0 ? 1 : 0.8 }
    })
    // carousel items should share the first ratio (like the reference app)
    media.forEach((m) => (m.ratio = media[0].ratio))
    const authorId = plan[i]
    const cap = `${pick(captions)} ${pick(tags)} ${pick(tags)}`
    const likers = ids.filter((id) => id !== authorId && r() < 0.5)
    posts.push({
      id: `p${pid++}`,
      authorId,
      kind: 'post',
      media,
      caption: cap,
      location: r() < 0.6 ? pick(locations) : undefined,
      likes: likers,
      saves: r() < 0.2 ? ['u0'] : [],
      commentCount: 0,
      createdAt: now - Math.floor(i * 5.5 * H + r() * 4 * H),
    })
  }
  // tag the demo user in a few posts
  posts.filter((p) => p.authorId !== 'u0').slice(3, 7).forEach((p) => {
    p.media[0].tags = [{ userId: 'u0', x: 0.4, y: 0.6 }]
  })
  // Reels
  for (let i = 1; i <= REEL_COUNT; i++) {
    const authorId = ids[1 + ((i * 3) % (ids.length - 1))]
    posts.push({
      id: `p${pid++}`,
      authorId,
      kind: 'reel',
      media: [{ type: 'video', src: `/demo/reels/r${i}.mp4`, ratio: 9 / 16 }],
      caption: `${reelCaptions[(i - 1) % reelCaptions.length]} ${pick(tags)}`,
      audio: i % 3 === 0 ? `Original audio · ${users.find((u) => u.id === authorId)!.username}` : pick(audios),
      likes: ids.filter(() => r() < 0.55),
      saves: [],
      commentCount: 0,
      views: 2000 + Math.floor(r() * 900000),
      createdAt: now - Math.floor(i * 9 * H + r() * 3 * H),
    })
  }

  // Comments (+ replies)
  const comments: Comment[] = []
  let cid = 1
  for (const p of posts) {
    const count = Math.floor(r() * 7)
    for (let k = 0; k < count; k++) {
      const authorId = pick(ids.filter((id) => id !== p.authorId))
      const c: Comment = {
        id: `c${cid++}`,
        postId: p.id,
        authorId,
        text: pick(commentBank),
        likes: ids.filter(() => r() < 0.15),
        createdAt: Math.min(now - (k + 2) * 7 * 60_000, p.createdAt + Math.floor(r() * 3 * H)),
      }
      comments.push(c)
      if (r() < 0.3) {
        comments.push({
          id: `c${cid++}`,
          postId: p.id,
          authorId: p.authorId,
          parentId: c.id,
          text: `@${users.find((u) => u.id === authorId)!.username} ${pick(replyBank)}`,
          likes: [],
          createdAt: Math.min(now - 60_000, c.createdAt + H),
        })
      }
    }
    p.commentCount = comments.filter((c) => c.postId === p.id).length
  }

  // Stories: most followed accounts have 1–4 items in the last 20h.
  const stories: Story[] = []
  let sid = 1
  let bg = 1
  ids.slice(1, 16).forEach((uid, i) => {
    const n = 1 + Math.floor(r() * 3)
    const items: StoryItem[] = Array.from({ length: n }, (_, k) => ({
      id: `s${sid++}`,
      src: `/demo/stories/s${((bg++ - 1) % STORY_BG_COUNT) + 1}.jpg`,
      type: 'image',
      createdAt: now - (20 - i - k) * H + 30 * 60_000,
      duration: 5000,
      // a few already seen so the tray shows grey rings too
      viewers: i > 10 ? ['u0'] : [],
      likes: [],
      text: k === 0 && i % 4 === 0 ? { value: pick(['good morning ☀️', 'today’s view', 'new post up!', 'mood']), color: '#ffffff', bg: 'rgba(0,0,0,.35)', x: 0.5, y: 0.75, size: 26 } : undefined,
    }))
    // one reel clip as a video story
    if (i === 2) items.push({ id: `s${sid++}`, src: '/demo/reels/r3.mp4', type: 'video', createdAt: now - 2 * H, viewers: [], likes: [] })
    stories.push({ userId: uid, items })
  })

  // Highlights
  const highlights: Highlight[] = []
  const hTitles = ['Travel', 'Food', 'Friends', 'Studio', '2025', 'Books']
  ;['u0', 'u1', 'u2', 'u4', 'u9'].forEach((uid, ui) => {
    hTitles.slice(0, 3 + (ui % 3)).forEach((title, k) => {
      const items: StoryItem[] = [0, 1, 2].map((j) => ({
        id: `h${uid}${k}${j}`,
        src: `/demo/stories/s${((ui * 5 + k * 3 + j) % STORY_BG_COUNT) + 1}.jpg`,
        type: 'image',
        createdAt: now - (30 + k * 20 + j) * D,
        viewers: [],
        likes: [],
      }))
      highlights.push({ id: `hl-${uid}-${k}`, userId: uid, title, cover: items[0].src, items })
    })
  })

  // Messages
  const threads: Thread[] = []
  const messages: Message[] = []
  let mid = 1
  const convo: [string, string][][] = [
    [['u1', 'Are you coming to the gallery opening on Friday?'], ['u0', 'Yes! What time?'], ['u1', '7pm. I’ll save you a spot 🙌']],
    [['u0', 'That bread looked incredible'], ['u2', 'Haha thank you! Recipe is in my highlights'], ['u2', 'Sourdough takes patience though 😅']],
    [['u4', 'Loved your last series, which lens?'], ['u0', '35mm, mostly wide open'], ['u4', 'Makes sense, the bokeh is great']],
    [['u3', 'Finished the book you recommended 📚'], ['u3', 'Absolutely loved the ending']],
    [['u9', 'Thrift trip this weekend?'], ['u0', 'Always 😂']],
    [['u6', 'Trail run Saturday 7am?'], ['u0', 'I’ll try to wake up lol']],
    [['u11', 'New song draft, can I send it to you?']],
  ]
  convo.forEach((lines, i) => {
    const other = lines.find(([s]) => s !== 'u0')![0]
    const t: Thread = { id: `t${i + 1}`, participantIds: ['u0', other], seen: {}, updatedAt: 0 }
    lines.forEach(([sender, text], k) => {
      const m: Message = { id: `m${mid++}`, threadId: t.id, senderId: sender, text, createdAt: now - (i * 7 + (lines.length - k)) * H }
      messages.push(m)
      t.updatedAt = m.createdAt
    })
    const last = messages.filter((m) => m.threadId === t.id).at(-1)!
    // first 3 threads unread for the demo user; others seen
    t.seen = { u0: i < 3 && last.senderId !== 'u0' ? undefined : last.id, [other]: i % 2 === 0 ? last.id : undefined }
    threads.push(t)
  })

  // Notifications for the demo user
  const myPosts = posts.filter((p) => p.authorId === 'u0')
  const notifications: AppNotification[] = []
  let nid = 1
  const addN = (n: Omit<AppNotification, 'id' | 'userId' | 'read'>, read = true) =>
    notifications.push({ id: `n${nid++}`, userId: 'u0', read, ...n })
  addN({ type: 'like', actorIds: ['u1', 'u3', 'u5', 'u7'], postId: myPosts[0]?.id, createdAt: now - 1 * H }, false)
  addN({ type: 'follow', actorIds: ['u16'], createdAt: now - 2 * H }, false)
  addN({ type: 'comment', actorIds: ['u9'], postId: myPosts[0]?.id, text: 'Obsessed with these colours', createdAt: now - 3 * H }, false)
  addN({ type: 'follow', actorIds: ['u18'], createdAt: now - 5 * H }, false)
  addN({ type: 'story_like', actorIds: ['u4'], createdAt: now - 7 * H })
  addN({ type: 'mention', actorIds: ['u2'], postId: posts[5].id, text: '@alex.rivera you need to try this', createdAt: now - 26 * H })
  addN({ type: 'like', actorIds: ['u2', 'u11'], postId: myPosts[1]?.id, createdAt: now - 2 * D })
  addN({ type: 'comment_like', actorIds: ['u6'], postId: posts[8].id, text: 'Love this so much ❤️', createdAt: now - 3 * D })
  addN({ type: 'follow', actorIds: ['u17', 'u19'], createdAt: now - 4 * D })
  addN({ type: 'like', actorIds: ['u10', 'u12', 'u13'], postId: myPosts[2]?.id, createdAt: now - 5 * D })
  addN({ type: 'comment', actorIds: ['u14'], postId: myPosts[3]?.id, text: 'The composition here 👏', createdAt: now - 12 * D })
  addN({ type: 'follow', actorIds: ['u15'], createdAt: now - 20 * D })
  addN({ type: 'like', actorIds: ['u8', 'u1'], postId: myPosts[4]?.id, createdAt: now - 30 * D })
  // make sure those follows exist
  ;['u16', 'u18', 'u17', 'u19', 'u15'].forEach((id) => follow(id, 'u0'))

  return {
    version: 1,
    users,
    accounts: [{ userId: 'u0', email: DEMO_CREDENTIALS.email, username: DEMO_CREDENTIALS.username, password: DEMO_CREDENTIALS.password }],
    posts,
    comments,
    stories,
    highlights,
    threads,
    messages,
    notifications,
    recents: { u0: [{ kind: 'user', userId: 'u4' }, { kind: 'tag', tag: 'travel' }, { kind: 'user', userId: 'u9' }] },
    session: null,
  }
}
