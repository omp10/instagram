import { Suspense } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { ShareSheet } from '../post/actions'
import { Spinner } from '../ui/Spinner'
import { Toast } from '../ui/Toast'
import { CreateModalHost } from './CreateHost'
import { BottomNav } from './MobileNav'
import { Sidebar } from './Sidebar'

/** Authenticated shell: sidebar (≥768px) or bottom tabs (<768px). */
export function AppLayout() {
  const { pathname } = useLocation()
  const hideBottom = /^\/direct\/t\//.test(pathname) || pathname.startsWith('/accounts/edit')
  const fullBleed = pathname.startsWith('/direct')
  return (
    <div className={`min-h-full ${hideBottom ? '' : 'pb-[calc(48px_+_var(--sab))] md:pb-0'}`}>
      <Sidebar />
      <main className={`min-h-full md:pl-[72px] ${fullBleed ? '' : '2xl:pl-[244px]'}`}>
        <Suspense fallback={<div className="flex h-[60vh] items-center justify-center"><Spinner /></div>}>
          <Outlet />
        </Suspense>
      </main>
      {!hideBottom && <BottomNav />}
      <ShareSheet />
      <CreateModalHost />
      <Toast />
    </div>
  )
}
