/**
 * Data model + service interfaces. The UI only talks to these interfaces
 * (imported from `src/services/index.ts`), so a real backend can replace
 * the local implementations in `src/services/local/*` without UI changes.
 */

export type ID = string

/** A media reference: a URL (`/demo/...`, `https://...`) or `idb:<key>` for user uploads in IndexedDB. */
export type MediaRef = string

export interface User {
  id: ID
  username: string
  fullName: string
  avatar: MediaRef
  bio: string
  website?: string
  pronouns?: string
  gender?: string
  category?: string
  verified?: boolean
  isPrivate?: boolean
  followers: ID[]
  following: ID[]
  /** Close friends / favorites used by the "Favorites" feed. */
  favorites?: ID[]
  createdAt: number
}

export interface Account {
  userId: ID
  email: string
  username: string
  password: string
}

export type FilterName =
  | 'normal' | 'clarendon' | 'gingham' | 'moon' | 'lark' | 'reyes' | 'juno'
  | 'slumber' | 'crema' | 'ludwig' | 'aden' | 'perpetua'

export interface Adjustments {
  brightness: number // -100..100
  contrast: number
  saturation: number
  warmth: number
  fade: number // 0..100
  vignette: number // 0..100
}

export interface MediaItem {
  type: 'image' | 'video'
  src: MediaRef
  /** width / height */
  ratio: number
  filter?: FilterName
  adjust?: Partial<Adjustments>
  alt?: string
  tags?: { userId: ID; x: number; y: number }[]
  poster?: MediaRef
}

export interface Post {
  id: ID
  authorId: ID
  kind: 'post' | 'reel'
  media: MediaItem[]
  caption: string
  location?: string
  audio?: string
  likes: ID[]
  saves: ID[]
  commentCount: number
  views?: number
  createdAt: number
  hideLikes?: boolean
  commentsOff?: boolean
}

export interface Comment {
  id: ID
  postId: ID
  authorId: ID
  text: string
  likes: ID[]
  parentId?: ID
  createdAt: number
}

export interface StoryItem {
  id: ID
  src: MediaRef
  type: 'image' | 'video'
  /** Optional overlay text added in the composer */
  text?: { value: string; color: string; bg?: string; x: number; y: number; size: number }
  bg?: string // solid/gradient background for text-only stories
  createdAt: number
  duration?: number // ms
  viewers: ID[]
  likes: ID[]
}

export interface Story {
  userId: ID
  items: StoryItem[]
}

export interface Highlight {
  id: ID
  userId: ID
  title: string
  cover: MediaRef
  items: StoryItem[]
}

export interface Message {
  id: ID
  threadId: ID
  senderId: ID
  text?: string
  image?: MediaRef
  postId?: ID
  heart?: boolean
  likes?: ID[]
  createdAt: number
}

export interface Thread {
  id: ID
  participantIds: ID[]
  /** userId → last message id they've seen */
  seen: Record<ID, ID | undefined>
  updatedAt: number
  muted?: boolean
}

export type NotificationType = 'like' | 'comment' | 'follow' | 'mention' | 'comment_like' | 'follow_request' | 'story_like'

export interface AppNotification {
  id: ID
  type: NotificationType
  actorIds: ID[]
  userId: ID // recipient
  postId?: ID
  text?: string
  createdAt: number
  read: boolean
}

export interface SearchResult {
  users: User[]
  tags: { tag: string; count: number }[]
  places: string[]
}

export type RecentSearch = { kind: 'user'; userId: ID } | { kind: 'tag'; tag: string } | { kind: 'text'; q: string }

// ---------- Service interfaces ----------

export interface AuthService {
  current(): Promise<User | null>
  login(identifier: string, password: string): Promise<User>
  signup(input: { email: string; fullName: string; username: string; password: string }): Promise<User>
  logout(): Promise<void>
  listAccounts(): Promise<User[]>
}

export interface UserService {
  get(id: ID): Promise<User | null>
  byUsername(username: string): Promise<User | null>
  all(): Promise<User[]>
  many(ids: ID[]): Promise<User[]>
  update(id: ID, patch: Partial<User>): Promise<User>
  follow(meId: ID, targetId: ID): Promise<void>
  unfollow(meId: ID, targetId: ID): Promise<void>
  removeFollower(meId: ID, followerId: ID): Promise<void>
  suggestions(meId: ID, limit?: number): Promise<User[]>
  toggleFavorite(meId: ID, targetId: ID): Promise<void>
}

export interface PostService {
  feed(meId: ID, opts: { cursor?: number; limit?: number; mode?: 'following' | 'favorites' }): Promise<{ posts: Post[]; next?: number }>
  get(id: ID): Promise<Post | null>
  byUser(userId: ID, kind?: 'post' | 'reel'): Promise<Post[]>
  tagged(userId: ID): Promise<Post[]>
  saved(userId: ID): Promise<Post[]>
  explore(meId: ID, cursor?: number): Promise<{ posts: Post[]; next?: number }>
  reels(meId: ID): Promise<Post[]>
  byTag(tag: string): Promise<Post[]>
  create(input: Omit<Post, 'id' | 'likes' | 'saves' | 'commentCount' | 'createdAt'>): Promise<Post>
  remove(id: ID): Promise<void>
  update(id: ID, patch: Partial<Post>): Promise<Post>
  toggleLike(id: ID, userId: ID): Promise<Post>
  toggleSave(id: ID, userId: ID): Promise<Post>
}

export interface CommentService {
  list(postId: ID): Promise<Comment[]>
  add(input: { postId: ID; authorId: ID; text: string; parentId?: ID }): Promise<Comment>
  remove(id: ID): Promise<void>
  toggleLike(id: ID, userId: ID): Promise<Comment>
}

export interface StoryService {
  tray(meId: ID): Promise<Story[]>
  byUser(userId: ID): Promise<Story | null>
  add(userId: ID, item: Omit<StoryItem, 'id' | 'createdAt' | 'viewers' | 'likes'>): Promise<StoryItem>
  markSeen(itemId: ID, userId: ID): Promise<void>
  toggleLike(itemId: ID, userId: ID): Promise<void>
  highlights(userId: ID): Promise<Highlight[]>
}

export interface MessageService {
  threads(meId: ID): Promise<Thread[]>
  thread(id: ID): Promise<Thread | null>
  findOrCreate(meId: ID, otherId: ID): Promise<Thread>
  messages(threadId: ID): Promise<Message[]>
  send(input: Omit<Message, 'id' | 'createdAt'>): Promise<Message>
  markSeen(threadId: ID, meId: ID): Promise<void>
  unreadCount(meId: ID): Promise<number>
  toggleMessageLike(messageId: ID, userId: ID): Promise<void>
  /** Subscribe to typing state for a thread (fake replies use this). */
  onTyping(threadId: ID, cb: (userId: ID | null) => void): () => void
}

export interface NotificationService {
  list(meId: ID): Promise<AppNotification[]>
  unreadCount(meId: ID): Promise<number>
  markAllRead(meId: ID): Promise<void>
}

export interface SearchService {
  search(q: string): Promise<SearchResult>
  recent(meId: ID): Promise<RecentSearch[]>
  addRecent(meId: ID, item: RecentSearch): Promise<void>
  removeRecent(meId: ID, item: RecentSearch): Promise<void>
  clearRecent(meId: ID): Promise<void>
}

export interface MediaService {
  /** Store a blob and return a MediaRef (`idb:<key>`). */
  put(blob: Blob): Promise<MediaRef>
  /** Resolve a MediaRef into a URL usable in <img>/<video>. */
  resolve(ref: MediaRef): Promise<string>
}
