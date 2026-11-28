import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ArrowUpRight,
  Circle,
  ClipboardPaste,
  Crosshair,
  Download,
  Hash,
  MapPin,
  MousePointer2,
  MoveRight,
  Redo2,
  Save,
  Sparkles,
  Spline,
  SquareDashed,
  Target,
  Trash2,
  Type,
  Undo2,
  Upload,
} from 'lucide-react'
import { useGameData } from '../../context/GameDataContext'
import { useToast } from '../../context/ToastContext'
import { CONTENT_STORE_EVENT, getMergedLineups, getMergedSentinelSetups } from '../../services/contentStore'
import {
  ANNOTATION_COLOR_HEX,
  deleteAnnotatedProject,
  getAllAnnotatedProjects,
  getAllStepScreenshotOverrides,
  makeStepMediaKey,
  readAndOptimizeScreenshotFile,
  saveAnnotatedProject,
  saveStepScreenshotOverride,
} from '../../services/mediaStorage'
import { addUserLineup } from '../../services/storage'
import type {
  AnnotationColorKey,
  AnnotationItem,
  AnnotatedGuideProject,
  StepScreenshotOverride,
  TacticalLineup,
  VisualAnnotationTool,
} from '../../types/lab'
import { TacticalCard } from '../layout/TacticalCard'
import { AnnotationSvgOverlay } from './AnnotationSvgOverlay'

const TOOLS: {
  id: VisualAnnotationTool
  label: string
  defaultColor: AnnotationColorKey
  icon: React.ComponentType<{ className?: string }>
}[] = [
  { id: 'select', label: 'Select / Move', defaultColor: 'white', icon: MousePointer2 },
  { id: 'red-circle', label: 'Red Circle (Start Pos)', defaultColor: 'red', icon: MapPin },
  { id: 'red-arrow', label: 'Red Arrow (Facing / Move)', defaultColor: 'red', icon: ArrowUpRight },
  { id: 'yellow-crosshair', label: 'Yellow Marker (Crosshair)', defaultColor: 'yellow', icon: Crosshair },
  { id: 'blue-marker', label: 'Blue Marker (Ability)', defaultColor: 'blue', icon: Sparkles },
  { id: 'green-landing', label: 'Green Marker (Landing)', defaultColor: 'green', icon: Target },
  { id: 'step-number', label: 'Step Number (1..5)', defaultColor: 'white', icon: Hash },
  { id: 'movement-line', label: 'Movement Line', defaultColor: 'red', icon: MoveRight },
  { id: 'trajectory-path', label: 'Trajectory Arc', defaultColor: 'blue', icon: Spline },
  { id: 'text-label', label: 'Text Label', defaultColor: 'white', icon: Type },
  { id: 'highlight-zone', label: 'Effect / Highlight Zone', defaultColor: 'green', icon: SquareDashed },
]

const COLOR_OPTIONS: { key: AnnotationColorKey; label: string; meaning: string }[] = [
  { key: 'red', label: 'Red', meaning: 'Starting Circle / Direction Arrow' },
  { key: 'yellow', label: 'Yellow', meaning: 'Crosshair Placement' },
  { key: 'blue', label: 'Blue', meaning: 'Ability Placement' },
  { key: 'green', label: 'Green', meaning: 'Landing / Effect Zone' },
  { key: 'white', label: 'White', meaning: 'Step Numbers / Labels' },
  { key: 'violet', label: 'Violet', meaning: 'Sightline / Extra' },
]

function isTwoPointTool(tool: VisualAnnotationTool): boolean {
  return tool === 'red-arrow' || tool === 'blue-arrow' || tool === 'movement-line' || tool === 'trajectory-path'
}

export function AnnotatedScreenshotEditor() {
  const { db } = useGameData()
  const { pushToast } = useToast()
  const [searchParams] = useSearchParams()

  const allLineups = useMemo(() => getMergedLineups(), [])
  const allSetups = useMemo(() => getMergedSentinelSetups(), [])

  const initTargetType = (searchParams.get('targetType') as 'standalone' | 'lineup' | 'setup') || 'standalone'
  const initTargetId = searchParams.get('targetId') || ''
  const initStep = Number(searchParams.get('step')) || 1

  const [sourceType, setSourceType] = useState<'screenshot' | 'minimap'>('minimap')
  const [uploadedImage, setUploadedImage] = useState<string | null>(null)
  const [mapName, setMapName] = useState(searchParams.get('map') || db.maps[0]?.displayName || 'Ascent')
  const [agentName, setAgentName] = useState(searchParams.get('agent') || 'Sova')
  const [site, setSite] = useState(searchParams.get('site') || 'A')
  const [title, setTitle] = useState('Custom Annotated Tactical Screenshot')
  const [instructions, setInstructions] = useState('Red circle: Stand here -> Yellow marker: Aim here -> Green marker: Utility lands.')

  // Optional direct linking to an existing Lineup or Sentinel Setup Step
  const [targetType, setTargetType] = useState<'standalone' | 'lineup' | 'setup'>(initTargetType)
  const [targetId, setTargetId] = useState<string>(initTargetId || allLineups[0]?.id || '')
  const [targetStep, setTargetStep] = useState<number>(initStep)

  // Tool & Annotation Canvas State
  const [activeTool, setActiveTool] = useState<VisualAnnotationTool>('yellow-crosshair')
  const [activeColor, setActiveColor] = useState<AnnotationColorKey>('yellow')
  const [draftLabel, setDraftLabel] = useState('Aim Corner')
  const [annotations, setAnnotations] = useState<AnnotationItem[]>([])
  const [undoStack, setUndoStack] = useState<AnnotationItem[][]>([])
  const [redoStack, setRedoStack] = useState<AnnotationItem[][]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const [savedProjects, setSavedProjects] = useState<AnnotatedGuideProject[]>([])
  const canvasBoxRef = useRef<HTMLDivElement>(null)
  const dragStateRef = useRef<{
    mode: 'draw-new' | 'move-existing'
    id: string
    startX: number
    startY: number
    origX: number
    origY: number
    origX2?: number
    origY2?: number
  } | null>(null)

  const selectedMapObj = useMemo(() => db.maps.find((m) => m.displayName === mapName) ?? db.maps[0], [db.maps, mapName])

  useEffect(() => {
    void getAllAnnotatedProjects().then(setSavedProjects)
  }, [])

  // Load existing screenshot override if editing a specific target step
  useEffect(() => {
    if (targetType === 'standalone' || !targetId) return
    const key = makeStepMediaKey(targetType, targetId, targetStep)
    void getAllStepScreenshotOverrides().then((all) => {
      const existing: StepScreenshotOverride | undefined = all[key]
      if (existing) {
        setSourceType('screenshot')
        setUploadedImage(existing.imageDataUrl)
        setAnnotations(existing.annotations)
      }
    })
  }, [targetType, targetId, targetStep])

  const commitAnnotations = (next: AnnotationItem[]) => {
    setUndoStack((prev) => [...prev.slice(-24), annotations])
    setRedoStack([])
    setAnnotations(next)
  }

  const handleUndo = () => {
    if (undoStack.length === 0) return
    const prev = undoStack[undoStack.length - 1]
    setUndoStack((s) => s.slice(0, -1))
    setRedoStack((s) => [...s, annotations])
    setAnnotations(prev)
  }

  const handleRedo = () => {
    if (redoStack.length === 0) return
    const next = redoStack[redoStack.length - 1]
    setRedoStack((s) => s.slice(0, -1))
    setUndoStack((s) => [...s, annotations])
    setAnnotations(next)
  }

  const getRelCoords = (clientX: number, clientY: number): { x: number; y: number } => {
    const rect = canvasBoxRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 50, y: 50 }
    const x = Math.max(2, Math.min(98, ((clientX - rect.left) / rect.width) * 100))
    const y = Math.max(2, Math.min(98, ((clientY - rect.top) / rect.height) * 100))
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) }
  }

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const pt = getRelCoords(e.clientX, e.clientY)
    if (activeTool === 'select') {
      setSelectedId(null)
      return
    }

    const id = `ann-${Date.now()}-${Math.floor(Math.random() * 999)}`
    const nextStepNumber =
      annotations.filter((a) => a.tool === 'step-number').reduce((max, a) => Math.max(max, a.stepNumber ?? 0), 0) + 1

    const newItem: AnnotationItem = {
      id,
      tool: activeTool,
      color: activeColor,
      x: pt.x,
      y: pt.y,
      ...(isTwoPointTool(activeTool) ? { x2: Math.min(96, pt.x + 12), y2: Math.max(4, pt.y - 10) } : {}),
      ...(activeTool === 'trajectory-path' ? { cx: Math.min(96, pt.x + 6), cy: Math.max(4, pt.y - 14) } : {}),
      ...(activeTool === 'red-crosshair' ||
      activeTool === 'yellow-crosshair' ||
      activeTool === 'green-landing' ||
      activeTool === 'highlight-zone'
        ? { radius: activeTool === 'highlight-zone' ? 7 : 4.5 }
        : {}),
      ...(activeTool === 'step-number' ? { stepNumber: nextStepNumber } : {}),
      ...(activeTool !== 'step-number' && draftLabel.trim() ? { label: draftLabel.trim() } : {}),
    }

    setUndoStack((prev) => [...prev.slice(-24), annotations])
    setRedoStack([])
    setAnnotations((prev) => [...prev, newItem])
    setSelectedId(id)

    dragStateRef.current = {
      mode: 'draw-new',
      id,
      startX: pt.x,
      startY: pt.y,
      origX: pt.x,
      origY: pt.y,
    }
  }

  const handlePointerDownItem = (e: React.PointerEvent, id: string) => {
    if (activeTool !== 'select') return
    const item = annotations.find((a) => a.id === id)
    if (!item) return
    setSelectedId(id)
    const pt = getRelCoords(e.clientX, e.clientY)
    dragStateRef.current = {
      mode: 'move-existing',
      id,
      startX: pt.x,
      startY: pt.y,
      origX: item.x,
      origY: item.y,
      origX2: item.x2,
      origY2: item.y2,
    }
  }

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current
    if (!drag) return
    const pt = getRelCoords(e.clientX, e.clientY)

    setAnnotations((prev) =>
      prev.map((item) => {
        if (item.id !== drag.id) return item
        if (drag.mode === 'draw-new' && isTwoPointTool(item.tool)) {
          const cx = (item.x + pt.x) / 2
          const cy = Math.min(item.y, pt.y) - Math.max(5, Math.abs(pt.x - item.x) * 0.25)
          return {
            ...item,
            x2: pt.x,
            y2: pt.y,
            ...(item.tool === 'trajectory-path' ? { cx: Number(cx.toFixed(1)), cy: Number(Math.max(3, cy).toFixed(1)) } : {}),
          }
        }
        if (drag.mode === 'move-existing') {
          const dx = pt.x - drag.startX
          const dy = pt.y - drag.startY
          const nx = Math.max(2, Math.min(98, drag.origX + dx))
          const ny = Math.max(2, Math.min(98, drag.origY + dy))
          const nx2 = drag.origX2 !== undefined ? Math.max(2, Math.min(98, drag.origX2 + dx)) : undefined
          const ny2 = drag.origY2 !== undefined ? Math.max(2, Math.min(98, drag.origY2 + dy)) : undefined
          return {
            ...item,
            x: Number(nx.toFixed(1)),
            y: Number(ny.toFixed(1)),
            ...(nx2 !== undefined && ny2 !== undefined
              ? {
                  x2: Number(nx2.toFixed(1)),
                  y2: Number(ny2.toFixed(1)),
                  ...(item.tool === 'trajectory-path'
                    ? { cx: Number(((nx + nx2) / 2).toFixed(1)), cy: Number(Math.max(3, Math.min(ny, ny2) - 8).toFixed(1)) }
                    : {}),
                }
              : {}),
          }
        }
        return item
      }),
    )
  }

  const handleCanvasPointerUp = () => {
    dragStateRef.current = null
  }

  const handleUploadFile = async (file: File | undefined) => {
    if (!file) return
    try {
      const dataUrl = await readAndOptimizeScreenshotFile(file)
      setUploadedImage(dataUrl)
      setSourceType('screenshot')
      pushToast('Gameplay screenshot loaded onto annotation canvas.', 'success')
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Upload failed.', 'warning')
    }
  }

  const handlePasteFromClipboard = async () => {
    try {
      const items = await navigator.clipboard.read()
      for (const item of items) {
        const imgType = item.types.find((t) => t.startsWith('image/'))
        if (imgType) {
          const blob = await item.getType(imgType)
          const file = new File([blob], 'pasted-screenshot.png', { type: imgType })
          await handleUploadFile(file)
          return
        }
      }
      pushToast('No image found in clipboard. PrintScreen or copy a screenshot first.', 'warning')
    } catch {
      pushToast('Clipboard image paste requires browser clipboard permission — use JPG/PNG upload instead.', 'info')
    }
  }

  const selectedAnnotation = useMemo(
    () => annotations.find((a) => a.id === selectedId) ?? null,
    [annotations, selectedId],
  )

  const updateSelected = (patch: Partial<AnnotationItem>) => {
    if (!selectedId) return
    setAnnotations((prev) => prev.map((a) => (a.id === selectedId ? { ...a, ...patch } : a)))
  }

  const deleteSelected = () => {
    if (!selectedId) return
    commitAnnotations(annotations.filter((a) => a.id !== selectedId))
    setSelectedId(null)
  }

  const handleSave = async () => {
    if (annotations.length === 0 && !uploadedImage) {
      pushToast('Add at least one annotation or upload a screenshot before saving.', 'warning')
      return
    }

    if (targetType === 'lineup' || targetType === 'setup') {
      if (!uploadedImage) {
        pushToast('Please upload a JPG/PNG screenshot when attaching directly to a First-Person Guide Step.', 'warning')
        return
      }
      const key = makeStepMediaKey(targetType, targetId, targetStep)
      await saveStepScreenshotOverride({
        targetKey: key,
        imageDataUrl: uploadedImage,
        annotations,
        updatedAt: new Date().toISOString(),
        note: instructions,
      })
      window.dispatchEvent(new CustomEvent(CONTENT_STORE_EVENT))
      pushToast(`Saved optimized WebP/annotated screenshot onto ${targetType === 'lineup' ? 'Lineup' : 'Sentinel Setup'} Step ${targetStep}!`, 'success')
      return
    }

    const project: AnnotatedGuideProject = {
      id: `guide-${Date.now()}`,
      title: title.trim() || `${agentName} ${mapName} Guide`,
      agentName,
      mapName,
      site,
      sourceType,
      imageDataUrl: sourceType === 'screenshot' && uploadedImage ? uploadedImage : undefined,
      annotations,
      instructions: instructions.trim(),
      verified: false,
      createdAt: new Date().toISOString(),
    }
    await saveAnnotatedProject(project)
    const refreshed = await getAllAnnotatedProjects()
    setSavedProjects(refreshed)

    // Also publish a matching community lineup entry if map-based so users find it immediately in Lineup Library
    const startPt = annotations.find((a) => a.tool === 'start-marker' || a.tool === 'red-circle')
    const landPt = annotations.find((a) => a.tool === 'green-landing')
    if (startPt && landPt) {
      const lineupEntry: TacticalLineup = {
        id: `annotated-${project.id}`,
        title: project.title,
        agentName,
        abilityName:
          annotations.find((a) => a.tool === 'utility-marker' || a.tool === 'blue-marker')?.label || 'Custom Utility',
        abilitySlot: 'Ability1',
        mapName,
        site,
        type: 'Attack',
        side: 'Attack',
        executionType: 'Execute',
        difficulty: 'Medium',
        startingPosition: startPt.label || 'Annotated Starting Circle',
        facingDirection: 'Per annotated red directional arrow',
        crosshairPlacement:
          annotations.find((a) => a.tool === 'red-crosshair' || a.tool === 'yellow-crosshair')?.label ||
          'See Annotated Guide',
        aimReference: project.instructions,
        movementInstruction: `${annotations.length} visual annotations attached`,
        landingLocation: landPt.label || `Site ${site} Landing Zone`,
        tacticalPurpose: project.instructions,
        patchCompatibility: db.version.branch.replace('release-', 'Patch '),
        verified: false,
        author: 'Annotated Studio User',
        minimapCoords: { fromX: startPt.x, fromY: startPt.y, toX: landPt.x, toY: landPt.y },
        createdAt: project.createdAt,
      }
      addUserLineup(lineupEntry)
      window.dispatchEvent(new CustomEvent(CONTENT_STORE_EVENT))
    }

    pushToast('Annotated guide saved cleanly to Studio Library!', 'success')
  }

  const handleExportPng = () => {
    const bgSrc = sourceType === 'screenshot' && uploadedImage ? uploadedImage : selectedMapObj?.displayIcon
    if (!bgSrc) {
      pushToast('Load a screenshot or minimap first before exporting PNG.', 'warning')
      return
    }

    const img = new Image()
    if (!bgSrc.startsWith('data:')) {
      img.crossOrigin = 'anonymous'
    }
    img.onload = () => {
      const W = 1280
      const H = Math.round((img.height / Math.max(1, img.width)) * W) || 720
      const canvas = document.createElement('canvas')
      canvas.width = W
      canvas.height = H
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      ctx.fillStyle = '#08090c'
      ctx.fillRect(0, 0, W, H)
      ctx.drawImage(img, 0, 0, W, H)

      const px = (pct: number) => (pct / 100) * W
      const py = (pct: number) => (pct / 100) * H

      const drawHead = (x1: number, y1: number, x2: number, y2: number, color: string) => {
        const ang = Math.atan2(y2 - y1, x2 - x1)
        const len = 16
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.moveTo(x2, y2)
        ctx.lineTo(x2 - len * Math.cos(ang - Math.PI / 6), y2 - len * Math.sin(ang - Math.PI / 6))
        ctx.lineTo(x2 - len * Math.cos(ang + Math.PI / 6), y2 - len * Math.sin(ang + Math.PI / 6))
        ctx.closePath()
        ctx.fill()
      }

      annotations.forEach((a) => {
        const color = ANNOTATION_COLOR_HEX[a.color] || '#ff4655'
        ctx.strokeStyle = color
        ctx.fillStyle = color
        ctx.lineWidth = 4

        if (a.tool === 'red-arrow' || a.tool === 'blue-arrow' || a.tool === 'movement-line') {
          const x1 = px(a.x)
          const y1 = py(a.y)
          const x2 = px(a.x2 ?? a.x + 10)
          const y2 = py(a.y2 ?? a.y - 10)
          ctx.save()
          if (a.tool === 'movement-line') ctx.setLineDash([12, 8])
          ctx.beginPath()
          ctx.moveTo(x1, y1)
          ctx.lineTo(x2, y2)
          ctx.stroke()
          ctx.restore()
          drawHead(x1, y1, x2, y2, color)
        } else if (a.tool === 'trajectory-path') {
          const x1 = px(a.x)
          const y1 = py(a.y)
          const cx = px(a.cx ?? a.x + 8)
          const cy = py(a.cy ?? a.y - 10)
          const x2 = px(a.x2 ?? a.x + 16)
          const y2 = py(a.y2 ?? a.y - 6)
          ctx.save()
          ctx.setLineDash([12, 8])
          ctx.beginPath()
          ctx.moveTo(x1, y1)
          ctx.quadraticCurveTo(cx, cy, x2, y2)
          ctx.stroke()
          ctx.restore()
          drawHead(cx, cy, x2, y2, color)
        } else if (a.tool === 'red-crosshair' || a.tool === 'yellow-crosshair') {
          const cx = px(a.x)
          const cy = py(a.y)
          const r = ((a.radius ?? 4.5) / 100) * Math.min(W, H)
          ctx.beginPath()
          ctx.arc(cx, cy, r, 0, Math.PI * 2)
          ctx.stroke()
          ctx.beginPath()
          ctx.moveTo(cx - r * 1.4, cy)
          ctx.lineTo(cx + r * 1.4, cy)
          ctx.moveTo(cx, cy - r * 1.4)
          ctx.lineTo(cx, cy + r * 1.4)
          ctx.stroke()
        } else if (a.tool === 'green-landing' || a.tool === 'highlight-zone') {
          const cx = px(a.x)
          const cy = py(a.y)
          const r = ((a.radius ?? 5) / 100) * Math.min(W, H)
          ctx.save()
          ctx.globalAlpha = 0.22
          ctx.beginPath()
          ctx.arc(cx, cy, r, 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()
          ctx.beginPath()
          ctx.arc(cx, cy, r, 0, Math.PI * 2)
          ctx.stroke()
        } else if (a.tool === 'step-number') {
          const cx = px(a.x)
          const cy = py(a.y)
          ctx.fillStyle = '#0b0d13'
          ctx.beginPath()
          ctx.arc(cx, cy, 20, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()
          ctx.fillStyle = color
          ctx.font = 'bold 22px sans-serif'
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillText(String(a.stepNumber ?? 1), cx, cy)
        } else if (
          a.tool === 'start-marker' ||
          a.tool === 'red-circle' ||
          a.tool === 'utility-marker' ||
          a.tool === 'blue-marker'
        ) {
          const cx = px(a.x)
          const cy = py(a.y)
          ctx.beginPath()
          ctx.arc(cx, cy, 14, 0, Math.PI * 2)
          if (a.tool === 'start-marker' || a.tool === 'red-circle') {
            ctx.stroke()
          } else {
            ctx.fill()
          }
        }

        if (a.label && a.tool !== 'step-number') {
          const lx = px(a.x)
          const ly = py(a.y) - 22
          ctx.font = 'bold 20px sans-serif'
          ctx.textAlign = 'center'
          ctx.lineWidth = 5
          ctx.strokeStyle = '#08090c'
          ctx.strokeText(a.label, lx, Math.max(24, ly))
          ctx.fillStyle = '#ffffff'
          ctx.fillText(a.label, lx, Math.max(24, ly))
        }
      })

      try {
        const outUrl = canvas.toDataURL('image/png')
        const a = document.createElement('a')
        a.href = outUrl
        a.download = `tactical-${agentName.toLowerCase()}-${mapName.toLowerCase()}.png`
        a.click()
        pushToast('Exported annotated PNG screenshot!', 'success')
      } catch {
        pushToast('External CDN blocked PNG pixel export; upload a local JPG/PNG screenshot to export directly.', 'warning')
      }
    }
    img.onerror = () => {
      pushToast('Could not load background image for PNG export.', 'warning')
    }
    img.src = bgSrc
  }

  return (
    <div className="space-y-5">
      {/* Studio Header & Target Mode */}
      <TacticalCard accent="crimson" className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold uppercase text-white flex items-center gap-2">
              <Crosshair className="w-5 h-5 text-[#ff4655]" />
              Annotated Screenshot Studio
            </h2>
            <p className="text-xs text-slate-400">
              Upload real JPG/PNG match screenshots (or load an official Valorant minimap), place color-coded tactical markers & curved paths, attach to any guide step, and export PNG.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#ff4655] hover:bg-[#e13b49] text-white text-xs font-bold uppercase cursor-pointer">
              <Upload className="w-4 h-4" />
              Upload JPG / PNG
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => void handleUploadFile(e.target.files?.[0])}
              />
            </label>
            <button
              type="button"
              onClick={() => void handlePasteFromClipboard()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-white cursor-pointer"
            >
              <ClipboardPaste className="w-4 h-4 text-cyan-400" />
              Paste Screenshot
            </button>
            <button
              type="button"
              onClick={handleExportPng}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-white cursor-pointer"
            >
              <Download className="w-4 h-4 text-emerald-400" />
              Export PNG
            </button>
          </div>
        </div>

        {/* Target Destination & Canvas Source Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs pt-2 border-t border-white/10">
          <label className="space-y-1">
            <span className="font-mono-tactical uppercase text-slate-400">Save Destination</span>
            <select
              value={targetType}
              onChange={(e) => setTargetType(e.target.value as 'standalone' | 'lineup' | 'setup')}
              className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2 text-white"
            >
              <option value="standalone">Standalone Custom Guide</option>
              <option value="lineup">Attach to Lineup Step (1-5)</option>
              <option value="setup">Attach to Sentinel Setup Step (1-6)</option>
            </select>
          </label>

          {targetType === 'lineup' ? (
            <>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-mono-tactical uppercase text-slate-400">Target Lineup</span>
                <select
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                  className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2 text-white"
                >
                  {allLineups.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.agentName} • {l.mapName} ({l.site}) — {l.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-mono-tactical uppercase text-slate-400">Guide Step (1–5)</span>
                <select
                  value={targetStep}
                  onChange={(e) => setTargetStep(Number(e.target.value))}
                  className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2 text-white"
                >
                  <option value={1}>Step 1 — Starting Position</option>
                  <option value={2}>Step 2 — Aiming Position</option>
                  <option value={3}>Step 3 — Ability Config</option>
                  <option value={4}>Step 4 — Execution</option>
                  <option value={5}>Step 5 — Final Landing</option>
                </select>
              </label>
            </>
          ) : targetType === 'setup' ? (
            <>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-mono-tactical uppercase text-slate-400">Target Sentinel Setup</span>
                <select
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                  className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2 text-white"
                >
                  {allSetups.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.agentName} • {s.mapName} ({s.site}) — {s.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-mono-tactical uppercase text-slate-400">Setup Step (1–6)</span>
                <select
                  value={targetStep}
                  onChange={(e) => setTargetStep(Number(e.target.value))}
                  className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2 text-white"
                >
                  <option value={1}>1 — Site Overview</option>
                  <option value={2}>2 — Utility #1 Placement</option>
                  <option value={3}>3 — Utility #2 Placement</option>
                  <option value={4}>4 — Utility #3 Placement</option>
                  <option value={5}>5 — Completed Setup</option>
                  <option value={6}>6 — Enemy Entry Sequence</option>
                </select>
              </label>
            </>
          ) : (
            <>
              <label className="space-y-1">
                <span className="font-mono-tactical uppercase text-slate-400">Canvas Background</span>
                <select
                  value={sourceType}
                  onChange={(e) => setSourceType(e.target.value as 'screenshot' | 'minimap')}
                  className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2 text-white"
                >
                  <option value="minimap">Official Map Minimap</option>
                  <option value="screenshot" disabled={!uploadedImage}>
                    {uploadedImage ? 'Uploaded Gameplay JPG/PNG' : 'Uploaded Screenshot (Upload First)'}
                  </option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-mono-tactical uppercase text-slate-400">Map & Site</span>
                <div className="flex gap-1.5">
                  <select value={mapName} onChange={(e) => setMapName(e.target.value)} className="flex-1 rounded-lg bg-[#090b10] border border-white/15 px-2.5 py-2 text-white">
                    {db.maps.map((m) => (
                      <option key={m.uuid} value={m.displayName}>{m.displayName}</option>
                    ))}
                  </select>
                  <select value={site} onChange={(e) => setSite(e.target.value)} className="rounded-lg bg-[#090b10] border border-white/15 px-2 py-2 text-white">
                    {(selectedMapObj?.validSites ?? ['A', 'B']).map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </label>
              <label className="space-y-1">
                <span className="font-mono-tactical uppercase text-slate-400">Agent</span>
                <select value={agentName} onChange={(e) => setAgentName(e.target.value)} className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2 text-white">
                  {db.agents.map((a) => (
                    <option key={a.uuid} value={a.displayName}>{a.displayName}</option>
                  ))}
                </select>
              </label>
            </>
          )}
        </div>
      </TacticalCard>

      {/* Main Editor Workspace: Toolbar + Canvas + Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Tools & Consistent Color System */}
        <TacticalCard className="lg:col-span-3 p-4 space-y-4">
          <div className="space-y-2">
            <div className="text-[11px] font-mono-tactical uppercase text-slate-400">Annotation Tools</div>
            <div className="grid grid-cols-2 lg:grid-cols-1 gap-1.5">
              {TOOLS.map((t) => {
                const Icon = t.icon
                const active = activeTool === t.id
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setActiveTool(t.id)
                      if (t.id !== 'select') setActiveColor(t.defaultColor)
                    }}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#ff4655] border-[#ff4655] text-white font-semibold'
                        : 'bg-black/40 border-white/10 text-slate-300 hover:border-white/30'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-white/10">
            <div className="text-[11px] font-mono-tactical uppercase text-slate-400">Consistent Color System</div>
            <div className="grid grid-cols-2 gap-1.5">
              {COLOR_OPTIONS.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setActiveColor(c.key)}
                  className={`flex items-center gap-1.5 px-2 py-1.5 rounded border text-[11px] cursor-pointer ${
                    activeColor === c.key ? 'border-white bg-white/15 text-white' : 'border-white/10 bg-black/40 text-slate-300'
                  }`}
                  title={c.meaning}
                >
                  <Circle className="w-3 h-3 shrink-0" style={{ fill: ANNOTATION_COLOR_HEX[c.key], color: ANNOTATION_COLOR_HEX[c.key] }} />
                  <span className="truncate">{c.label}</span>
                </button>
              ))}
            </div>
          </div>

          <label className="block space-y-1 text-xs pt-2 border-t border-white/10">
            <span className="text-[11px] font-mono-tactical uppercase text-slate-400">Next Marker Label</span>
            <input
              value={draftLabel}
              onChange={(e) => setDraftLabel(e.target.value)}
              placeholder="e.g. Align Tip, B Main"
              className="w-full rounded bg-[#090b10] border border-white/15 px-2.5 py-2 text-white"
            />
          </label>
        </TacticalCard>

        {/* Center: Interactive Canvas */}
        <TacticalCard className="lg:col-span-6 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-400">
              {activeTool === 'select'
                ? 'Click & drag markers to reposition them.'
                : isTwoPointTool(activeTool)
                ? 'Click & drag across image to draw arrow / line / trajectory.'
                : 'Click anywhere on image to place marker.'}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={undoStack.length === 0}
                onClick={handleUndo}
                className="p-1.5 rounded bg-white/5 border border-white/10 text-slate-300 disabled:opacity-35 cursor-pointer"
                aria-label="Undo annotation"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={redoStack.length === 0}
                onClick={handleRedo}
                className="p-1.5 rounded bg-white/5 border border-white/10 text-slate-300 disabled:opacity-35 cursor-pointer"
                aria-label="Redo annotation"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  commitAnnotations([])
                  setSelectedId(null)
                }}
                className="px-2 py-1 rounded bg-white/5 hover:bg-red-950/30 border border-white/10 text-[11px] text-red-300 cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>

          <div
            ref={canvasBoxRef}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              void handleUploadFile(e.dataTransfer.files?.[0])
            }}
            className={`relative w-full ${
              sourceType === 'screenshot' && uploadedImage ? 'aspect-video' : 'aspect-square max-h-[500px] mx-auto'
            } rounded-xl bg-[#07090d] border border-white/15 overflow-hidden select-none touch-none`}
          >
            {sourceType === 'screenshot' && uploadedImage ? (
              <img src={uploadedImage} alt="Uploaded gameplay frame" className="w-full h-full object-contain pointer-events-none" />
            ) : selectedMapObj?.displayIcon ? (
              <img src={selectedMapObj.displayIcon} alt={`${mapName} minimap`} className="w-full h-full object-contain pointer-events-none opacity-90" />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-xs text-slate-500 p-6 text-center">
                <Upload className="w-8 h-8 mb-2 text-slate-600" />
                Drag & drop a VALORANT JPG/PNG screenshot here or select an official Map Minimap.
              </div>
            )}

            <AnnotationSvgOverlay
              annotations={annotations}
              selectedId={selectedId}
              onSelectItem={setSelectedId}
              onPointerDownItem={handlePointerDownItem}
              interactive
            />
          </div>
        </TacticalCard>

        {/* Right: Selected Element Inspector & Save */}
        <TacticalCard className="lg:col-span-3 p-4 space-y-4">
          {selectedAnnotation ? (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span className="font-mono-tactical uppercase text-cyan-300">Edit Marker</span>
                <button
                  type="button"
                  onClick={deleteSelected}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-red-500/15 border border-red-500/35 text-red-300 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" /> Delete
                </button>
              </div>
              <label className="block space-y-1">
                <span className="text-slate-400">Label Text</span>
                <input
                  value={selectedAnnotation.label ?? ''}
                  onChange={(e) => updateSelected({ label: e.target.value })}
                  className="w-full rounded bg-[#090b10] border border-white/15 px-2.5 py-2 text-white"
                />
              </label>
              {selectedAnnotation.tool === 'step-number' && (
                <label className="block space-y-1">
                  <span className="text-slate-400">Step #</span>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={selectedAnnotation.stepNumber ?? 1}
                    onChange={(e) => updateSelected({ stepNumber: Number(e.target.value) })}
                    className="w-full rounded bg-[#090b10] border border-white/15 px-2.5 py-2 text-white"
                  />
                </label>
              )}
              {(selectedAnnotation.tool === 'red-crosshair' ||
                selectedAnnotation.tool === 'yellow-crosshair' ||
                selectedAnnotation.tool === 'green-landing' ||
                selectedAnnotation.tool === 'highlight-zone') && (
                <label className="block space-y-1">
                  <span className="text-slate-400">Marker Radius ({selectedAnnotation.radius ?? 5}%)</span>
                  <input
                    type="range"
                    min={2}
                    max={16}
                    step={0.5}
                    value={selectedAnnotation.radius ?? 5}
                    onChange={(e) => updateSelected({ radius: Number(e.target.value) })}
                    className="w-full accent-[#ff4655]"
                  />
                </label>
              )}
              <div className="space-y-1">
                <span className="text-slate-400 block">Color</span>
                <div className="flex flex-wrap gap-1.5">
                  {COLOR_OPTIONS.map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => updateSelected({ color: c.key })}
                      className={`w-6 h-6 rounded border cursor-pointer ${
                        selectedAnnotation.color === c.key ? 'border-white scale-110' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: ANNOTATION_COLOR_HEX[c.key] }}
                      title={c.label}
                    />
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-400 rounded-lg bg-black/40 border border-white/10 p-3">
              Select the <strong className="text-white">Select / Move</strong> tool and click any placed annotation to move, rename, resize, or delete it.
            </div>
          )}

          <div className="space-y-2.5 text-xs pt-2 border-t border-white/10">
            {targetType === 'standalone' && (
              <label className="block space-y-1">
                <span className="text-slate-400 font-mono-tactical uppercase">Guide Title</span>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded bg-[#090b10] border border-white/15 px-2.5 py-2 text-white"
                />
              </label>
            )}
            <label className="block space-y-1">
              <span className="text-slate-400 font-mono-tactical uppercase">Execution Instructions</span>
              <textarea
                rows={3}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                className="w-full rounded bg-[#090b10] border border-white/15 px-2.5 py-2 text-white"
              />
            </label>
            <button
              type="button"
              onClick={() => void handleSave()}
              className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {targetType === 'standalone' ? 'Save Guide & Lineup' : `Save to Step ${targetStep}`}
            </button>
          </div>
        </TacticalCard>
      </div>

      {/* Saved Custom Visual Guides Library */}
      {savedProjects.length > 0 && (
        <TacticalCard className="p-5 space-y-3">
          <div className="font-display text-lg font-bold uppercase text-white">
            Your Saved Annotated Visual Guides ({savedProjects.length})
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {savedProjects.map((proj) => {
              const mapObj = db.maps.find((m) => m.displayName === proj.mapName)
              return (
                <div key={proj.id} className="rounded-xl bg-black/40 border border-white/10 p-3 space-y-2">
                  <div className="relative aspect-video rounded-lg bg-[#07090d] border border-white/10 overflow-hidden">
                    {proj.sourceType === 'screenshot' && proj.imageDataUrl ? (
                      <img src={proj.imageDataUrl} alt={proj.title} className="w-full h-full object-contain" />
                    ) : mapObj?.displayIcon ? (
                      <img src={mapObj.displayIcon} alt={proj.mapName} className="w-full h-full object-contain" />
                    ) : null}
                    <AnnotationSvgOverlay annotations={proj.annotations} />
                  </div>
                  <div className="text-xs font-bold text-white truncate">{proj.title}</div>
                  <div className="text-[11px] text-slate-400">
                    {proj.agentName} • {proj.mapName} ({proj.site}) • {proj.annotations.length} annotations
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setTargetType('standalone')
                        setTitle(proj.title)
                        setAgentName(proj.agentName)
                        setMapName(proj.mapName)
                        setSite(proj.site)
                        setInstructions(proj.instructions)
                        setSourceType(proj.sourceType)
                        setUploadedImage(proj.imageDataUrl ?? null)
                        setAnnotations(proj.annotations)
                        pushToast(`Loaded "${proj.title}" into Editor`, 'info')
                      }}
                      className="flex-1 py-1.5 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-white cursor-pointer"
                    >
                      Load into Canvas
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void deleteAnnotatedProject(proj.id).then(() =>
                          getAllAnnotatedProjects().then(setSavedProjects),
                        )
                      }}
                      className="p-1.5 rounded bg-red-950/30 border border-red-500/30 text-red-300 cursor-pointer"
                      aria-label="Delete guide"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </TacticalCard>
      )}
    </div>
  )
}
