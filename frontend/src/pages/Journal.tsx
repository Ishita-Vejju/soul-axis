import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { format, subDays, addDays } from 'date-fns'
import Layout from '../components/Layout'
import { getJournals, createJournal, updateJournal } from '../lib/api'

import { toPng } from 'html-to-image'
import jsPDF from 'jspdf'

interface JournalLine {
  text: string
  fontFamily?: string
  color?: string
}

// ───────────────────────── Static config ─────────────────────────

const STICKER_CATEGORIES: Record<string, string[]> = {
  celestial: ['✨', '🌟', '💫', '🌙', '☀️', '🪐', '☄️', '🔮', '🌠', '🌌', '⭐', '🌗'],
  moods: ['😊', '🥰', '😎', '🥺', '🤯', '😴', '🧘', '🧠', '🔥', '😇', '🥹', '🤍'],
  nature: ['🌸', '🌹', '🍀', '🍂', '🍄', '🌵', '🌴', '🌊', '🌻', '🍃', '🌾', '🌼'],
  animals: ['🐱', '🐶', '🦊', '🐰', '🐼', '🐨', '🦄', '🦁', '🦉', '🐢', '🐝', '🦋'],
  deco: ['💖', '🎀', '💎', '🚀', '🛡️', '👑', '🔑', '🎨', '🎵', '📌', '🕊️', '🧿', '🎈'],
  food: ['☕', '🍓', '🍵', '🍯', '🧁', '🍪', '🥐', '🍫', '🍎', '🍉', '🍩', '🥗', '🍕', '🍔', '🍟', '🌭', '🥪', '🥙', '🌮', '🌯', '🥘', '🍝', '🍜', '🍲', '🍛', '🍣', '🍱', '🥟', '🦪', '🍤', '🍙', '🍚', '🍘', '🍥', '🥠', '🥮', '🍢', '🍡', '🍧', '🍨', '🍦', '🥧', '🍰', '🎂', '🍮', '🍭', '🍬', '🍿', '🌰', '🥜'],
  hearts: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟'],
  similies: ['😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '🥲', '🥹', '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘'],
  person: ['👶', '👧', '🧒', '👦', '👩', '🧑', '👨', '👩‍🦱', '🧑‍🦱', '👨‍🦱', '👩‍🦰', '🧑‍🦰', '👨‍🦰', '👱‍♀️', '👱', '👱‍♂️', '👵', '🧓', '👴'],
  hands: ['👋', '🤚', '🖐️', '✋', '🖖', '👌', '🤌', '🤏', '✌️', '🤞', '🫰', '🤟', '🤘', '🤙', '👈', '👉', '👇', '☝️', '👍', '👎', '✊', '👊', '🤛', '🤜', '👏', '🙌', '👐', '🤲', '🤝', '🙏', '✍️', '💅', '🤳', '💪'],
  places: ['🗺️', '🗾', '🏔️', '⛰️', '🌋', '🗻', '🏕️', '🏖️', '🏝️', '🏞️', '🏟️', '🏛️', '🏗️', '🧱', '🏘️', '🏠', '🏡'],
  symbols: ['💘', '☮️', '✝️', '☪️', '🕉️', '🕎', '☯️', '☦️', '🛐', '⛎', '♈', '♉', '♊', '♋', '♌', '♍'],
  stars: ['⭐', '✨', '🌟', '💫', '🌠', '🌃', '🌌', '✴️', '✳️', '☄️', '🪐'],
  objects: ['⌚', '📱', '📲', '💻', '⌨️', '🖥️', '🖨️', '🖱️', '🎛️', '🎞️', '📷', '📸', '📹', '🎥', '📽️', '🎞️', '📞'],
  transport: ['🚗', '🚕', '🚙', '🚌', '🚎', '🏎️', '🚓', '🚑', '🚒', '🚐', '🛻', '🚚', '🚛', '🚜', '🏎️', '🏍️', '🛵', '🚲'],
  work: ['💼', '📁', '📂', '🗂️', '📅', '📆', '🗒️', '🗓️', '📇', '📈', '📉', '📊', '📋', '📌', '📍', '📎', '🖇️', '📏'],
  plants: ['🌱', '🪴', '🌲', '🌳', '🌴', '🌵', '🌾', '🌿', '☘️', '🍀', '🍁', '🍂', '🍃', '🍄', '🌰', '🌹', '🪵'],
  winter: ['⛄', '❄️', '🌨️', '🥶', '🧣', '🧤', '🧦', '⛷️', '🏂', '🛷', '🥌', '⛸️', '🏔️'],
  sunny: ['☀️', '🌞', '😎', '🏖️', '🍦', '🍹', '🌅', '🌇', '🌻', '🧢', '🕶️', '🥵'],
  rainy: ['🌧️', '⛈️', '🌦️', '☔', '💧', '💨', '⚡', '🐸', '🐌', '🌈', '🌫️', '🌂'],
  celebrations: ['🎉', '🎊', '🎈', '🎂', '🥳', '🎁', '🎀', '🥂', '🎆', '🎇', '🪩', '🎄', '🎃'],
  reflections: ['🪞', '🌊', '💎', '🔮', '🕶️', '👓', '🛡️', '🧪', '🔭', '🔬', '🧊', '🧴'],
  Combo: ['🩰✨🕊️', '📜🕯️🎻', '🍄🌿🐸', '🎀🧁🪞', '🌊🌴🐬', '⚡🤖👾', '🔮🌙🐈‍⬛', '🌷🤌🏼🩷', '☕📚🧥', '🧸🤍☁️']
}

const BOOK_COLORS = [
  { hex: '#4C1D95', name: 'Royal Purple' },
  { hex: '#991B1B', name: 'Crimson' },
  { hex: '#065F46', name: 'Forest Green' },
  { hex: '#1E3A8A', name: 'Ocean Blue' },
  { hex: '#78350F', name: 'Leather Brown' },
  { hex: '#E8D7FF', name: 'Pastel Mauve' },
  { hex: '#FBCFE8', name: 'Pastel Pink' },
  { hex: '#A7F3D0', name: 'Pastel Green' },
  { hex: '#BFDBFE', name: 'Pastel Blue' },
  { hex: '#FEF3C7', name: 'Pastel Yellow' }
]

const PAGE_COLORS = [
  { hex: '#FAF8F5', name: 'Alabaster' },
  { hex: '#FFFDD0', name: 'Cream' },
  { hex: '#F5E6D3', name: 'Parchment' },
  { hex: '#F1F5F9', name: 'Slate Ice' },
  { hex: '#FFFFFF', name: 'Pure White' },
  { hex: '#FAF5FF', name: 'Lavender Mist' },
  { hex: '#FFF5F7', name: 'Pastel Rose' },
  { hex: '#F6FFFA', name: 'Mint Cream' },
  { hex: '#F5FAFF', name: 'Sky Cream' },
  { hex: '#FFFDF5', name: 'Peach Parchment' }
]

const PAGE_STYLES = ['ruled', 'grided', 'dotted', 'plain', 'bordered'] as const
type PageStyleType = typeof PAGE_STYLES[number]

const FONTS = [
  { label: 'Patrick Hand', value: "'Patrick Hand', cursive" },
  { label: 'Caveat', value: "'Caveat', cursive" },
  { label: 'Indie Flower', value: "'Indie Flower', cursive" },
  { label: 'Great Vibes', value: "'Great Vibes', cursive" },
  { label: 'Sacramento', value: "'Sacramento', cursive" },
  { label: 'Pacifico', value: "'Pacifico', cursive" },
  { label: 'Dancing Script', value: "'Dancing Script', cursive" },
  { label: 'Satisfy', value: "'Satisfy', cursive" },
  { label: 'Courgette', value: "'Courgette', cursive" },
  { label: 'Special Elite', value: "'Special Elite', monospace" },
  { label: 'VT323', value: "'VT323', monospace" },
  { label: 'Press Start 2P', value: "'Press Start 2P', monospace" },
  { label: 'Playfair Display', value: "'Playfair Display', serif" },
  { label: 'EB Garamond', value: "'EB Garamond', serif" },
  { label: 'Quicksand', value: "'Quicksand', sans-serif" },
  { label: 'Courier Prime', value: "'Courier Prime', monospace" }
]

const INK_COLORS = [
  { hex: '#1A1A1A', name: 'Ink Black' },
  { hex: '#1D4ED8', name: 'Ocean Blue' },
  { hex: '#B91C1C', name: 'Crimson Red' },
  { hex: '#047857', name: 'Emerald Green' },
  { hex: '#6D28D9', name: 'Royal Violet' },
  { hex: '#BE185D', name: 'Rose Pink' },
  { hex: '#A16207', name: 'Bronze Amber' },
  { hex: '#0F766E', textBehavior: 'unset', name: 'Teal Ink' },
  { hex: '#475569', name: 'Slate Grey' }
]

const MOODS = [
  { emoji: '☀️', label: 'Happy' },
  { emoji: '🧘', label: 'Calm' },
  { emoji: '⚡', label: 'Energetic' },
  { emoji: '🎯', label: 'Focused' },
  { emoji: '💆🏼', label: 'Relaxed' },
  { emoji: '📈', label: 'Productive' }
]

const getTodayStr = () => format(new Date(), 'yyyy-MM-dd')
const ruledBg = 'repeating-linear-gradient(transparent, transparent 27px, rgba(26,26,26,0.12) 27px, rgba(26,26,26,0.12) 28px)'
const gridBg = 'linear-gradient(rgba(26,26,26,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(26,26,26,0.08) 1px, transparent 1px)'
const dottedBg = 'radial-gradient(rgba(26,26,26,0.15) 1.5px, transparent 1.5px)'

const lineHeightFor = (style: PageStyleType) => (style === 'ruled' || style === 'grided' || style === 'dotted' ? '28px' : '1.7')

const SETTINGS_KEY = 'axisJournal.bookSettings.v1'

type BookSettings = {
  bookColor: string
  pageColor: string
  pageStyle: PageStyleType
  fontFamily: string
}

const DEFAULT_SETTINGS: BookSettings = {
  bookColor: '#E8D7FF',
  pageColor: '#FAF5FF',
  pageStyle: 'ruled',
  fontFamily: FONTS[0].value
}

type StickerItem = {
  id: string
  kind: 'emoji' | 'image'
  value: string
  x: number
  y: number
  size: number
  rotation: number
}

type ActiveStamp = { kind: 'emoji' | 'image'; value: string } | null

export default function Journal() {
  const [entries, setEntries] = useState<any[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [activeDate, setActiveDate] = useState('')
  const [turnDirection, setTurnDirection] = useState<'next' | 'prev'>('next')

  const [settings, setSettings] = useState<BookSettings>(DEFAULT_SETTINGS)
  const { bookColor, pageColor, pageStyle, fontFamily } = settings
  const updateSettings = (patch: Partial<BookSettings>) => setSettings(prev => ({ ...prev, ...patch }))

  // Hydrate settings and date safely on mount
  useEffect(() => {
    setActiveDate(getTodayStr())
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(SETTINGS_KEY)
        if (raw) setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(raw) })
      } catch {
        /* ignore fallback */
      }
    }
    loadJournals()
  }, [])

  useEffect(() => {
    if (activeDate) {
      try {
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
      } catch {
        /* ignore */
      }
    }
  }, [settings, activeDate])

  const [showCustomize, setShowCustomize] = useState(false)
  const [showStickers, setShowStickers] = useState(false)
  const [stickerTab, setStickerTab] = useState('celestial')
  const [activeStamp, setActiveStamp] = useState<ActiveStamp>(null)

  const [entryExists, setEntryExists] = useState(false)
  const [entryId, setEntryId] = useState<number | null>(null)
  const [title, setTitle] = useState('')
  const [lines, setLines] = useState<JournalLine[]>([{ text: '' }])
  const [focusedLineIndex, setFocusedLineIndex] = useState<number | null>(null)
  const [showLineToolbar, setShowLineToolbar] = useState(false)
  const [reflection, setReflection] = useState('')
  const [moodScore, setMoodScore] = useState(7)
  const [moodEmoji, setMoodEmoji] = useState('🧘')
  const [isLocked, setIsLocked] = useState(false)

  const [leftStickers, setLeftStickers] = useState<StickerItem[]>([])
  const [rightStickers, setRightStickers] = useState<StickerItem[]>([])
  const [selected, setSelected] = useState<{ side: 'left' | 'right'; id: string } | null>(null)

  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [exporting, setExporting] = useState(false)

  const leftPageRef = useRef<HTMLDivElement>(null)
  const rightPageRef = useRef<HTMLDivElement>(null)
  const spreadRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const wheelLock = useRef(false)
  const dragRef = useRef<{ side: 'left' | 'right'; id: string } | null>(null)

  const loadJournals = async () => {
    try {
      const res = await getJournals()
      setEntries(res.data || [])
    } catch (err) {
      console.error('Failed to load journals', err)
    }
  }

  useEffect(() => {
    if (!activeDate) return
    const entry = entries.find(e => e.date === activeDate)
    if (entry) {
      setEntryExists(true)
      setEntryId(entry.id)
      setTitle(entry.title || '')
      const rawContent = entry.content || ''

      let parsedLines: JournalLine[] = []
      try {
        if (rawContent.startsWith('[') && rawContent.endsWith(']')) {
          parsedLines = JSON.parse(rawContent)
        }
      } catch (e) {
        /* fallback */
      }
      if (parsedLines.length === 0) {
        parsedLines = rawContent.split('\n').map((l: string) => ({ text: l }))
      }
      setLines(parsedLines.length > 0 ? parsedLines : [{ text: '' }])

      setReflection(entry.reflection || '')
      setMoodScore(entry.mood_score || 7)
      setMoodEmoji(entry.mood_emoji || '🧘')
      setIsLocked(entry.is_locked || false)

      try {
        const parsed = entry.stickers ? JSON.parse(entry.stickers) : { left: [], right: [] }
        setLeftStickers(parsed.left || [])
        setRightStickers(parsed.right || [])
      } catch {
        setLeftStickers([])
        setRightStickers([])
      }
    } else {
      setEntryExists(false)
      setEntryId(null)
      setTitle('')
      setLines([{ text: '' }])
      setReflection('')
      setMoodScore(7)
      setMoodEmoji('🧘')
      setIsLocked(false)
      setLeftStickers([])
      setRightStickers([])
    }
    setSelected(null)
  }, [activeDate, entries])

  // Trigger manual scroll adjustments for inputs during entry modifications
  useEffect(() => {
    lines.forEach((_, idx) => {
      const textarea = document.getElementById(`journal-line-${idx}`) as HTMLTextAreaElement | null
      if (textarea) {
        textarea.style.height = 'auto'
        textarea.style.height = `${textarea.scrollHeight}px`
      }
    })
  }, [lines, isOpen])

  const handleSavePage = async () => {
    setSaving(true)
    setSaveMessage('')

    const payload = {
      date: activeDate,
      title,
      content: JSON.stringify(lines),
      reflection,
      mood_score: moodScore,
      mood_emoji: moodEmoji,
      stickers: JSON.stringify({ left: leftStickers, right: rightStickers }),
      page_style: JSON.stringify(settings)
    }

    try {
      if (entryExists && entryId) {
        await updateJournal(entryId, payload)
      } else {
        await createJournal(payload)
      }
      setSaveMessage('Page saved successfully!')
      await loadJournals()
      setTimeout(() => setSaveMessage(''), 3000)
    } catch (err: any) {
      setSaveMessage(err.response?.data?.detail || 'Failed to save journal page.')
    } finally {
      setSaving(false)
    }
  }

  const handleLockToggle = async () => {
    if (!entryExists || !entryId) {
      alert('Save your page before locking it.')
      return
    }
    try {
      const nextLocked = !isLocked
      await updateJournal(entryId, { is_locked: nextLocked })
      setIsLocked(nextLocked)
      await loadJournals()
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to lock page.')
    }
  }

  const handleLineChange = (idx: number, val: string) => {
    if (isLocked) return
    setLines(prev => {
      const next = [...prev]
      next[idx] = { ...next[idx], text: val }
      return next
    })
  }

  const focusLine = (idx: number, cursorPosition?: number) => {
    setTimeout(() => {
      const input = document.getElementById(`journal-line-${idx}`) as HTMLTextAreaElement | null
      if (input) {
        input.focus()
        if (typeof cursorPosition === 'number') {
          input.setSelectionRange(cursorPosition, cursorPosition)
        }
      }
    }, 10)
  }

  const handleLineKeyDown = (idx: number) => (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (isLocked) return
    const input = e.currentTarget
    const selectionStart = input.selectionStart ?? 0
    const val = input.value

    if (e.key === 'Enter') {
      e.preventDefault()
      const leftText = val.slice(0, selectionStart)
      const rightText = val.slice(selectionStart)

      setLines(prev => {
        const next = [...prev]
        const currentLineStyles = next[idx] || {}
        next[idx] = { ...currentLineStyles, text: leftText }
        next.splice(idx + 1, 0, {
          text: rightText,
          fontFamily: currentLineStyles.fontFamily || fontFamily,
          color: currentLineStyles.color || undefined
        })
        return next
      })
      focusLine(idx + 1, 0)
    } else if (e.key === 'Backspace' && selectionStart === 0) {
      if (idx > 0) {
        e.preventDefault()
        const prevLine = lines[idx - 1]
        const prevText = prevLine.text
        
        setLines(prev => {
          const next = [...prev]
          next[idx - 1] = { ...next[idx - 1], text: prevText + val }
          next.splice(idx, 1)
          return next
        })
        focusLine(idx - 1, prevText.length)
      }
    } else if (e.key === 'ArrowUp') {
      if (idx > 0) {
        e.preventDefault()
        focusLine(idx - 1, selectionStart)
      }
    } else if (e.key === 'ArrowDown') {
      if (idx < lines.length - 1) {
        e.preventDefault()
        focusLine(idx + 1, selectionStart)
      }
    }
  }

  const listSetter = (side: 'left' | 'right') => (side === 'left' ? setLeftStickers : setRightStickers)
  const listOf = (side: 'left' | 'right') => (side === 'left' ? leftStickers : rightStickers)

  const placeStamp = (side: 'left' | 'right', clientX: number, clientY: number) => {
    if (!activeStamp || isLocked) return
    const targetRef = side === 'left' ? leftPageRef : rightPageRef
    if (!targetRef.current) return

    const rect = targetRef.current.getBoundingClientRect()
    const x = ((clientX - rect.left) / rect.width) * 100
    const y = ((clientY - rect.top) / rect.height) * 100
    
    const newSticker: StickerItem = {
      id: String(Date.now() + Math.random()),
      kind: activeStamp.kind,
      value: activeStamp.value,
      x: Math.min(Math.max(x, 4), 96),
      y: Math.min(Math.max(y, 4), 96),
      size: activeStamp.kind === 'emoji' ? 44 : 150,
      rotation: 0
    }

    listSetter(side)(prev => [...prev, newSticker])
    setActiveStamp(null)
    setSelected({ side, id: newSticker.id })
  }

  const handlePageClick = (side: 'left' | 'right') => (e: React.MouseEvent<HTMLDivElement>) => {
    if (!activeStamp) {
      setSelected(null)
      return
    }
    e.stopPropagation()
    placeStamp(side, e.clientX, e.clientY)
  }

  const handleDrop = (side: 'left' | 'right') => (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    if (isLocked) return
    const file = e.dataTransfer.files?.[0]
    if (!file || !file.type.startsWith('image/')) return
    
    const ref = side === 'left' ? leftPageRef : rightPageRef
    if (!ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    
    const reader = new FileReader()
    reader.onload = () => {
      const newSticker: StickerItem = {
        id: String(Date.now() + Math.random()),
        kind: 'image',
        value: reader.result as string,
        x: Math.min(Math.max(x, 4), 96),
        y: Math.min(Math.max(y, 4), 96),
        size: 150,
        rotation: 0
      }
      listSetter(side)(prev => [...prev, newSticker])
      setSelected({ side, id: newSticker.id })
    }
    reader.readAsDataURL(file)
  }

  const handlePhotoPicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setActiveStamp({ kind: 'image', value: reader.result as string })
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  const startDrag = (side: 'left' | 'right', id: string) => (e: React.MouseEvent) => {
    e.stopPropagation()
    if (isLocked) return
    setSelected({ side, id })
    dragRef.current = { side, id }
    window.addEventListener('mousemove', onDragMove)
    window.addEventListener('mouseup', onDragEnd)
  }

  const onDragMove = (e: MouseEvent) => {
    const drag = dragRef.current
    if (!drag) return
    const ref = drag.side === 'left' ? leftPageRef : rightPageRef
    if (!ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const x = Math.min(Math.max(((e.clientX - rect.left) / rect.width) * 100, 4), 96)
    const y = Math.min(Math.max(((e.clientY - rect.top) / rect.height) * 100, 4), 96)
    listSetter(drag.side)(prev => prev.map(s => (s.id === drag.id ? { ...s, x, y } : s)))
  }

  const onDragEnd = () => {
    dragRef.current = null
    window.removeEventListener('mousemove', onDragMove)
    window.removeEventListener('mouseup', onDragEnd)
  }

  const startTouchDrag = (side: 'left' | 'right', id: string) => (e: React.TouchEvent) => {
    e.stopPropagation()
    if (isLocked) return
    setSelected({ side, id })
    dragRef.current = { side, id }
    window.addEventListener('touchmove', onTouchDragMove, { passive: false })
    window.addEventListener('touchend', onTouchDragEnd)
  }

  const onTouchDragMove = (e: TouchEvent) => {
    const drag = dragRef.current
    if (!drag) return
    const ref = drag.side === 'left' ? leftPageRef : rightPageRef
    if (!ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const touch = e.touches[0]
    const x = Math.min(Math.max(((touch.clientX - rect.left) / rect.width) * 100, 4), 96)
    const y = Math.min(Math.max(((touch.clientY - rect.top) / rect.height) * 100, 4), 96)
    listSetter(drag.side)(prev => prev.map(s => (s.id === drag.id ? { ...s, x, y } : s)))
  }

  const onTouchDragEnd = () => {
    dragRef.current = null
    window.removeEventListener('touchmove', onTouchDragMove)
    window.removeEventListener('touchend', onTouchDragEnd)
  }

  const resizeSelected = (size: number) => {
    if (!selected) return
    listSetter(selected.side)(prev => prev.map(s => (s.id === selected.id ? { ...s, size } : s)))
  }

  const deleteSelected = () => {
    if (!selected) return
    listSetter(selected.side)(prev => prev.filter(s => s.id !== selected.id))
    setSelected(null)
  }

  const rotateSelected = (deg: number) => {
    if (!selected) return
    listSetter(selected.side)(prev => prev.map(s => (s.id === selected.id ? { ...s, rotation: (s.rotation + deg) % 360 } : s)))
  }

  const goToDate = (dateStr: string, direction: 'next' | 'prev') => {
    setTurnDirection(direction)
    setActiveDate(dateStr)
  }
  const handlePrevPage = () => {
    if (!activeDate) return
    goToDate(format(subDays(new Date(activeDate), 1), 'yyyy-MM-dd'), 'prev')
  }
  const handleNextPage = () => {
    if (!activeDate) return
    goToDate(format(addDays(new Date(activeDate), 1), 'yyyy-MM-dd'), 'next')
  }

  const handlePageWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!e.altKey && !e.shiftKey) return
    if (wheelLock.current || Math.abs(e.deltaY) < 12) return
    wheelLock.current = true
    e.deltaY > 0 ? handleNextPage() : handlePrevPage()
    setTimeout(() => (wheelLock.current = false), 350)
  }

  const openBook = () => {
    setActiveDate(getTodayStr())
    setIsOpen(true)
  }

  const handleExport = async (kind: 'png' | 'pdf') => {
    if (!spreadRef.current) return
    setExporting(true)
    setSelected(null)
    try {
      await new Promise(r => setTimeout(r, 100))
      const dataUrl = await toPng(spreadRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        filter: node => !(node instanceof HTMLElement && node.classList.contains('no-export'))
      })

      if (kind === 'png') {
        const link = document.createElement('a')
        link.download = `journal-${activeDate}.png`
        link.href = dataUrl
        link.click()
      } else {
        const img = new Image()
        img.src = dataUrl
        await new Promise(res => { img.onload = res })
        const pdf = new jsPDF({
          orientation: img.width > img.height ? 'landscape' : 'portrait',
          unit: 'px',
          format: [img.width, img.height]
        })
        pdf.addImage(dataUrl, 'PNG', 0, 0, img.width, img.height)
        pdf.save(`journal-${activeDate}.pdf`)
      }
    } catch (err) {
      console.error('Export failed', err)
      alert('Could not export this page — check console details.')
    } finally {
      setExporting(false)
    }
  }

  const pageVariants = {
    enter: (dir: 'next' | 'prev') => ({
      rotateY: dir === 'next' ? 90 : -90,
      opacity: 0,
      transformOrigin: dir === 'next' ? 'left center' : 'right center',
      zIndex: 1
    }),
    center: {
      rotateY: 0,
      opacity: 1,
      transformOrigin: 'left center',
      zIndex: 2
    },
    exit: (dir: 'next' | 'prev') => ({
      rotateY: dir === 'next' ? -90 : 90,
      opacity: 0,
      transformOrigin: dir === 'next' ? 'left center' : 'right center',
      zIndex: 0
    })
  }

  const leftPageSurfaceStyle = {
    backgroundColor: pageColor,
    color: '#000000',
    fontFamily,
    backgroundImage:
      pageStyle === 'ruled' ? ruledBg :
      pageStyle === 'grided' ? gridBg :
      pageStyle === 'dotted' ? dottedBg : undefined,
    backgroundSize:
      pageStyle === 'ruled' ? '100% 28px' :
      pageStyle === 'grided' || pageStyle === 'dotted' ? '28px 28px' : undefined,
    backgroundPosition: pageStyle === 'ruled' ? '0 38px' : undefined
  } as React.CSSProperties

  const rightPageSurfaceStyle = {
    backgroundColor: pageColor,
    color: '#000000',
    fontFamily
  } as React.CSSProperties

  const renderStickers = (side: 'left' | 'right') =>
    listOf(side).map(s => {
      const isSelected = selected?.side === side && selected.id === s.id
      return (
        <div
          key={s.id}
          className="absolute z-20 flex-shrink-0"
          style={{ 
            left: `${s.x}%`, 
            top: `${s.y}%`, 
            transform: `translate(-50%, -50%) rotate(${s.rotation || 0}deg)`,
            width: `${s.size}px`,
            minWidth: `${s.size}px`,
            maxWidth: `${s.size}px`
          }}
        >
          <div
            onMouseDown={startDrag(side, s.id)}
            onTouchStart={startTouchDrag(side, s.id)}
            onClick={e => {
              e.stopPropagation()
              setSelected({ side, id: s.id })
            }}
            className={`select-none transition-transform w-full h-full ${isLocked ? 'cursor-default' : 'cursor-grab active:cursor-grabbing'} ${
              isSelected ? 'ring-2 ring-purple/70 rounded-lg shadow-md' : 'hover:scale-105'
            }`}
          >
            {s.kind === 'emoji' ? (
              <span style={{ fontSize: `${s.size}px`, lineHeight: 1, display: 'block' }} className="whitespace-nowrap select-none text-center">{s.value}</span>
            ) : (
              <img
                src={s.value}
                draggable={false}
                style={{ width: '100%', height: 'auto', borderRadius: 6, boxShadow: '0 4px 12px rgba(0,0,0,0.25)', display: 'block' }}
                alt="memory sticker"
              />
            )}
          </div>

          {isSelected && !isLocked && (
            <div
              className="no-export absolute left-1/2 -translate-x-1/2 -top-2 -translate-y-full z-40 bg-black/85 text-white rounded-xl px-2.5 py-1.5 flex items-center gap-2 shadow-lg whitespace-nowrap"
              onMouseDown={e => e.stopPropagation()}
              onClick={e => e.stopPropagation()}
            >
              <span className="text-[8px] font-mono uppercase text-white/60">Size</span>
              <input
                type="range"
                min={s.kind === 'emoji' ? 24 : 60}
                max={s.kind === 'emoji' ? 96 : 360}
                value={s.size}
                onChange={e => resizeSelected(Number(e.target.value))}
                className="w-16 accent-purple"
              />

              <div className="flex items-center gap-1 border-l border-white/20 pl-1.5">
                <button onClick={() => rotateSelected(-15)} className="text-[11px] hover:text-purple text-white/80 p-0.5 cursor-pointer">↶</button>
                <button onClick={() => rotateSelected(15)} className="text-[11px] hover:text-purple text-white/80 p-0.5">↷</button>
              </div>

              <button onClick={deleteSelected} className="text-[10px] text-red-300 hover:text-red-200 font-bold border-l border-white/20 pl-1.5 cursor-pointer">
                ✕
              </button>
            </div>
          )}
        </div>
      )
    })

  return (
    <Layout>
      <div className="max-w-6xl mx-auto space-y-6 pb-12 font-body selection:bg-purple/20">
        {/* Header */}
        <div className="flex justify-between items-center pb-4 border-b border-border">
          <div>
            <h1 className="font-display text-3xl font-bold text-white">Axis Journal</h1>
            <p className="text-xs text-fog mt-1 uppercase tracking-widest font-mono">
              Turning reflections into tangible progress
            </p>
          </div>
          {isOpen && (
            <button
              onClick={() => {
                setIsOpen(false)
                setActiveStamp(null)
                setSelected(null)
              }}
              className="bg-surface hover:bg-border text-mist border border-border px-4 py-2 rounded-xl text-xs font-mono uppercase tracking-wider transition-colors cursor-pointer"
            >
              Close Book
            </button>
          )}
        </div>

        <div className="flex justify-center items-center py-6 min-h-[80vh] relative" style={{ perspective: '2400px' }}>
          <AnimatePresence mode="wait">
            {!isOpen ? (
              <motion.div
                key="closed-book"
                initial={{ opacity: 0, scale: 0.92, rotateY: 20 }}
                animate={{ opacity: 1, scale: 1, rotateY: 0 }}
                exit={{ opacity: 0, scale: 0.9, rotateY: -100 }}
                transition={{ duration: 0.55, ease: [0.4, 0, 0.2, 1] }}
                whileHover={{ rotateY: -10, rotateX: 3 }}
                onClick={openBook}
                style={{
                  backgroundColor: bookColor,
                  backgroundImage: 'radial-gradient(ellipse at top left, rgba(255,255,255,0.18), transparent)',
                  boxShadow:
                    '0 25px 50px -12px rgba(0,0,0,0.5), 10px 10px 30px rgba(0,0,0,0.3), inset 2px 2px 5px rgba(255,255,255,0.2), inset -6px -6px 16px rgba(0,0,0,0.25)',
                  transformStyle: 'preserve-3d'
                }}
                className="w-full max-w-sm h-[500px] rounded-[1.5rem] cursor-pointer flex flex-col justify-between p-8 relative shadow-2xl"
              >
                <div className="absolute left-0 top-0 bottom-0 w-6 bg-gradient-to-r from-black/35 via-black/10 to-transparent rounded-l-[1.5rem]" />
                <div className="absolute left-6 top-0 bottom-0 w-[1px] bg-white/10" />
                <div className="absolute inset-4 border border-black/10 rounded-[1.2rem] pointer-events-none" />
                <div className="absolute top-0 right-10 w-6 h-36 bg-gradient-to-b from-purple to-glow rounded-b shadow-md" />
                <div className="relative z-10 flex flex-col items-center justify-center h-full pt-16 space-y-4 text-center">
                  <span className="text-4xl text-black/40">◈</span>
                  <h2 className="text-4xl font-extrabold tracking-widest text-black/85 font-display drop-shadow">JOURNAL</h2>
                  <p className="text-[10px] font-mono uppercase tracking-[0.25em] text-black/60 font-semibold">Soul Axis Reflects</p>
                </div>
                <div className="relative z-10 text-center text-black/60 text-xs font-semibold uppercase tracking-wider font-mono">
                  Click to open
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="opened-book"
                initial={{ opacity: 0, rotateY: 95, scale: 0.98 }}
                animate={{ opacity: 1, rotateY: 0, scale: 1.06 }}
                exit={{ opacity: 0, rotateY: 95, scale: 0.98 }}
                transition={{ duration: 0.55, ease: [0.4, 0, 0.2, 1] }}
                style={{ transformStyle: 'preserve-3d' }}
                className="w-full max-w-6xl relative"
              >
                {/* Nav items */}
                <div className="no-export flex justify-between items-center mb-3 px-2">
                  <button
                    onClick={handlePrevPage}
                    className="bg-surface hover:bg-border text-mist text-xs font-semibold px-3 py-1.5 rounded-lg border border-border cursor-pointer transition-colors"
                  >
                    ◀ Previous
                  </button>
                  <div className="flex items-center gap-3">
                    <input
                      type="date"
                      value={activeDate}
                      max={getTodayStr()}
                      onChange={e => goToDate(e.target.value, e.target.value > activeDate ? 'next' : 'prev')}
                      className="bg-void text-glow font-mono text-xs font-bold border border-border px-3 py-1 rounded-lg outline-none"
                    />
                    <span className="text-[9px] text-fog/70 italic hidden sm:inline">scroll pages to flip days</span>
                  </div>
                  <button
                    onClick={handleNextPage}
                    className="bg-surface hover:bg-border text-mist text-xs font-semibold px-3 py-1.5 rounded-lg border border-border cursor-pointer transition-colors"
                  >
                    Next ▶
                  </button>
                </div>

                <div
                  className="rounded-[1.5rem] md:rounded-[2.5rem] p-2.5 sm:p-6 shadow-2xl relative opened-book-bg"
                  style={{
                    '--book-color': bookColor,
                    '--book-color-25': `${bookColor}25`,
                  } as React.CSSProperties}
                >
                  <div className="absolute left-1/2 top-4 bottom-4 w-10 -ml-5 bg-gradient-to-r from-transparent via-black/30 to-transparent pointer-events-none z-20 hidden md:block" />

                  <div ref={spreadRef} className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10 items-stretch">
                    
                    {/* LEFT PAGE */}
                    <div 
                      ref={leftPageRef} 
                      onClick={handlePageClick('left')} 
                      onWheel={handlePageWheel} 
                      onDragOver={e => e.preventDefault()} 
                      onDrop={handleDrop('left')} 
                      style={{ ...leftPageSurfaceStyle, lineHeight: lineHeightFor(pageStyle) }} 
                      className={`relative h-[450px] md:h-[600px] rounded-2xl p-6 shadow-lg overflow-hidden select-none ${ pageStyle === 'bordered' ? 'border-[3px] border-double border-purple/35' : '' } ${activeStamp ? 'cursor-crosshair' : 'cursor-default'}`}
                    >
                      {activeStamp && (
                        <div className="absolute inset-0 z-30 bg-purple/5 cursor-crosshair" />
                      )}

                      {leftStickers.length === 0 && ( 
                        <div className="relative z-0 h-full flex flex-col items-center justify-center text-center px-6 opacity-50 pointer-events-none"> 
                          <span className="text-3xl mb-2">🖼️</span> 
                          <p className="text-xs font-semibold">Memory Page</p> 
                          <p className="text-[11px] mt-1 max-w-[220px]"> 
                            Drag a photo here, or use the sticker drawer in the corner, to decorate this spread. 
                          </p> 
                        </div> 
                      )} 
                      {renderStickers('left')} 
                    </div>

                    {/* RIGHT PAGE */}
                    <div
                      ref={rightPageRef}
                      onClick={handlePageClick('right')}
                      onWheel={handlePageWheel}
                      onDragOver={e => e.preventDefault()}
                      onDrop={handleDrop('right')}
                      className="relative h-[450px] md:h-[600px]"
                      style={{ perspective: '1600px' }}
                    >
                      <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoPicked} className="hidden" />
                      <AnimatePresence custom={turnDirection}>
                        <motion.div
                          key={activeDate}
                          custom={turnDirection}
                          variants={pageVariants}
                          initial="enter"
                          animate="center"
                          exit="exit"
                          transition={{ duration: 0.45, ease: [0.4, 0, 0.2, 1] }}
                          style={{ ...rightPageSurfaceStyle, boxShadow: '0 18px 35px -10px rgba(0,0,0,0.45)' }}
                          className={`absolute inset-0 h-full rounded-2xl p-6 flex flex-col justify-between overflow-hidden select-none ${
                            pageStyle === 'bordered' ? 'border-[3px] border-double border-purple/35' : ''
                          } ${activeStamp ? 'cursor-crosshair' : 'cursor-default'}`}
                        >
                          <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-black/15 to-transparent pointer-events-none animate-none" />

                          {activeStamp && (
                            <div className="absolute inset-0 z-30 bg-purple/5 cursor-crosshair" />
                          )}

                          {/* Toolbar */}
                          <div className="no-export flex md:absolute md:top-3 md:right-3 z-40 items-center gap-1.5 flex-wrap justify-end pb-2 md:pb-0 border-b border-black/5 md:border-0">
                            <button
                              title={showCustomize ? 'Close customization' : 'Customize book'}
                              onClick={e => {
                                e.stopPropagation()
                                setShowCustomize(v => !v)
                                setShowStickers(false)
                              }}
                              className="w-8 h-8 rounded-full bg-black/10 hover:bg-black/20 backdrop-blur flex items-center justify-center text-sm cursor-pointer relative"
                            >
                              📙
                              <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-white text-[8px] flex items-center justify-center font-bold text-black/60 shadow">
                                {showCustomize ? '▲' : '▼'}
                              </span>
                            </button>
                            <button
                              title="Stickers"
                              onClick={e => {
                                e.stopPropagation()
                                setShowStickers(v => !v)
                                setShowCustomize(false)
                              }}
                              className="w-8 h-8 rounded-full bg-black/10 hover:bg-black/20 backdrop-blur flex items-center justify-center text-sm cursor-pointer"
                            >
                              😊
                            </button>
                            <button
                              title="Add a photo"
                              onClick={e => {
                                e.stopPropagation()
                                fileInputRef.current?.click()
                              }}
                              className="w-8 h-8 rounded-full bg-black/10 hover:bg-black/20 backdrop-blur flex items-center justify-center text-sm cursor-pointer"
                            >
                              🖼️
                            </button>
                            <button
                              title={isLocked ? 'Unlock page' : 'Lock page'}
                              onClick={e => {
                                e.stopPropagation()
                                handleLockToggle()
                              }}
                              className="w-8 h-8 rounded-full bg-black/10 hover:bg-black/20 backdrop-blur flex items-center justify-center text-sm cursor-pointer"
                            >
                              {isLocked ? '🔒' : '🔓'}
                            </button>
                            <button
                              title="Download this spread"
                              disabled={exporting}
                              onClick={e => {
                                e.stopPropagation()
                                handleExport('png')
                              }}
                              className="w-8 h-8 rounded-full bg-black/10 hover:bg-black/20 backdrop-blur flex items-center justify-center text-sm cursor-pointer disabled:opacity-40"
                            >
                              ⬇️
                            </button>
                            <button
                              title="Save as PDF"
                              disabled={exporting}
                              onClick={e => {
                                e.stopPropagation()
                                handleExport('pdf')
                              }}
                              className="w-8 h-8 rounded-full bg-black/10 hover:bg-black/20 backdrop-blur flex items-center justify-center text-[9px] font-bold cursor-pointer disabled:opacity-40"
                            >
                              PDF
                            </button>
                          </div>

                          {/* Customize Menu */}
                          {showCustomize && (
                            <div 
                              className="no-export absolute top-24 md:top-14 right-3 z-50 w-[calc(100%-24px)] max-w-xs"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="w-full bg-white text-black/80 rounded-2xl shadow-2xl border border-black/10 p-4 space-y-4 max-h-[70vh] overflow-y-auto">
                               <div className="flex justify-between items-center border-b pb-1">
                                  <span className="text-xs font-mono font-bold uppercase tracking-wide text-black/50">Page Styles</span>
                                  <button onClick={() => setShowCustomize(false)} className="w-6 h-6 flex items-center justify-center rounded-full bg-black/5 hover:bg-black/10 text-black/60 text-xs font-bold cursor-pointer">✕</button>
                                </div>
                                <div>
                                  <p className="text-[10px] uppercase font-mono tracking-wider text-black/40 mb-1">Cover Color</p>
                                  <div className="flex gap-1.5 flex-wrap">
                                    {BOOK_COLORS.map(c => (
                                      <button
                                        key={c.hex}
                                        title={c.name}
                                        onClick={() => updateSettings({ bookColor: c.hex })}
                                        className={`w-5 h-5 rounded-full border-0 cursor-pointer ${bookColor === c.hex ? 'ring-2 ring-purple scale-110' : ''}`}
                                        style={{ backgroundColor: c.hex }}
                                      />
                                    ))}
                                  </div>
                                </div>
                                <div>
                                  <p className="text-[10px] uppercase font-mono tracking-wider text-black/40 mb-1">Page Color</p>
                                  <div className="flex gap-1.5 flex-wrap">
                                    {PAGE_COLORS.map(c => (
                                      <button
                                        key={c.hex}
                                        title={c.name}
                                        onClick={() => updateSettings({ pageColor: c.hex })}
                                        className={`w-5 h-5 rounded-full border border-black/10 cursor-pointer ${pageColor === c.hex ? 'ring-2 ring-purple scale-110' : ''}`}
                                        style={{ backgroundColor: c.hex }}
                                      />
                                    ))}
                                  </div>
                                </div>
                                <div>
                                  <p className="text-[10px] uppercase font-mono tracking-wider text-black/40 mb-1">Page Texture</p>
                                  <div className="flex gap-1">
                                    {PAGE_STYLES.map(style => (
                                      <button
                                        key={style}
                                        onClick={() => updateSettings({ pageStyle: style })}
                                        className={`flex-1 py-1 text-[9px] uppercase font-mono rounded-md border cursor-pointer ${
                                          pageStyle === style ? 'bg-purple text-white border-purple' : 'border-black/10 text-black/50'
                                        }`}
                                      >
                                        {style}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                                <div>
                                  <p className="text-[10px] uppercase font-mono tracking-wider text-black/40 mb-1">Handwriting / Font</p>
                                  <div className="grid grid-cols-2 gap-1">
                                    {FONTS.map(f => (
                                      <button
                                        key={f.value}
                                        onClick={() => updateSettings({ fontFamily: f.value })}
                                        style={{ fontFamily: f.value }}
                                        className={`px-2 py-1 text-[11px] rounded-md border truncate cursor-pointer ${
                                          fontFamily === f.value ? 'bg-purple/15 border-purple text-purple' : 'border-black/10 text-black/60'
                                        }`}
                                      >
                                        {f.label}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Sticker Menu */}
                          {showStickers && (
                            <div 
                              className="no-export absolute inset-0 bg-black/10 backdrop-blur-sm z-50 p-4 flex flex-col justify-end"
                              onClick={() => setShowStickers(false)}
                            >
                              <div 
                                className="w-full bg-white text-black/80 rounded-2xl shadow-2xl border border-black/10 p-3 space-y-3"
                                onClick={e => e.stopPropagation()}
                              >
                                <div className="flex justify-between items-center border-b pb-1">
                                  <span className="text-xs font-mono font-bold uppercase tracking-wide text-black/50">Stamp Drawer</span>
                                  <button onClick={() => setShowStickers(false)} className="text-xs font-bold text-purple cursor-pointer">Close</button>
                                </div>
                                <div className="flex gap-1 overflow-x-auto pb-1">
                                  {Object.keys(STICKER_CATEGORIES).map(cat => (
                                    <button
                                      key={cat}
                                      onClick={() => setStickerTab(cat)}
                                      className={`px-2 py-1 text-[9px] uppercase font-mono rounded-md border whitespace-nowrap cursor-pointer ${
                                        stickerTab === cat ? 'bg-purple/15 border-purple text-purple font-bold' : 'border-black/10 text-black/50'
                                      }`}
                                    >
                                      {cat}
                                    </button>
                                  ))}
                                </div>
                                <div className="grid grid-cols-6 gap-1.5 max-h-[160px] overflow-y-auto p-1 bg-black/5 rounded-xl">
                                  {STICKER_CATEGORIES[stickerTab].map((emoji, i) => (
                                    <button
                                      key={i}
                                      onClick={() => {
                                        setActiveStamp({ kind: 'emoji', value: emoji })
                                        setShowStickers(false)
                                      }}
                                      className="text-xl p-1 rounded-lg hover:bg-black/10 transition-colors cursor-pointer"
                                    >
                                      {emoji}
                                    </button>
                                  ))}
                                </div>
                                <p className="text-[9px] text-black/40 italic text-center">
                                  Pick one, then click either page to stamp it
                                </p>
                              </div>
                            </div>
                          )}

                          {activeStamp && (
                            <div className="no-export absolute bottom-3 left-1/2 -translate-x-1/2 z-40 text-[10px] bg-black/75 text-white px-3 py-1.5 rounded-full font-mono">
                              Click a page to place {activeStamp.kind === 'emoji' ? activeStamp.value : '🖼️ photo'} · {' '}
                              <button className="underline cursor-pointer" onClick={(e) => { e.stopPropagation(); setActiveStamp(null); }}>
                                cancel
                              </button>
                            </div>
                          )}

                          {/* Global Content Core Layout */}
                          <div className="relative z-10 flex flex-col h-full space-y-3 min-h-0">
                            <div className="flex justify-between items-center border-b border-black/10 pb-2 flex-shrink-0">
                              <span className="font-mono text-xs font-bold text-black/60 uppercase tracking-widest">
                                {activeDate ? format(new Date(activeDate), 'EEEE, MMMM d, yyyy') : 'Loading...'}
                              </span>
                              <span className="bg-black/5 border border-black/10 px-2.5 py-0.5 rounded-full flex items-center gap-1.5 text-xs font-semibold text-black/70">
                                <span>{moodEmoji}</span>
                                <span>{moodScore}/10</span>
                              </span>
                            </div>

                            <input
                              type="text"
                              value={title}
                              disabled={isLocked}
                              onChange={e => setTitle(e.target.value)}
                              placeholder="Untitled Reflection Page..."
                              style={{ fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}
                              className="w-full bg-transparent border-0 border-b border-black/10 text-xl font-extrabold text-black/80 placeholder-black/40 tracking-tight outline-none pb-1 flex-shrink-0" 
                            />

                            {!isLocked && focusedLineIndex !== null && lines[focusedLineIndex] && (
                              <div className="no-export bg-black/5 border border-black/10 rounded-xl text-xs flex-shrink-0 text-black overflow-hidden">
                                <button
                                  type="button"
                                  onClick={() => setShowLineToolbar(v => !v)}
                                  className="w-full flex items-center justify-between px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-widest text-black/55 hover:bg-black/5 transition-colors cursor-pointer"
                                >
                                  <span>✎ Font &amp; Ink</span>
                                  <span className="text-[9px] transition-transform">{showLineToolbar ? '▲' : '▼'}</span>
                                </button>

                                {showLineToolbar && (
                                  <div className="flex flex-wrap items-center gap-2 px-2 pb-2 pt-0.5">
                                    <div className="flex items-center gap-1">
                                      <span className="font-semibold text-black/60 font-mono text-[9px] uppercase">Font:</span>
                                      <select
                                        value={lines[focusedLineIndex].fontFamily || fontFamily}
                                        onChange={e => {
                                          const font = e.target.value
                                          setLines(prev => {
                                            const next = [...prev]
                                            next[focusedLineIndex] = { ...next[focusedLineIndex], fontFamily: font }
                                            return next
                                          })
                                        }}
                                        className="bg-white/80 border border-black/15 text-black rounded px-1.5 py-0.5 outline-none text-[11px]"
                                        style={{ fontFamily: lines[focusedLineIndex].fontFamily || fontFamily }}
                                      >
                                        {FONTS.map(f => (
                                          <option key={f.value} value={f.value} style={{ fontFamily: f.value }}>
                                            {f.label}
                                          </option>
                                        ))}
                                      </select>
                                    </div>

                                    <div className="flex items-center gap-1.5 border-l border-black/15 pl-2">
                                      <span className="font-semibold text-black/60 font-mono text-[9px] uppercase">Ink:</span>
                                      <div className="flex gap-1 items-center">
                                        {INK_COLORS.map(c => (
                                          <button
                                            key={c.hex}
                                            title={c.name}
                                            type="button"
                                            onClick={() => {
                                              setLines(prev => {
                                                const next = [...prev]
                                                next[focusedLineIndex] = { ...next[focusedLineIndex], color: c.hex }
                                                return next
                                              })
                                            }}
                                            className={`w-3.5 h-3.5 rounded-full border-0 transition-transform cursor-pointer ${
                                              (lines[focusedLineIndex].color || '#000000') === c.hex ? 'ring-1 ring-black scale-110' : 'hover:scale-105'
                                            }`}
                                            style={{ backgroundColor: c.hex }}
                                          />
                                        ))}
                                      </div>
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        const curFont = lines[focusedLineIndex].fontFamily || fontFamily
                                        const curColor = lines[focusedLineIndex].color || '#1A1A1A'
                                        setLines(prev => prev.map(l => ({ ...l, fontFamily: curFont, color: curColor })))
                                      }}
                                      className="ml-auto bg-black/10 hover:bg-black/15 text-black font-semibold font-mono text-[9px] uppercase px-2 py-0.5 rounded transition-colors cursor-pointer"
                                    >
                                      Apply All
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Flexible Scrollable Editor Box */}
                            <div className="flex-1 min-h-0 relative flex flex-col">
                              <div
                                className="w-full h-full overflow-y-auto overflow-x-hidden pr-1 border border-transparent rounded-lg"
                                style={{
                                  backgroundImage: 
                                    pageStyle === 'ruled' ? ruledBg : 
                                    pageStyle === 'grided' ? gridBg : 
                                    pageStyle === 'dotted' ? dottedBg : undefined,
                                  backgroundSize: 
                                    pageStyle === 'ruled' ? '100% 28px' : 
                                    pageStyle === 'grided' || pageStyle === 'dotted' ? '28px 28px' : undefined,
                                  backgroundPosition: '0 8px',
                                  paddingTop: '8px'
                                }}
                              >
                                {lines.map((line, idx) => (
                                  <textarea
                                    key={idx}
                                    id={`journal-line-${idx}`}
                                    rows={1}
                                    value={line.text}
                                    disabled={isLocked}
                                    onChange={e => {
                                      handleLineChange(idx, e.target.value)
                                      e.target.style.height = 'auto'
                                      e.target.style.height = `${e.target.scrollHeight}px`
                                    }}
                                    onKeyDown={handleLineKeyDown(idx)}
                                    onFocus={() => setFocusedLineIndex(idx)}
                                    placeholder={idx === 0 ? "Begin your alignment log here..." : ""}
                                    className="w-full bg-transparent border-0 outline-none px-2 transition-all resize-none overflow-hidden block"
                                    style={{
                                      fontFamily: line.fontFamily || fontFamily,
                                      color: line.color || '#000000',
                                      minHeight: '28px',
                                      lineHeight: '28px',
                                      fontSize: '15px',
                                      whiteSpace: 'pre-wrap',
                                      wordBreak: 'break-word',
                                    }}
                                  />
                                ))}
                              </div>
                            </div>

                            {/* Reflection Insights Input */}
                            <div className="pt-2 border-t border-black/5 space-y-1 flex-shrink-0">
                              <label 
                                style={{ fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }} 
                                className="text-[11px] text-black/50 uppercase tracking-widest font-extrabold"
                              >
                                Trigger / Insights learned:
                              </label>
                              <textarea
                                value={reflection}
                                disabled={isLocked}
                                onChange={e => setReflection(e.target.value)}
                                placeholder="What triggers or lessons can you isolate? (Optional)"
                                rows={2}
                                className="w-full bg-black/5 border border-black/5 hover:border-black/10 focus:border-purple/30 focus:bg-white rounded-xl p-2.5 text-xs text-black/70 placeholder-black/40 outline-none transition-all mt-1 resize-none overflow-y-auto overflow-x-hidden"
                                style={{
                                  fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                                  height: '54px',
                                  lineHeight: '1.45',
                                  whiteSpace: 'pre-wrap',
                                  wordBreak: 'break-word'
                                }}
                              />
                            </div>
                          </div>

                          {/* Sub Footer Action Layout */}
                          <div className="relative z-10 pt-3 border-t border-black/10 flex flex-col gap-2 flex-shrink-0">
                            {!isLocked && (
                              <div className="no-export flex gap-1 overflow-x-auto justify-between pb-1">
                                {MOODS.map(m => (
                                  <button
                                    key={m.label}
                                    type="button"
                                    onClick={() => setMoodEmoji(m.emoji)}
                                    style={{ fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}
                                    className={`px-2 py-1 rounded-lg border text-[10px] font-semibold tracking-wide whitespace-nowrap transition-all transform active:scale-95 duration-200 cursor-pointer ${
                                      moodEmoji === m.emoji 
                                        ? 'bg-purple/10 border-purple text-purple shadow-sm font-bold scale-105' 
                                        : 'bg-white/90 border-black/10 text-black/60 hover:bg-white hover:text-black hover:border-black/20'
                                    }`}
                                  >
                                    <span className="text-xs align-middle">{m.emoji}</span>
                                    <span className="ml-1 align-middle">{m.label}</span>
                                  </button>
                                ))}
                              </div>
                            )}

                            {saveMessage && (
                              <p className="no-export text-[10px] text-center font-semibold text-purple font-mono bg-purple/10 py-1 rounded border border-purple/20">
                                {saveMessage}
                              </p>
                            )}

                            {isLocked ? (
                              <div className="w-full text-center py-2.5 bg-black/5 text-black/50 text-xs font-mono font-bold border border-black/10 rounded-xl">
                                🔒 THIS PAGE IS SECURED & LOCKED
                              </div>
                            ) : (
                              <button
                                onClick={handleSavePage}
                                disabled={saving}
                                className="no-export w-full bg-purple hover:bg-glow disabled:bg-purple/40 text-white text-xs font-semibold uppercase tracking-wider font-mono py-2.5 rounded-xl border-0 shadow transition-colors cursor-pointer"
                              >
                                {saving ? 'Writing Page...' : 'Commit & Close Page'}
                              </button>
                            )}
                          </div>

                          {renderStickers('right')}
                        </motion.div>
                      </AnimatePresence>
                    </div>

                  </div>
                </div>

                <button
                  onClick={() => {
                    setIsOpen(false)
                    setActiveStamp(null)
                    setSelected(null)
                  }}
                  className="no-export mt-3 mx-auto block bg-void hover:bg-red-950/20 hover:text-red-400 hover:border-red-900/50 text-fog text-[10px] font-semibold uppercase tracking-wider font-mono py-2 px-6 rounded-xl border border-border transition-all cursor-pointer"
                >
                  Exit Book
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </Layout>
  )
}