import { useEffect, useRef, useState } from 'react'
import { squareImage } from '../../components/create/media'
import { TopBar } from '../../components/layout/MobileNav'
import { Avatar } from '../../components/ui/Avatar'
import { ActionMenu } from '../../components/ui/Modal'
import { Spinner } from '../../components/ui/Spinner'
import { mediaService, userService } from '../../services'
import type { User } from '../../services/types'
import { useMe } from '../../store/auth'
import { useUI } from '../../store/ui'

/** `gender` isn't in the User model yet; it is stored alongside it. */
type WithGender = User & { gender?: string }
const GENDERS = ['Prefer not to say', 'Female', 'Male', 'Custom']
const BIO_MAX = 150

export default function EditProfilePage() {
  const me = useMe() as WithGender
  const showToast = useUI((s) => s.showToast)
  const [form, setForm] = useState(() => init(me))
  const [errors, setErrors] = useState<{ username?: string; form?: string }>({})
  const [saving, setSaving] = useState(false)
  const [photoMenu, setPhotoMenu] = useState(false)
  const [uploading, setUploading] = useState(false)
  const file = useRef<HTMLInputElement>(null)

  // Reset when switching accounts.
  useEffect(() => setForm(init(me)), [me.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k: keyof ReturnType<typeof init>) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: k === 'bio' ? e.target.value.slice(0, BIO_MAX) : e.target.value }))

  const base = init(me)
  const dirty = (Object.keys(form) as (keyof typeof form)[]).some((k) => form[k] !== base[k])

  const submit = async () => {
    if (!dirty || saving) return
    if (!form.username.trim()) return setErrors({ username: 'Usernames must have at least 3 characters.' })
    setSaving(true)
    setErrors({})
    try {
      const patch = {
        fullName: form.fullName.trim(),
        username: form.username.trim().toLowerCase(),
        website: form.website.trim() || undefined,
        bio: form.bio,
        gender: form.gender,
      }
      await userService.update(me.id, patch as Partial<User>)
      showToast('Profile saved.')
    } catch (e) {
      const msg = (e as Error).message || 'Something went wrong.'
      setErrors(/username/i.test(msg) ? { username: msg } : { form: msg })
    } finally {
      setSaving(false)
    }
  }

  const upload = async (f: File) => {
    setUploading(true)
    try {
      const blob = await squareImage(f, 320)
      const avatar = await mediaService.put(blob)
      await userService.update(me.id, { avatar })
      showToast('Profile photo added.')
    } catch {
      showToast("Couldn't upload that photo. Try another one.")
    } finally {
      setUploading(false)
    }
  }

  const removePhoto = async () => {
    await userService.update(me.id, { avatar: '' })
    showToast('Profile photo removed.')
  }

  const label = 'mb-3 block text-base font-bold'
  const field = 'w-full rounded-xl border border-line bg-bg px-4 text-base outline-none focus:border-fg-3 md:text-sm'

  return (
    <div className="pb-16">
      <TopBar
        title="Edit profile"
        right={
          <button onClick={submit} disabled={!dirty || saving} className="px-2 text-base font-semibold text-primary disabled:opacity-40">
            Done
          </button>
        }
      />
      <div className="mx-auto max-w-[706px] px-4 pt-6 md:px-6 md:pt-9">
        <h1 className="mb-6 hidden text-xl font-bold md:block">Edit profile</h1>

        <div className="flex items-center gap-4 rounded-[20px] bg-surface p-4">
          <button onClick={() => setPhotoMenu(true)} aria-label="Change profile photo" className="relative shrink-0">
            <Avatar src={me.avatar} size={56} />
            {uploading && (
              <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40">
                <Spinner size={22} className="!text-white" />
              </span>
            )}
          </button>
          <div className="min-w-0 flex-1">
            <div className="truncate text-base font-bold">{me.username}</div>
            <div className="truncate text-sm text-fg-2">{me.fullName}</div>
          </div>
          <button onClick={() => setPhotoMenu(true)} className="h-8 shrink-0 rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover">
            Change photo
          </button>
        </div>
        <input
          ref={file}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/heic"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f) void upload(f)
          }}
        />

        <div className="mt-8">
          <label className={label} htmlFor="ep-name">Name</label>
          <input id="ep-name" value={form.fullName} onChange={set('fullName')} maxLength={30} className={`${field} h-11`} />
          <p className="mt-2 text-xs text-fg-2">Help people discover your account by using the name you're known by: either your full name, nickname, or business name.</p>
        </div>

        <div className="mt-8">
          <label className={label} htmlFor="ep-username">Username</label>
          <input
            id="ep-username"
            value={form.username}
            onChange={set('username')}
            maxLength={30}
            autoCapitalize="none"
            className={`${field} h-11 ${errors.username ? '!border-like' : ''}`}
          />
          {errors.username && <p className="mt-2 text-xs text-like">{errors.username}</p>}
        </div>

        <div className="mt-8">
          <label className={label} htmlFor="ep-website">Website</label>
          <input id="ep-website" value={form.website} onChange={set('website')} placeholder="Website" inputMode="url" className={`${field} h-11`} />
          <p className="mt-2 text-xs text-fg-2">Add a link to your site, shop or portfolio.</p>
        </div>

        <div className="mt-8">
          <label className={label} htmlFor="ep-bio">Bio</label>
          <div className="relative">
            <textarea id="ep-bio" value={form.bio} onChange={set('bio')} rows={3} maxLength={BIO_MAX} placeholder="Bio" className={`${field} block min-h-[62px] resize-none py-3 pr-20`} />
            <span className="absolute right-4 bottom-3 text-xs text-fg-2">
              {form.bio.length} / {BIO_MAX}
            </span>
          </div>
        </div>

        <div className="mt-8">
          <label className={label} htmlFor="ep-gender">Gender</label>
          <select id="ep-gender" value={form.gender} onChange={set('gender')} className={`${field} h-[52px] appearance-none bg-[length:12px] bg-[right_16px_center] bg-no-repeat`} style={{ backgroundImage: CHEVRON }}>
            {GENDERS.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
          <p className="mt-2 text-xs text-fg-2">This won't be part of your public profile.</p>
        </div>

        {errors.form && <p className="mt-6 text-sm text-like">{errors.form}</p>}

        <div className="mt-8 hidden justify-end md:flex">
          <button
            onClick={submit}
            disabled={!dirty || saving}
            className="flex h-11 w-[250px] items-center justify-center rounded-lg bg-primary text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-40"
          >
            {saving ? <Spinner size={18} className="!text-white" /> : 'Submit'}
          </button>
        </div>
      </div>

      <ActionMenu
        open={photoMenu}
        onClose={() => setPhotoMenu(false)}
        title={<div className="text-xl">Change Profile Photo</div>}
        items={[
          { label: 'Upload Photo', bold: true, onClick: () => file.current?.click() },
          ...(me.avatar ? [{ label: 'Remove Current Photo', danger: true, onClick: () => void removePhoto() }] : []),
        ]}
      />
    </div>
  )
}

function init(u: WithGender) {
  return { fullName: u.fullName ?? '', username: u.username, website: u.website ?? '', bio: u.bio ?? '', gender: u.gender ?? GENDERS[0] }
}

const CHEVRON = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23737373' stroke-width='3'%3E%3Cpath d='m5 9 7 7 7-7'/%3E%3C/svg%3E")`
