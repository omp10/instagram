import { NotificationList } from '../components/layout/NotificationsPanel'
import { TopBar } from '../components/layout/MobileNav'

/** Mobile notifications page (desktop uses the slide-out panel but this route works there too). */
export default function NotificationsPage() {
  return (
    <div className="mx-auto max-w-[600px] md:pt-8">
      <TopBar title="Notifications" />
      <h1 className="hidden px-6 pb-2 text-2xl font-bold md:block">Notifications</h1>
      <NotificationList />
    </div>
  )
}
