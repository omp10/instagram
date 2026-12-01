import { useBlackStatusBar } from '../../lib/statusbar'
import { ImagePlus, Palette } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { REF_W, STORY_BGS, textStyle, type StoryText } from '../../components/story/StoryMedia'
import { useIsDesktop } from '../../components/story/useIsDesktop'
import { Avatar } from '../../components/ui/Avatar'
import { CloseIcon } from '../../components/ui/Icons'
import { Spinner } from '../../components/ui/Spinner'
import { mediaService, storyService } from '../../services'
import { useMe } from '../../store/auth'
import { useUI } from '../../store/ui'

const SWATCHES = ['#ffffff', '#000000', '#3897f0', '#70c050', '#fdcb5c', '#fd8d32', '#ed4956', '#d10869', '#a307ba']
const TEXT_SIZE = 28

interface Picked {
  file: File
  url: string
  type: 'image' | 'video'
}

export default function StoryCreatePage() {
  useBlackStatusBar()
  const me = useMe()
  const nav = useNavigate()
  const desktop = useIsDesktop()
  const showToast = useUI((s) => s.showToast)
  const fileRef = useRef<HTMLInputElement>(null)
  const canvasRef = useRef<HTMLDivElement>(null)

  const [picked, setPicked] = useState<Picked | null>(null)
  const [textOnly, setTextOnly] = useState(false)
  const [bgi, setBgi] = useState(0)
  const [text, setText] = useState<StoryText | null>(null)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [color, setColor] = useState('#ffffff')
  const [pill, setPill] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => () => {
    if (picked) URL.revokeObjectURL(picked.url)
  }, [picked])

  const close = () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (idx > 0) nav(-1)
    else nav('/', { replace: true })
  }

  const onFile = (f?: File) => {
    if (!f) return
    const type = f.type.startsWith('video') ? 'video' : f.type.startsWith('image') ? 'image' : null
    if (!type) return showToast('That file type isn\'t supported.')
    setPicked({ file: f, url: URL.createObjectURL(f), type })
    setTextOnly(false)
  }

  const startText = () => {
    setDraft(text?.value ?? '')
    setEditing(true)
  }

  const styled = (value: string, base?: StoryText | null): StoryText => ({
    value,
    color: pill ? (color === '#ffffff' ? '#000000' : '#ffffff') : color,
    bg: pill ? color : undefined,
    x: base?.x ?? 0.5,
    y: base?.y ?? 0.45,
    size: TEXT_SIZE,
  })

  const finishText = () => {
    setEditing(false)
    setText(draft.trim() ? styled(draft.trim(), text) : null)
  }

  // Drag the placed text; a tap without movement re-opens the editor.
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null)
  const tDown = (e: RPointerEvent<HTMLDivElement>) => {
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY, moved: false }
  }
  const tMove = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current
    const r = canvasRef.current?.getBoundingClientRect()
    if (!d || !r || !text) return
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return
    d.moved = true
    const clamp = (v: number) => Math.min(0.95, Math.max(0.05, v))
    setText({ ...text, x: clamp((e.clientX - r.left) / r.width), y: clamp((e.clientY - r.top) / r.height) })
  }
  const tUp = () => {
    const d = drag.current
    drag.current = null
    if (d && !d.moved) {
      if (text) {
        setColor(text.bg ?? text.color)
        setPill(!!text.bg)
      }
      startText()
    }
  }

  const share = async () => {
    if (busy) return
    setBusy(true)
    try {
      const src = picked ? await mediaService.put(picked.file) : ''
      await storyService.add(me.id, {
        src,
        type: picked?.type ?? 'image',
        text: text ?? undefined,
        bg: picked ? undefined : STORY_BGS[bgi],
      })
      nav('/', { replace: true })
      showToast('Added to your story')
    } catch {
      setBusy(false)
      showToast('Couldn\'t share your story. Try again.')
    }
  }

  const hasCanvas = !!picked || textOnly
  const canShare = !!picked || (textOnly && !!text)
  const iconBtn = 'flex h-10 w-10 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm'

  const live: StoryText = styled(draft, text)

  return (
    <div className={`fixed inset-x-0 top-[var(--sat)] bottom-0 z-50 flex items-center justify-center overflow-hidden text-white ${desktop ? 'bg-[#1a1a1a]' : 'bg-black'}`}>
      <input ref={fileRef} type="file" accept="image/*,video/*" hidden onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = '' }} />
      {desktop && (
        <button aria-label="Close" className="absolute top-4 right-4 p-2" onClick={close}>
          <CloseIcon size={28} />
        </button>
      )}

      <div
        ref={canvasRef}
        className={`relative overflow-hidden bg-[#111] select-none [container-type:inline-size] ${desktop ? 'aspect-[9/16] h-[min(90vh,calc((100vw-120px)*16/9))] rounded-lg' : 'h-full w-full'}`}
        style={textOnly && !picked ? { background: STORY_BGS[bgi] } : undefined}
      >
        {/* Media */}
        {picked?.type === 'image' && <img src={picked.url} alt="" className="absolute inset-0 h-full w-full object-cover" draggable={false} />}
        {picked?.type === 'video' && <video src={picked.url} autoPlay loop muted playsInline className="absolute inset-0 h-full w-full object-cover" />}

        {/* Start screen */}
        {!hasCanvas && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-linear-to-b from-[#222] to-[#0b0b0b] px-8 text-center">
            <div className="text-xl font-semibold">Add to your story</div>
            <div className="text-sm text-white/70">Share a photo or video, or start with text.</div>
            <div className="flex gap-3">
              <button className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold hover:bg-primary-hover" onClick={() => fileRef.current?.click()}>
                Select from device
              </button>
              <button className="rounded-lg bg-white/15 px-4 py-2 text-sm font-semibold hover:bg-white/25" onClick={() => { setTextOnly(true); startText() }}>
                Create text
              </button>
            </div>
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between px-8 pb-10">
              <button aria-label="Open gallery" className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg border-2 border-white" onClick={() => fileRef.current?.click()}>
                <ImagePlus size={20} />
              </button>
              <button aria-label="Select from device" className="h-[72px] w-[72px] rounded-full border-[5px] border-white/90 p-1" onClick={() => fileRef.current?.click()}>
                <span className="block h-full w-full rounded-full bg-white" />
              </button>
              <button aria-label="Create text story" className="flex h-10 w-10 items-center justify-center text-xl font-semibold" onClick={() => { setTextOnly(true); startText() }}>
                Aa
              </button>
            </div>
          </div>
        )}

        {/* Placed text */}
        {text && !editing && (
          <div
            className="absolute max-w-[90%] -translate-x-1/2 -translate-y-1/2 cursor-move touch-none rounded-[0.3em] px-[0.35em] py-[0.1em] text-center leading-tight font-semibold break-words whitespace-pre-wrap"
            style={textStyle(text)}
            onPointerDown={tDown}
            onPointerMove={tMove}
            onPointerUp={tUp}
          >
            {text.value}
          </div>
        )}

        {/* Top tools */}
        {!editing && (
          <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between p-3" style={{ paddingTop: 'max(12px, env(safe-area-inset-top))' }}>
            <button aria-label="Close" className={desktop ? 'invisible' : iconBtn} onClick={close}>
              <CloseIcon size={22} />
            </button>
            {hasCanvas && (
              <div className="flex gap-2">
                {textOnly && !picked && (
                  <button aria-label="Change background" className={iconBtn} onClick={() => setBgi((i) => (i + 1) % STORY_BGS.length)}>
                    <Palette size={20} />
                  </button>
                )}
                <button aria-label="Add text" className={`${iconBtn} text-base font-semibold`} onClick={() => {
                  if (text) { setColor(text.bg ?? text.color); setPill(!!text.bg) }
                  startText()
                }}>
                  Aa
                </button>
              </div>
            )}
          </div>
        )}

        {/* Text editor */}
        {editing && (
          <div className="absolute inset-0 z-20 flex flex-col bg-black/50">
            <div className="flex items-center justify-between p-3" style={{ paddingTop: 'max(12px, env(safe-area-inset-top))' }}>
              <button
                aria-label={pill ? 'Remove text background' : 'Add text background'}
                className={`flex h-9 w-9 items-center justify-center rounded-md border-2 border-white text-sm font-bold ${pill ? 'bg-white text-black' : ''}`}
                onClick={() => setPill((p) => !p)}
              >
                A
              </button>
              <button className="text-base font-semibold" onClick={finishText}>Done</button>
            </div>
            <div className="flex flex-1 items-center justify-center px-6">
              <textarea
                autoFocus
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={Math.max(1, draft.split('\n').length)}
                placeholder="Type something…"
                aria-label="Story text"
                className="max-w-full resize-none rounded-[0.3em] px-[0.35em] py-[0.1em] text-center leading-tight font-semibold outline-none placeholder:text-white/60"
                style={{ color: live.color, background: live.bg ?? 'transparent', fontSize: `calc(${TEXT_SIZE} * 100cqw / ${REF_W})`, width: `${Math.max(4, Math.min(18, Math.max(...draft.split('\n').map((l) => l.length)) + 2))}ch` }}
              />
            </div>
            <div className="no-scrollbar flex justify-center gap-2.5 overflow-x-auto px-4 pb-6">
              {SWATCHES.map((c) => (
                <button
                  key={c}
                  aria-label={`Colour ${c}`}
                  onClick={() => setColor(c)}
                  className={`h-7 w-7 shrink-0 rounded-full border-2 ${color === c ? 'scale-110 border-white ring-2 ring-white/40' : 'border-white'}`}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>
        )}

        {/* Share */}
        {hasCanvas && !editing && (
          <div className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-between gap-3 bg-linear-to-t from-black/50 to-transparent px-4 pt-10" style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom))' }}>
            <button aria-label="Pick another" className={iconBtn} onClick={() => fileRef.current?.click()}>
              <ImagePlus size={20} />
            </button>
            <button
              disabled={!canShare || busy}
              onClick={share}
              className="flex h-11 items-center gap-2 rounded-full bg-white pr-5 pl-1.5 text-sm font-semibold text-black disabled:opacity-60"
            >
              {busy ? <span className="flex w-8 justify-center"><Spinner size={18} /></span> : <Avatar src={me.avatar} size={32} />}
              Your story
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
