/**
 * Service registry. Swap these for backend implementations (same interfaces
 * from ./types) when the API exists — the UI imports only from here.
 */
import { localAuth } from './local/auth'
import { localComments } from './local/comments'
import { localMessages } from './local/messages'
import { localMedia, localNotifications, localSearch } from './local/misc'
import { localPosts } from './local/posts'
import { localStories } from './local/stories'
import { localUsers } from './local/users'
import type {
  AuthService, CommentService, MediaService, MessageService, NotificationService, PostService, SearchService, StoryService, UserService,
} from './types'

export const authService: AuthService = localAuth
export const userService: UserService = localUsers
export const postService: PostService = localPosts
export const commentService: CommentService = localComments
export const storyService: StoryService = localStories
export const messageService: MessageService = localMessages
export const notificationService: NotificationService = localNotifications
export const searchService: SearchService = localSearch
export const mediaService: MediaService = localMedia

export type * from './types'
