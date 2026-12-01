import { AnimatePresence } from 'framer-motion'
import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation, type Location } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'
import { Splash } from './components/layout/Splash'
import { Spinner } from './components/ui/Spinner'
import { LoginPage, SignupPage } from './pages/auth/AuthPages'
import HomePage from './pages/HomePage'
import NotFound from './pages/NotFound'
import PostPage, { PostModal } from './pages/post/PostPage'
import { useAuth } from './store/auth'

const ExplorePage = lazy(() => import('./pages/explore/ExplorePage'))
const TagPage = lazy(() => import('./pages/explore/TagPage'))
const PeoplePage = lazy(() => import('./pages/explore/PeoplePage'))
const VibesPage = lazy(() => import('./pages/vibes/VibesPage'))
const DirectPage = lazy(() => import('./pages/direct/DirectPage'))
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const ProfilePage = lazy(() => import('./pages/profile/ProfilePage'))
const EditProfilePage = lazy(() => import('./pages/profile/EditProfilePage'))
const FollowListPage = lazy(() => import('./pages/profile/FollowListPage'))
const StoryViewerPage = lazy(() => import('./pages/stories/StoryViewerPage'))
const StoryCreatePage = lazy(() => import('./pages/stories/StoryCreatePage'))

function RequireAuth({ children }: { children: ReactNode }) {
  const me = useAuth((s) => s.me)
  const loc = useLocation()
  if (!me) return <Navigate to="/accounts/login" replace state={{ from: loc }} />
  return <>{children}</>
}

function PublicOnly({ children }: { children: ReactNode }) {
  const me = useAuth((s) => s.me)
  const loc = useLocation()
  if (me && !new URLSearchParams(loc.search).get('switch')) return <Navigate to="/" replace />
  return <>{children}</>
}

const full = <div className="flex h-screen items-center justify-center bg-black"><Spinner /></div>

function AppRoutes() {
  const location = useLocation()
  const background = (location.state as { background?: Location } | null)?.background
  return (
    <>
      <Routes location={background ?? location}>
        <Route path="/accounts/login" element={<PublicOnly><LoginPage /></PublicOnly>} />
        <Route path="/accounts/emailsignup" element={<PublicOnly><SignupPage /></PublicOnly>} />
        <Route path="/stories/create" element={<RequireAuth><Suspense fallback={full}><StoryCreatePage /></Suspense></RequireAuth>} />
        <Route path="/stories/highlights/:highlightId" element={<RequireAuth><Suspense fallback={full}><StoryViewerPage /></Suspense></RequireAuth>} />
        <Route path="/stories/:username" element={<RequireAuth><Suspense fallback={full}><StoryViewerPage /></Suspense></RequireAuth>} />
        <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
          <Route index element={<HomePage />} />
          <Route path="explore" element={<ExplorePage />} />
          <Route path="explore/search" element={<ExplorePage />} />
          <Route path="explore/tags/:tag" element={<TagPage />} />
          <Route path="explore/people" element={<PeoplePage />} />
          <Route path="vibes" element={<VibesPage />} />
          <Route path="vibes/:id" element={<VibesPage />} />
          <Route path="direct/inbox" element={<DirectPage />} />
          <Route path="direct/t/:threadId" element={<DirectPage />} />
          <Route path="direct/new" element={<DirectPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="p/:id" element={<PostPage />} />
          <Route path="accounts/edit" element={<EditProfilePage />} />
          <Route path="accounts/settings" element={<SettingsPage />} />
          <Route path="accounts/settings/:section" element={<SettingsPage />} />
          <Route path=":username" element={<ProfilePage />} />
          <Route path=":username/:tab" element={<ProfilePage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
      {background && (
        <Routes>
          <Route path="/p/:id" element={<RequireAuth><PostModal /></RequireAuth>} />
          <Route path="/:username/followers" element={<RequireAuth><Suspense fallback={null}><FollowListPage /></Suspense></RequireAuth>} />
          <Route path="/:username/following" element={<RequireAuth><Suspense fallback={null}><FollowListPage /></Suspense></RequireAuth>} />
        </Routes>
      )}
    </>
  )
}

export default function App() {
  const { ready, load } = useAuth()
  // Splash on the first launch of a browser session only (like an app cold start).
  const [splash, setSplash] = useState(() => {
    try {
      return !sessionStorage.getItem('picora:splashed')
    } catch {
      return true
    }
  })
  useEffect(() => {
    const t0 = Date.now()
    load().then(() =>
      setTimeout(() => {
        setSplash(false)
        try {
          sessionStorage.setItem('picora:splashed', '1')
        } catch {
          /* ignore */
        }
      }, Math.max(0, 1100 - (Date.now() - t0))),
    )
  }, [load])
  return (
    <BrowserRouter>
      <AnimatePresence>{splash && <Splash key="splash" />}</AnimatePresence>
      {ready && <AppRoutes />}
    </BrowserRouter>
  )
}
