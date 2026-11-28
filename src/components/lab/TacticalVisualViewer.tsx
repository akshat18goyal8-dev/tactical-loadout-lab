import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Compass,
  Crosshair,
  Expand,
  Film,
  ImagePlus,
  Map as MapIcon,
  Maximize2,
  Minimize2,
  Sparkles,
  Upload,
} from 'lucide-react'
import { CONTENT_STORE_EVENT } from '../../services/contentStore'
import { getAllStepScreenshotOverrides, makeStepMediaKey } from '../../services/mediaStorage'
import { buildLineupVisualSteps, buildSetupVisualSteps } from '../../services/visualStepBuilder'
import type { Agent, GameMap } from '../../types/game'
import type { SentinelSetup, StepScreenshotOverride, TacticalLineup, VisualStepSpec } from '../../types/lab'
import { AnnotationSvgOverlay, computeMapFocusZoom } from './AnnotationSvgOverlay'
import { FullscreenMediaModal } from './FullscreenMediaModal'

function toYoutubeEmbedUrl(url?: string): string | null {
  if (!url) return null
  try {
    const u = new URL(url)
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '')
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null
    }
    if (u.hostname.includes('youtube.com')) {
      if (u.pathname.startsWith('/embed/')) return url
      if (u.pathname.startsWith('/shorts/')) {
        const id = u.pathname.split('/')[2]
        return id ? `https://www.youtube-nocookie.com/embed/${id}` : null
      }
      const v = u.searchParams.get('v')
      return v ? `https://www.youtube-nocookie.com/embed/${v}` : null
    }
  } catch {
    return null
  }
  return null
}

type VisualViewerProps =
  | {
      targetType: 'lineup'
      lineup: TacticalLineup
      mapObj?: GameMap
      agentObj?: Agent
      setup?: never
    }
  | {
      targetType: 'setup'
      setup: SentinelSetup
      mapObj?: GameMap
      agentObj?: Agent
      lineup?: never
    }

export function TacticalVisualViewer(props: VisualViewerProps) {
  const navigate = useNavigate()
  const itemId = props.targetType === 'lineup' ? props.lineup.id : props.setup.id
  const mapName = props.targetType === 'lineup' ? props.lineup.mapName : props.setup.mapName
  const site = props.targetType === 'lineup' ? props.lineup.site : props.setup.site
  const videoUrl = props.targetType === 'lineup' ? props.lineup.videoRefUrl : props.setup.videoRefUrl

  const steps: VisualStepSpec[] = useMemo(() => {
    return props.targetType === 'lineup'
      ? buildLineupVisualSteps(props.lineup)
      : buildSetupVisualSteps(props.setup)
  }, [props])

  const [stepIdx, setStepIdx] = useState(0)
  const [viewMode, setViewMode] = useState<'map' | 'fps' | 'video'>('map')
  const [siteZoom, setSiteZoom] = useState(true)
  const [showMapCallouts, setShowMapCallouts] = useState(true)
  const [fullscreenOpen, setFullscreenOpen] = useState(false)
  const [overrides, setOverrides] = useState<Record<string, StepScreenshotOverride>>({})

  useEffect(() => {
    setStepIdx(0)
    if (viewMode === 'video' && !videoUrl) setViewMode('map')
  }, [itemId, videoUrl, viewMode])

  useEffect(() => {
    let active = true
    const loadOverrides = () => {
      void getAllStepScreenshotOverrides().then((res) => {
        if (active) setOverrides(res)
      })
    }
    loadOverrides()
    window.addEventListener(CONTENT_STORE_EVENT, loadOverrides)
    return () => {
      active = false
      window.removeEventListener(CONTENT_STORE_EVENT, loadOverrides)
    }
  }, [itemId])

  const currentStep = steps[Math.min(stepIdx, steps.length - 1)] ?? steps[0]
  const overrideKey = makeStepMediaKey(props.targetType, itemId, currentStep.stepNumber)
  const uploadedStepMedia = overrides[overrideKey]

  const allUploadedCount = useMemo(
    () => steps.filter((s) => !!overrides[makeStepMediaKey(props.targetType, itemId, s.stepNumber)]).length,
    [steps, overrides, props.targetType, itemId],
  )

  const focusTransform = useMemo(() => computeMapFocusZoom(currentStep.annotations), [currentStep.annotations])
  const ytEmbed = useMemo(() => toYoutubeEmbedUrl(videoUrl), [videoUrl])

  const abilityIcon = useMemo(() => {
    if (!props.agentObj) return null
    const targetAbName =
      props.targetType === 'lineup'
        ? props.lineup.abilityName
        : props.setup.utilities[Math.max(0, Math.min(stepIdx - 1, props.setup.utilities.length - 1))]?.abilityName
    if (!targetAbName) return null
    return props.agentObj.abilities.find((a) => a.displayName.toLowerCase() === targetAbName.toLowerCase())?.displayIcon ?? null
  }, [props, stepIdx])

  const launchEditor = () => {
    navigate(
      `/lab?tab=editor&targetType=${props.targetType}&targetId=${encodeURIComponent(itemId)}&step=${currentStep.stepNumber}&map=${encodeURIComponent(mapName)}&agent=${encodeURIComponent(props.targetType === 'lineup' ? props.lineup.agentName : props.setup.agentName)}&site=${encodeURIComponent(site)}`,
    )
  }

  return (
    <div className="space-y-3.5">
      {/* Step Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {steps.map((st, idx) => {
            const hasPhoto = !!overrides[makeStepMediaKey(props.targetType, itemId, st.stepNumber)]
            const active = idx === stepIdx
            return (
              <button
                key={st.key}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setStepIdx(idx)
                  if (viewMode === 'video') setViewMode('map')
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-mono-tactical uppercase cursor-pointer focus:outline-none ${
                  active
                    ? 'bg-[#ff4655] border-[#ff4655] text-white font-bold shadow-sm shadow-[#ff4655]/30'
                    : 'bg-black/40 border-white/10 text-slate-300 hover:border-white/30'
                }`}
              >
                {st.shortLabel}
                {hasPhoto && <Camera className="w-3 h-3 text-emerald-300" />}
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={stepIdx === 0}
            onClick={() => setStepIdx((p) => Math.max(0, p - 1))}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[11px] text-slate-300 hover:text-white disabled:opacity-35 cursor-pointer"
            aria-label="Previous visual step"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Prev
          </button>
          <span className="text-[11px] font-mono-tactical text-slate-400 px-1">
            {stepIdx + 1}/{steps.length}
          </span>
          <button
            type="button"
            disabled={stepIdx >= steps.length - 1}
            onClick={() => setStepIdx((p) => Math.min(steps.length - 1, p + 1))}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[11px] text-slate-300 hover:text-white disabled:opacity-35 cursor-pointer"
            aria-label="Next visual step"
          >
            Next <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* View Mode Switcher: Map View vs First-Person Gallery vs Video Demo + Fullscreen */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/40 border border-white/10 p-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewMode('map')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              viewMode === 'map'
                ? 'bg-cyan-500/20 border border-cyan-400 text-cyan-200'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
            Map View
          </button>
          <button
            type="button"
            onClick={() => setViewMode('fps')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              viewMode === 'fps'
                ? 'bg-[#ff4655]/20 border border-[#ff4655] text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            First-Person View {allUploadedCount > 0 ? `(${allUploadedCount}/${steps.length})` : ''}
          </button>
          {videoUrl && (
            <button
              type="button"
              onClick={() => setViewMode('video')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                viewMode === 'video'
                  ? 'bg-emerald-500/20 border border-emerald-400 text-emerald-200'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              Video Demo
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {viewMode === 'map' && (
            <>
              <button
                type="button"
                onClick={() => setSiteZoom((z) => !z)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-mono-tactical text-slate-300 cursor-pointer"
              >
                {siteZoom ? <Minimize2 className="w-3 h-3 text-cyan-400" /> : <Maximize2 className="w-3 h-3 text-cyan-400" />}
                {siteZoom ? 'Site Zoom' : 'Full Map'}
              </button>
              <button
                type="button"
                onClick={() => setShowMapCallouts((c) => !c)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-mono-tactical text-slate-300 cursor-pointer"
              >
                <Compass className="w-3 h-3 text-slate-400" />
                {showMapCallouts ? 'Callouts On' : 'Callouts Off'}
              </button>
            </>
          )}
          {viewMode !== 'video' && (
            <button
              type="button"
              onClick={() => setFullscreenOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/15 text-[11px] font-mono-tactical text-white cursor-pointer"
              aria-label="Open full-screen viewer"
            >
              <Expand className="w-3 h-3 text-cyan-300" />
              Fullscreen
            </button>
          )}
          <button
            type="button"
            onClick={launchEditor}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-[11px] font-mono-tactical text-emerald-300 cursor-pointer"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            {uploadedStepMedia ? 'Edit Step Media' : 'Upload Step Photo'}
          </button>
        </div>
      </div>

      {/* Main Visual Stage */}
      {viewMode === 'video' && videoUrl ? (
        <div className="relative aspect-video w-full rounded-xl bg-black border border-emerald-500/40 overflow-hidden">
          {ytEmbed ? (
            <iframe
              src={ytEmbed}
              title={`Demonstration video for ${mapName} ${site}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0"
            />
          ) : (
            <video src={videoUrl} controls playsInline preload="metadata" className="w-full h-full object-contain">
              Video format unsupported.
            </video>
          )}
        </div>
      ) : viewMode === 'map' ? (
        <div
          onDoubleClick={() => setFullscreenOpen(true)}
          className="relative aspect-square max-h-[390px] w-full mx-auto rounded-xl bg-[#07090d] border border-white/15 overflow-hidden group"
          title="Double-click to open Full-Screen Viewer"
        >
          <div
            className="relative w-full h-full transition-transform duration-300 ease-out"
            style={
              siteZoom
                ? {
                    transform: `scale(${focusTransform.scale})`,
                    transformOrigin: `${focusTransform.originX}% ${focusTransform.originY}%`,
                  }
                : undefined
            }
          >
            {props.mapObj?.displayIcon ? (
              <img
                src={props.mapObj.displayIcon}
                alt={`${mapName} tactical minimap`}
                loading="lazy"
                className="w-full h-full object-contain opacity-90"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-slate-500">
                Official {mapName} Minimap
              </div>
            )}

            {showMapCallouts &&
              props.mapObj &&
              props.mapObj.xMultiplier !== 0 &&
              props.mapObj.callouts.map((c, i) => {
                const leftPct = (c.location.y * props.mapObj!.xMultiplier + props.mapObj!.xScalarToAdd) * 100
                const topPct = (c.location.x * props.mapObj!.yMultiplier + props.mapObj!.yScalarToAdd) * 100
                if (leftPct < 3 || leftPct > 97 || topPct < 3 || topPct > 97) return null
                const isRelevant = c.superRegionName === site || c.superRegionName === 'Mid'
                return (
                  <div
                    key={`${c.regionName}-${i}`}
                    style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none ${
                      isRelevant ? 'opacity-80' : 'opacity-35'
                    }`}
                  >
                    <span className="px-1 py-0.2 rounded bg-black/70 border border-white/10 text-[7px] font-mono-tactical text-slate-200 whitespace-nowrap">
                      {c.regionName}
                    </span>
                  </div>
                )
              })}

            <AnnotationSvgOverlay
              annotations={currentStep.annotations}
              fontScale={siteZoom ? 0.72 : 1.05}
            />
          </div>

          <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded bg-black/80 border border-white/15 text-[10px] font-mono-tactical text-white uppercase">
            {mapName} • Site {site} • {currentStep.title}
          </div>
          <button
            type="button"
            onClick={() => setFullscreenOpen(true)}
            className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded bg-black/80 hover:bg-black border border-white/20 text-[10px] font-mono-tactical text-cyan-200 cursor-pointer inline-flex items-center gap-1"
          >
            <Expand className="w-3 h-3" /> Click to Expand
          </button>
        </div>
      ) : uploadedStepMedia ? (
        <div
          onDoubleClick={() => setFullscreenOpen(true)}
          className="relative aspect-video w-full rounded-xl bg-black border border-emerald-500/40 overflow-hidden"
        >
          <img
            src={uploadedStepMedia.imageDataUrl}
            alt={`Annotated gameplay screenshot for ${currentStep.title}`}
            loading="lazy"
            className="w-full h-full object-contain"
          />
          <AnnotationSvgOverlay annotations={uploadedStepMedia.annotations} />
          <div className="absolute top-2.5 left-2.5 flex items-center gap-2">
            <span className="px-2.5 py-1 rounded bg-emerald-950/90 border border-emerald-400/50 text-[10px] font-mono-tactical text-emerald-200 uppercase">
              Uploaded Gameplay Screenshot • Annotated
            </span>
          </div>
          <button
            type="button"
            onClick={() => setFullscreenOpen(true)}
            className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded bg-black/80 border border-white/20 text-[10px] font-mono-tactical text-white cursor-pointer inline-flex items-center gap-1"
          >
            <Expand className="w-3 h-3" /> Fullscreen
          </button>
        </div>
      ) : (
        <div className="rounded-xl bg-gradient-to-br from-[#0e121b] via-[#0a0c12] to-[#130d12] border border-white/15 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-2">
              <Crosshair className="w-4 h-4 text-yellow-400" />
              <span className="text-xs font-mono-tactical uppercase text-white">
                First-Person HUD Aim & Config Blueprint — {currentStep.shortLabel}
              </span>
            </div>
            <span className="text-[10px] font-mono-tactical px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/35 text-amber-200">
              No In-Game WebP/JPG/PNG Uploaded Yet
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-7 rounded-xl bg-black/55 border border-white/10 p-4 space-y-3">
              <div className="flex items-center justify-between text-[11px] font-mono-tactical text-slate-400">
                <span className="text-[#ff7380]">Stand: {currentStep.callout}</span>
                <span className="text-blue-400">{mapName} • Site {site}</span>
              </div>

              <div className="relative h-36 rounded-lg bg-[#07090d] border border-white/10 overflow-hidden flex items-center justify-center">
                <div className="absolute inset-0 opacity-20 tactical-grid-bg" />
                <div className="relative flex flex-col items-center gap-2 text-center px-4">
                  <div className="relative w-12 h-12 rounded-full border-2 border-yellow-400 bg-yellow-400/10 flex items-center justify-center">
                    <div className="w-1.5 h-1.5 rounded-full bg-white" />
                    <div className="absolute -top-2 left-1/2 -translate-x-1/2 px-1.5 py-0.2 rounded bg-black/90 border border-yellow-400/60 text-[9px] font-mono-tactical text-yellow-300">
                      CROSSHAIR
                    </div>
                  </div>
                  <p className="text-xs text-slate-200 max-w-md leading-snug">
                    {props.targetType === 'lineup'
                      ? currentStep.stepNumber === 2
                        ? props.lineup.crosshairPlacement
                        : currentStep.description
                      : currentStep.description}
                  </p>
                </div>
              </div>

              <div className="text-[11px] text-slate-400">
                <strong className="text-yellow-300 font-mono-tactical">HUD Reference:</strong>{' '}
                {props.targetType === 'lineup' ? props.lineup.aimReference : props.setup.anchorPosition.note}
              </div>
            </div>

            <div className="md:col-span-5 space-y-3">
              <div className="rounded-xl bg-black/50 border border-white/10 p-3.5 space-y-2.5">
                <div className="flex items-center gap-2.5">
                  {abilityIcon ? (
                    <img
                      src={abilityIcon}
                      alt="Ability icon"
                      loading="lazy"
                      className="w-9 h-9 rounded bg-white/5 p-1 object-contain border border-white/10"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded bg-blue-500/15 border border-blue-400/35 flex items-center justify-center">
                      <Sparkles className="w-4 h-4 text-blue-300" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">
                      {props.targetType === 'lineup' ? props.lineup.abilityName : props.setup.agentName} Config
                    </div>
                    <div className="text-[11px] font-mono-tactical text-blue-300">
                      {props.targetType === 'lineup' && props.lineup.abilityConfig
                        ? `[${props.lineup.abilityConfig.keybind}] • ${props.lineup.abilityConfig.stance}`
                        : currentStep.abilityConfigSummary || `Step ${currentStep.stepNumber} Ability Placement`}
                    </div>
                  </div>
                </div>

                {props.targetType === 'lineup' && props.lineup.abilityConfig && (
                  <div className="grid grid-cols-2 gap-2 text-[11px] font-mono-tactical pt-1">
                    <div className="rounded bg-white/5 p-2">
                      <span className="text-slate-400 block text-[9px]">CHARGE</span>
                      <span className="text-white">{props.lineup.abilityConfig.chargeBars}</span>
                    </div>
                    <div className="rounded bg-white/5 p-2">
                      <span className="text-slate-400 block text-[9px]">BOUNCES</span>
                      <span className="text-white">{props.lineup.abilityConfig.bounces}</span>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={launchEditor}
                className="w-full py-2.5 px-3 rounded-lg bg-[#ff4655] hover:bg-[#e13b49] text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Attach WebP/JPG/PNG for Step {currentStep.stepNumber}
              </button>
              <p className="text-[10px] text-slate-500 leading-snug">
                No fabricated third-party gameplay photos displayed. Attach authorized WebP/JPG/PNG frames in Screenshot Studio.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Step-by-Step Image Filmstrip Gallery */}
      <div className="grid grid-cols-5 sm:grid-cols-6 gap-2">
        {steps.map((st, idx) => {
          const media = overrides[makeStepMediaKey(props.targetType, itemId, st.stepNumber)]
          const active = idx === stepIdx
          return (
            <button
              key={`thumb-${st.key}`}
              type="button"
              onClick={() => {
                setStepIdx(idx)
                if (media) setViewMode('fps')
                else setViewMode('map')
              }}
              className={`group relative rounded-lg border overflow-hidden text-left cursor-pointer transition-all ${
                active ? 'border-[#ff4655] ring-1 ring-[#ff4655]' : 'border-white/10 hover:border-white/30'
              }`}
            >
              <div className="aspect-video bg-[#07090d] relative overflow-hidden">
                {media ? (
                  <img
                    src={media.imageDataUrl}
                    alt={st.shortLabel}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                ) : props.mapObj?.displayIcon ? (
                  <img
                    src={props.mapObj.displayIcon}
                    alt={st.shortLabel}
                    loading="lazy"
                    className="w-full h-full object-cover opacity-55"
                  />
                ) : null}
                <AnnotationSvgOverlay annotations={media ? media.annotations : st.annotations} fontScale={0.5} />
                <span className="absolute top-1 left-1 px-1 rounded bg-black/80 text-[9px] font-mono-tactical text-white">
                  {st.stepNumber}
                </span>
                {media && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-400" title="Custom Screenshot Attached" />
                )}
              </div>
              <div className="px-1.5 py-1 bg-[#0c1018] text-[9px] font-mono-tactical text-slate-300 truncate">
                {st.shortLabel}
              </div>
            </button>
          )
        })}
      </div>

      {/* Active Step Tactical Breakdown + Section 4 Color Legend */}
      <div className="rounded-xl bg-black/45 border border-white/10 p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-white uppercase tracking-wide">{currentStep.title}</span>
          <span className="text-[11px] font-mono-tactical text-cyan-300">{currentStep.callout}</span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">{currentStep.description}</p>

        {/* Strict Section 4 Color Legend */}
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 pt-2 border-t border-white/10 text-[10px] font-mono-tactical text-slate-400">
          <span className="inline-flex items-center gap-1 text-[#ff7380]">◎ Red Circle: Player Start Pos</span>
          <span className="inline-flex items-center gap-1 text-[#ff4655]">➔ Red Arrow: Direction / Move</span>
          <span className="inline-flex items-center gap-1 text-yellow-300">✦ Yellow Marker: Crosshair Aim</span>
          <span className="inline-flex items-center gap-1 text-blue-400">■ Blue Marker: Ability Placement</span>
          <span className="inline-flex items-center gap-1 text-emerald-400">● Green Marker: Landing / Effect Zone</span>
        </div>
      </div>

      <FullscreenMediaModal
        open={fullscreenOpen}
        onClose={() => setFullscreenOpen(false)}
        steps={steps}
        stepIdx={stepIdx}
        onChangeStep={setStepIdx}
        viewMode={viewMode === 'video' ? 'map' : viewMode}
        onChangeViewMode={(m) => setViewMode(m)}
        siteZoom={siteZoom}
        onToggleSiteZoom={() => setSiteZoom((z) => !z)}
        mapName={mapName}
        site={site}
        mapObj={props.mapObj}
        uploadedStepMedia={uploadedStepMedia}
      />
    </div>
  )
}
