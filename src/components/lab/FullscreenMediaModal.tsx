import { useEffect } from 'react'
import { ChevronLeft, ChevronRight, Compass, Maximize2, Minimize2, X } from 'lucide-react'
import type { GameMap } from '../../types/game'
import type { StepScreenshotOverride, VisualStepSpec } from '../../types/lab'
import { AnnotationSvgOverlay, computeMapFocusZoom } from './AnnotationSvgOverlay'

interface FullscreenMediaModalProps {
  open: boolean
  onClose: () => void
  steps: VisualStepSpec[]
  stepIdx: number
  onChangeStep: (idx: number) => void
  viewMode: 'map' | 'fps'
  onChangeViewMode: (m: 'map' | 'fps') => void
  siteZoom: boolean
  onToggleSiteZoom: () => void
  mapName: string
  site: string
  mapObj?: GameMap
  uploadedStepMedia?: StepScreenshotOverride
}

export function FullscreenMediaModal({
  open,
  onClose,
  steps,
  stepIdx,
  onChangeStep,
  viewMode,
  onChangeViewMode,
  siteZoom,
  onToggleSiteZoom,
  mapName,
  site,
  mapObj,
  uploadedStepMedia,
}: FullscreenMediaModalProps) {
  useEffect(() => {
    if (!open) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') onChangeStep(Math.max(0, stepIdx - 1))
      if (e.key === 'ArrowRight') onChangeStep(Math.min(steps.length - 1, stepIdx + 1))
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, onClose, onChangeStep, stepIdx, steps.length])

  if (!open) return null
  const currentStep = steps[Math.min(stepIdx, steps.length - 1)] ?? steps[0]
  const focusTransform = computeMapFocusZoom(currentStep.annotations)

  return (
    <div
      className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col justify-between p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Full-Screen Tactical Screenshot Viewer"
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          <div className="text-[11px] font-mono-tactical uppercase text-cyan-300">
            {mapName} • Site {site} • Step {stepIdx + 1} of {steps.length}
          </div>
          <h3 className="font-display text-xl sm:text-2xl font-bold uppercase text-white">
            {currentStep.title}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeViewMode(viewMode === 'map' ? 'fps' : 'map')}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white cursor-pointer"
          >
            {viewMode === 'map' ? 'Switch to First-Person View' : 'Switch to Map View'}
          </button>
          {viewMode === 'map' && (
            <button
              type="button"
              onClick={onToggleSiteZoom}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-xs font-semibold text-cyan-200 cursor-pointer"
            >
              {siteZoom ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              {siteZoom ? 'Site Zoom' : 'Full Map'}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#ff4655] hover:bg-[#e13b49] text-white text-xs font-bold uppercase cursor-pointer"
            aria-label="Close fullscreen viewer"
          >
            <X className="w-4 h-4" />
            Close
          </button>
        </div>
      </div>

      {/* Main Full-Screen Visual Viewport */}
      <div className="flex-1 min-h-0 flex items-center justify-center py-3 relative">
        <button
          type="button"
          disabled={stepIdx === 0}
          onClick={() => onChangeStep(Math.max(0, stepIdx - 1))}
          className="hidden sm:flex items-center justify-center w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white disabled:opacity-25 cursor-pointer mr-3 shrink-0"
          aria-label="Previous step fullscreen"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        {viewMode === 'fps' && uploadedStepMedia ? (
          <div className="relative w-full h-full max-w-6xl max-h-[72vh] rounded-xl bg-black border border-white/15 overflow-hidden flex items-center justify-center">
            <img
              src={uploadedStepMedia.imageDataUrl}
              alt={currentStep.title}
              className="w-full h-full object-contain"
            />
            <AnnotationSvgOverlay annotations={uploadedStepMedia.annotations} />
          </div>
        ) : (
          <div className="relative aspect-square h-full max-h-[72vh] max-w-full rounded-xl bg-[#07090d] border border-white/15 overflow-hidden">
            <div
              className="relative w-full h-full transition-transform duration-300"
              style={
                viewMode === 'map' && siteZoom
                  ? {
                      transform: `scale(${focusTransform.scale})`,
                      transformOrigin: `${focusTransform.originX}% ${focusTransform.originY}%`,
                    }
                  : undefined
              }
            >
              {mapObj?.displayIcon ? (
                <img src={mapObj.displayIcon} alt={`${mapName} minimap`} className="w-full h-full object-contain" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400">
                  <Compass className="w-6 h-6 mr-2" /> {mapName} Minimap
                </div>
              )}
              <AnnotationSvgOverlay
                annotations={currentStep.annotations}
                fontScale={viewMode === 'map' && siteZoom ? 0.65 : 1.0}
              />
            </div>
          </div>
        )}

        <button
          type="button"
          disabled={stepIdx >= steps.length - 1}
          onClick={() => onChangeStep(Math.min(steps.length - 1, stepIdx + 1))}
          className="hidden sm:flex items-center justify-center w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white disabled:opacity-25 cursor-pointer ml-3 shrink-0"
          aria-label="Next step fullscreen"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>

      {/* Bottom Step Directive + Mobile Prev/Next + Section 4 Legend */}
      <div className="border-t border-white/10 pt-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs sm:text-sm text-slate-200 max-w-4xl">{currentStep.description}</p>
          <div className="flex sm:hidden items-center gap-2">
            <button
              type="button"
              disabled={stepIdx === 0}
              onClick={() => onChangeStep(Math.max(0, stepIdx - 1))}
              className="px-3 py-1.5 rounded bg-white/10 text-xs text-white disabled:opacity-30"
            >
              ← Prev
            </button>
            <button
              type="button"
              disabled={stepIdx >= steps.length - 1}
              onClick={() => onChangeStep(Math.min(steps.length - 1, stepIdx + 1))}
              className="px-3 py-1.5 rounded bg-white/10 text-xs text-white disabled:opacity-30"
            >
              Next →
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] font-mono-tactical text-slate-400">
          <span className="text-[#ff7380]">◎ Red Circle: Player Start Pos</span>
          <span className="text-[#ff4655]">➔ Red Arrow: Direction / Movement</span>
          <span className="text-yellow-300">✦ Yellow Marker: Crosshair Aim</span>
          <span className="text-blue-400">■ Blue Marker: Ability Placement</span>
          <span className="text-emerald-400">● Green Marker: Landing / Effect Zone</span>
        </div>
      </div>
    </div>
  )
}
