import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CaptionStep, type CaptionState } from '../../components/create/CaptionStep'
import { CropStep } from '../../components/create/CropStep'
import { EditPanel } from '../../components/create/EditStep'
import { MediaFrame } from '../../components/create/MediaFrame'
import { bakeCrop, loadImage, loadVideo, ratioValue, videoPoster, type Draft, type RatioKey } from '../../components/create/media'
import { CarouselNav, MediaIllustration, SharedCheck, Split, useIsDesktop } from '../../components/create/parts'
import { BackIcon, CloseIcon } from '../../components/ui/Icons'
import { ActionMenu } from '../../components/ui/Modal'
import { Spinner } from '../../components/ui/Spinner'
import { DEFAULT_ADJUST } from '../../lib/filters'
import { mediaService, postService } from '../../services'
import type { MediaItem } from '../../services/types'
import { useMe } from '../../store/auth'
import { useUI } from '../../store/ui'

type Step = 'select' | 'crop' | 'edit' | 'caption' | 'sharing' | 'done'
const MAX_ITEMS = 10
const TITLES: Record<Step, string> = {
  select: 'Create new post',
  crop: 'Crop',
  edit: 'Edit',
  caption: 'Create new post',
  sharing: 'Sharing',
  done: 'Post shared',
}

let seq = 0

async function toDraft(file: File): Promise<Draft | null> {
  const type = file.type.startsWith('video/') ? 'video' : file.type.startsWith('image/') ? 'image' : null
  if (!type) return null
  const url = URL.createObjectURL(file)
  try {
    let w: number
    let h: number
    if (type === 'image') {
      const img = await loadImage(url)
      w = img.naturalWidth
      h = img.naturalHeight
    } else {
      const v = await loadVideo(url)
      w = v.videoWidth || 9
      h = v.videoHeight || 16
    }
    return { id: `d${++seq}`, file, url, type, w, h, zoom: 1, px: 0, py: 0, filter: 'normal', adjust: { ...DEFAULT_ADJUST }, tags: [] }
  } catch {
    URL.revokeObjectURL(url)
    return null
  }
}

export default function CreateModal({ onClose }: { onClose: () => void }) {
  const me = useMe()
  const showToast = useUI((s) => s.showToast)
  const desktop = useIsDesktop()
  const [step, setStep] = useState<Step>('select')
  const [items, setItems] = useState<Draft[]>([])
  const [active, setActive] = useState(0)
  const [ratioKey, setRatioKey] = useState<RatioKey>('1:1')
  const [cap, setCap] = useState<CaptionState>({ caption: '', location: '', hideLikes: false, commentsOff: false })
  const [discard, setDiscard] = useState<null | 'close' | 'back'>(null)
  const [drag, setDrag] = useState(false)
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const itemsRef = useRef(items)
  itemsRef.current = items

  // Free object URLs on unmount.
  useEffect(() => () => itemsRef.current.forEach((d) => URL.revokeObjectURL(d.url)), [])

  const hasVideo = items.some((d) => d.type === 'video')
  const ratio = hasVideo ? (items[0].w / items[0].h < 1 && ratioKey === 'original' ? 9 / 16 : ratioValue(ratioKey, items[0])) : ratioValue(ratioKey, items[0])
  const dirty = items.length > 0 && step !== 'done'

  const addFiles = async (list: FileList | File[]) => {
    setError('')
    const files = Array.from(list)
    const drafts = (await Promise.all(files.map(toDraft))).filter((d): d is Draft => !!d)
    if (!drafts.length) {
      setError('This file is not supported')
      return
    }
    const video = drafts.find((d) => d.type === 'video')
    let next: Draft[]
    if (video) {
      // A video is posted on its own.
      if (items.length || drafts.length > 1) showToast('Videos are posted on their own, so only the video was added.')
      items.forEach((d) => URL.revokeObjectURL(d.url))
      drafts.filter((d) => d !== video).forEach((d) => URL.revokeObjectURL(d.url))
      next = [video]
      setRatioKey('original')
    } else {
      if (hasVideo) {
        showToast('You can only post one video.')
        drafts.forEach((d) => URL.revokeObjectURL(d.url))
        return
      }
      next = [...items, ...drafts]
      if (next.length > MAX_ITEMS) {
        showToast(`You can only choose ${MAX_ITEMS} or fewer files.`)
        next.slice(MAX_ITEMS).forEach((d) => URL.revokeObjectURL(d.url))
        next = next.slice(0, MAX_ITEMS)
      }
    }
    setItems(next)
    setActive(items.length && !video ? Math.min(items.length, next.length - 1) : 0)
    if (step === 'select') setStep('crop')
  }

  const update = useCallback((i: number, patch: Partial<Draft>) => {
    setItems((list) => list.map((d, j) => (j === i ? { ...d, ...patch } : d)))
  }, [])

  const remove = (i: number) => {
    URL.revokeObjectURL(items[i].url)
    const next = items.filter((_, j) => j !== i)
    setItems(next)
    setActive((a) => Math.max(0, Math.min(a, next.length - 1)))
    if (!next.length) setStep('select')
  }

  const reset = () => {
    items.forEach((d) => URL.revokeObjectURL(d.url))
    setItems([])
    setActive(0)
    setRatioKey('1:1')
    setCap({ caption: '', location: '', hideLikes: false, commentsOff: false })
    setStep('select')
  }

  const requestClose = () => {
    if (step === 'sharing') return
    if (dirty) setDiscard('close')
    else onClose()
  }

  const back = () => {
    if (step === 'crop') setDiscard('back')
    else if (step === 'edit') setStep('crop')
    else if (step === 'caption') setStep('edit')
  }

  const share = async () => {
    setStep('sharing')
    try {
      const media: MediaItem[] = []
      let kind: 'post' | 'reel' = 'post'
      for (const d of items) {
        const tags = d.tags.length ? d.tags : undefined
        if (d.type === 'video') {
          const src = await mediaService.put(d.file)
          const posterBlob = await videoPoster(d.url)
          const poster = posterBlob ? await mediaService.put(posterBlob) : undefined
          const vertical = d.h > d.w
          if (vertical) kind = 'reel'
          media.push({ type: 'video', src, poster, ratio: vertical ? 9 / 16 : d.w / d.h, filter: d.filter, adjust: d.adjust, tags })
        } else {
          const blob = await bakeCrop(d, ratio)
          const src = await mediaService.put(blob)
          media.push({ type: 'image', src, ratio, filter: d.filter, adjust: d.adjust, tags })
        }
      }
      await postService.create({
        authorId: me.id,
        kind,
        media,
        caption: cap.caption.trim(),
        location: cap.location.trim() || undefined,
        hideLikes: cap.hideLikes || undefined,
        commentsOff: cap.commentsOff || undefined,
      })
      setTimeout(() => setStep('done'), 600)
    } catch (e) {
      showToast((e as Error).message || 'Your post could not be shared. Please try again.')
      setStep('caption')
    }
  }

  // Esc closes (asks first when there is unsaved work).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !discard) requestClose()
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  })

  const next = step === 'crop' ? () => setStep('edit') : step === 'edit' ? () => setStep('caption') : step === 'caption' ? share : null
  const nextLabel = step === 'caption' ? 'Share' : 'Next'
  const wide = step === 'edit' || step === 'caption'
  const d = items[active]

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDrag(false)
    if (e.dataTransfer.files.length) void addFiles(e.dataTransfer.files)
  }

  let body: React.ReactNode
  if (step === 'select' || !d) {
    body = (
      <div
        className="flex flex-1 flex-col items-center justify-center gap-4 px-6 md:h-[var(--stage)] md:w-[var(--stage)] md:flex-none"
        onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
        onDragLeave={() => setDrag(false)}
        onDrop={onDrop}
      >
        {error ? (
          <>
            <svg width="96" height="96" viewBox="0 0 96 96" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
              <circle cx="48" cy="48" r="44" />
              <path d="M48 26v30" strokeLinecap="round" />
              <circle cx="48" cy="68" r="2.5" fill="currentColor" stroke="none" />
            </svg>
            <h2 className="text-xl">{error}</h2>
          </>
        ) : (
          <>
            <MediaIllustration active={drag} />
            <h2 className="text-xl">Drag photos and videos here</h2>
          </>
        )}
        <button onClick={() => input.current?.click()} className="mt-2 h-8 rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover">
          {error ? 'Select other files' : 'Select from computer'}
        </button>
      </div>
    )
  } else if (step === 'crop') {
    body = (
      <Split
        stage={
          <CropStep
            items={items}
            active={active}
            setActive={setActive}
            ratio={ratio}
            ratioKey={ratioKey}
            setRatioKey={setRatioKey}
            update={update}
            onAdd={() => input.current?.click()}
            onRemove={remove}
            canAdd={!hasVideo && items.length < MAX_ITEMS}
          />
        }
      />
    )
  } else if (step === 'edit') {
    body = (
      <Split
        stage={
          <div className="relative h-full w-full bg-surface">
            <MediaFrame d={d} ratio={ratio} />
            <CarouselNav n={items.length} index={active} onChange={setActive} />
          </div>
        }
        panel={<EditPanel d={d} update={(p) => update(active, p)} />}
      />
    )
  } else if (step === 'caption') {
    body = <CaptionStep items={items} active={active} setActive={setActive} ratio={ratio} update={update} state={cap} setState={(p) => setCap((c) => ({ ...c, ...p }))} />
  } else {
    body = (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 md:h-[var(--stage)] md:w-[var(--stage)] md:flex-none">
        {step === 'sharing' ? (
          <Spinner size={96} />
        ) : (
          <>
            <SharedCheck />
            <h2 className="text-xl">Your post has been shared.</h2>
          </>
        )}
      </div>
    )
  }

  const stageSize = wide ? 'min(calc(100vh - 140px), calc(100vw - 440px), 855px)' : 'min(calc(100vh - 140px), calc(100vw - 100px), 855px)'

  const panel = (
    <motion.div
      initial={desktop ? { scale: 1.08, opacity: 0 } : { opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.15 }}
      className="flex h-full w-full flex-col overflow-hidden bg-bg md:h-auto md:w-auto md:rounded-xl md:bg-elev"
      style={{ ['--stage' as string]: `max(320px, ${stageSize})` }}
      role="dialog"
      aria-label={TITLES[step]}
    >
      <header className="grid h-11 shrink-0 grid-cols-[64px_1fr_64px] items-center border-b border-sep md:h-[43px]">
        <div className="pl-2">
          {(step === 'crop' || step === 'edit' || step === 'caption') && (
            <button aria-label="Back" className="p-2" onClick={back}>
              <BackIcon size={24} />
            </button>
          )}
          {!desktop && (step === 'select' || step === 'done') && (
            <button aria-label="Close" className="p-2" onClick={requestClose}>
              <CloseIcon size={22} />
            </button>
          )}
        </div>
        <h1 className="truncate text-center text-base font-semibold">{TITLES[step]}</h1>
        <div className="flex justify-end pr-4">
          {next && (
            <button onClick={next} className="text-sm font-semibold text-primary hover:text-link">
              {nextLabel}
            </button>
          )}
        </div>
      </header>
      {body}
    </motion.div>
  )

  return createPortal(
    <>
      <AnimatePresence>
        <motion.div
          className="fixed inset-x-0 top-[var(--sat)] bottom-0 z-[75] flex items-center justify-center bg-bg md:bg-[rgba(0,0,0,.65)]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          onMouseDown={(e) => e.target === e.currentTarget && requestClose()}
        >
          {desktop && (
            <button aria-label="Close" className="absolute top-3 right-3 p-2 text-white" onClick={requestClose}>
              <CloseIcon size={22} />
            </button>
          )}
          {panel}
        </motion.div>
      </AnimatePresence>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/heic,image/heif,image/webp,image/gif,video/mp4,video/quicktime,video/webm"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files?.length) void addFiles(e.target.files)
          e.target.value = ''
        }}
      />
      <ActionMenu
        open={!!discard}
        onClose={() => setDiscard(null)}
        title={
          <div>
            <div className="text-xl">Discard post?</div>
            <div className="mt-1 text-sm text-fg-2">If you leave, your edits won't be saved.</div>
          </div>
        }
        items={[{ label: 'Discard', danger: true, onClick: () => (discard === 'back' ? reset() : onClose()) }]}
      />
    </>,
    document.body,
  )
}
