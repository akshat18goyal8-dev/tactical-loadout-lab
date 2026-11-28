import { ANNOTATION_COLOR_HEX } from '../../services/mediaStorage'
import type { AnnotationItem } from '../../types/lab'

interface AnnotationSvgOverlayProps {
  annotations: AnnotationItem[]
  selectedId?: string | null
  onSelectItem?: (id: string) => void
  onPointerDownItem?: (e: React.PointerEvent, id: string) => void
  interactive?: boolean
  fontScale?: number
}

export function AnnotationSvgOverlay({
  annotations,
  selectedId,
  onSelectItem,
  onPointerDownItem,
  interactive = false,
  fontScale = 1,
}: AnnotationSvgOverlayProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={`absolute inset-0 w-full h-full ${interactive ? '' : 'pointer-events-none'}`}
      preserveAspectRatio="none"
    >
      <defs>
        {(['red', 'yellow', 'blue', 'green', 'amber', 'violet', 'white'] as const).map((colorKey) => (
          <marker
            key={colorKey}
            id={`tll-arrow-${colorKey}`}
            markerWidth="4.5"
            markerHeight="4.5"
            refX="3.5"
            refY="2.25"
            orient="auto"
          >
            <polygon points="0 0, 4.5 2.25, 0 4.5" fill={ANNOTATION_COLOR_HEX[colorKey]} />
          </marker>
        ))}
      </defs>

      {annotations.map((item) => {
        const hex = ANNOTATION_COLOR_HEX[item.color] || '#ff4655'
        const isSelected = selectedId === item.id
        const pointerProps = interactive
          ? {
              onClick: (e: React.MouseEvent) => {
                e.stopPropagation()
                onSelectItem?.(item.id)
              },
              onPointerDown: (e: React.PointerEvent) => {
                e.stopPropagation()
                onPointerDownItem?.(e, item.id)
              },
              style: { cursor: 'move' },
            }
          : {}

        const fz = 2.6 * fontScale

        if (item.tool === 'highlight-zone') {
          const r = item.radius ?? 6
          return (
            <g key={item.id} {...pointerProps}>
              <circle
                cx={item.x}
                cy={item.y}
                r={r}
                fill={hex}
                fillOpacity={0.18}
                stroke={hex}
                strokeWidth={isSelected ? 0.9 : 0.6}
                strokeDasharray="1.8 1.2"
              />
              {item.label && (
                <text
                  x={item.x}
                  y={Math.min(97, item.y + r + 3)}
                  textAnchor="middle"
                  fill={hex}
                  fontSize={fz}
                  fontWeight="700"
                  paintOrder="stroke"
                  stroke="#08090c"
                  strokeWidth="0.9"
                >
                  {item.label}
                </text>
              )}
            </g>
          )
        }

        if (item.tool === 'red-arrow' || item.tool === 'blue-arrow') {
          const x2 = item.x2 ?? item.x + 12
          const y2 = item.y2 ?? item.y - 12
          const mx = (item.x + x2) / 2
          const my = (item.y + y2) / 2
          return (
            <g key={item.id} {...pointerProps}>
              <line
                x1={item.x}
                y1={item.y}
                x2={x2}
                y2={y2}
                stroke={hex}
                strokeWidth={isSelected ? 1.5 : 1.05}
                markerEnd={`url(#tll-arrow-${item.color})`}
                strokeLinecap="round"
              />
              {item.label && (
                <text
                  x={mx}
                  y={Math.max(4, my - 2)}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize={fz}
                  fontWeight="700"
                  paintOrder="stroke"
                  stroke="#08090c"
                  strokeWidth="1"
                >
                  {item.label}
                </text>
              )}
            </g>
          )
        }

        if (item.tool === 'movement-line') {
          const x2 = item.x2 ?? item.x + 10
          const y2 = item.y2 ?? item.y
          return (
            <g key={item.id} {...pointerProps}>
              <line
                x1={item.x}
                y1={item.y}
                x2={x2}
                y2={y2}
                stroke={hex}
                strokeWidth={isSelected ? 1.4 : 0.95}
                strokeDasharray="2.2 1.2"
                markerEnd={`url(#tll-arrow-${item.color})`}
              />
              {item.label && (
                <text
                  x={(item.x + x2) / 2}
                  y={Math.max(4, (item.y + y2) / 2 - 2)}
                  textAnchor="middle"
                  fill={hex}
                  fontSize={fz * 0.92}
                  fontWeight="700"
                  paintOrder="stroke"
                  stroke="#08090c"
                  strokeWidth="0.9"
                >
                  {item.label}
                </text>
              )}
            </g>
          )
        }

        if (item.tool === 'trajectory-path') {
          const x2 = item.x2 ?? item.x + 18
          const y2 = item.y2 ?? item.y - 14
          const cx = item.cx ?? (item.x + x2) / 2
          const cy = item.cy ?? Math.min(item.y, y2) - 10
          return (
            <g key={item.id} {...pointerProps}>
              <path
                d={`M ${item.x} ${item.y} Q ${cx} ${cy} ${x2} ${y2}`}
                fill="none"
                stroke={hex}
                strokeWidth={isSelected ? 1.4 : 1.0}
                strokeDasharray="2.4 1.2"
                markerEnd={`url(#tll-arrow-${item.color})`}
              />
              {item.label && (
                <text
                  x={cx}
                  y={Math.max(4, cy - 1.5)}
                  textAnchor="middle"
                  fill={hex}
                  fontSize={fz * 0.95}
                  fontWeight="700"
                  paintOrder="stroke"
                  stroke="#08090c"
                  strokeWidth="0.9"
                >
                  {item.label}
                </text>
              )}
            </g>
          )
        }

        if (item.tool === 'red-crosshair' || item.tool === 'yellow-crosshair') {
          const r = item.radius ?? 4.5
          return (
            <g key={item.id} {...pointerProps}>
              <circle
                cx={item.x}
                cy={item.y}
                r={r}
                fill={hex}
                fillOpacity={0.14}
                stroke={hex}
                strokeWidth={isSelected ? 1.0 : 0.75}
              />
              <line x1={item.x - r * 1.4} y1={item.y} x2={item.x - 1.2} y2={item.y} stroke={hex} strokeWidth="0.75" />
              <line x1={item.x + 1.2} y1={item.y} x2={item.x + r * 1.4} y2={item.y} stroke={hex} strokeWidth="0.75" />
              <line x1={item.x} y1={item.y - r * 1.4} x2={item.x} y2={item.y - 1.2} stroke={hex} strokeWidth="0.75" />
              <line x1={item.x} y1={item.y + 1.2} x2={item.x} y2={item.y + r * 1.4} stroke={hex} strokeWidth="0.75" />
              <circle cx={item.x} cy={item.y} r="0.85" fill="#ffffff" />
              {item.label && (
                <text
                  x={item.x}
                  y={Math.min(97, item.y + r + 3.2)}
                  textAnchor="middle"
                  fill={hex}
                  fontSize={fz * 0.92}
                  fontWeight="700"
                  paintOrder="stroke"
                  stroke="#08090c"
                  strokeWidth="1"
                >
                  {item.label}
                </text>
              )}
            </g>
          )
        }

        if (item.tool === 'green-landing') {
          const r = item.radius ?? 3.8
          return (
            <g key={item.id} {...pointerProps}>
              <circle cx={item.x} cy={item.y} r={r} fill={hex} fillOpacity={0.22} stroke={hex} strokeWidth={isSelected ? 1.0 : 0.7} />
              <circle cx={item.x} cy={item.y} r={r * 0.45} fill={hex} stroke="#ffffff" strokeWidth="0.5" />
              {item.label && (
                <text
                  x={item.x}
                  y={Math.min(97, item.y + r + 3.2)}
                  textAnchor="middle"
                  fill="#bbf7d0"
                  fontSize={fz * 0.92}
                  fontWeight="700"
                  paintOrder="stroke"
                  stroke="#08090c"
                  strokeWidth="1"
                >
                  {item.label}
                </text>
              )}
            </g>
          )
        }

        if (
          item.tool === 'start-marker' ||
          item.tool === 'red-circle' ||
          item.tool === 'utility-marker' ||
          item.tool === 'blue-marker'
        ) {
          const isStartCircle = item.tool === 'start-marker' || item.tool === 'red-circle'
          const r = isStartCircle ? 2.6 : 2.5
          return (
            <g key={item.id} {...pointerProps}>
              <circle
                cx={item.x}
                cy={item.y}
                r={r + 1.8}
                fill={hex}
                fillOpacity={0.22}
                stroke={isSelected ? '#ffffff' : hex}
                strokeWidth={isSelected ? 0.85 : 0.55}
              />
              {isStartCircle ? (
                <circle cx={item.x} cy={item.y} r={r} fill="none" stroke={hex} strokeWidth="0.95" />
              ) : (
                <rect
                  x={item.x - r * 0.85}
                  y={item.y - r * 0.85}
                  width={r * 1.7}
                  height={r * 1.7}
                  rx="0.5"
                  fill={hex}
                  stroke="#08090c"
                  strokeWidth="0.5"
                />
              )}
              {isStartCircle && <circle cx={item.x} cy={item.y} r="0.9" fill={hex} />}
              {item.label && (
                <text
                  x={item.x}
                  y={Math.min(97, item.y + r + 4.4)}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize={fz * 0.9}
                  fontWeight="700"
                  paintOrder="stroke"
                  stroke="#08090c"
                  strokeWidth="1.0"
                >
                  {item.label}
                </text>
              )}
            </g>
          )
        }

        if (item.tool === 'step-number') {
          return (
            <g key={item.id} {...pointerProps}>
              <circle
                cx={item.x}
                cy={item.y}
                r="3.0"
                fill="#0b0d13"
                stroke={isSelected ? '#ff4655' : hex}
                strokeWidth={isSelected ? 1.0 : 0.65}
              />
              <text
                x={item.x}
                y={item.y + 1.05}
                textAnchor="middle"
                fill={hex}
                fontSize="2.8"
                fontWeight="800"
              >
                {item.stepNumber ?? 1}
              </text>
            </g>
          )
        }

        // text-label
        return (
          <g key={item.id} {...pointerProps}>
            <text
              x={item.x}
              y={item.y}
              textAnchor="middle"
              fill={hex}
              fontSize={fz * 1.05}
              fontWeight="700"
              paintOrder="stroke"
              stroke="#08090c"
              strokeWidth="1.1"
            >
              {item.label || 'Note'}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

/**
 * Compute zoomed CSS transform centered cleanly on a set of annotations
 * so corners/chokes on official minimaps are super legible.
 */
export function computeMapFocusZoom(annotations: AnnotationItem[]): {
  scale: number
  originX: number
  originY: number
} {
  if (!annotations.length) return { scale: 1, originX: 50, originY: 50 }
  const xs: number[] = []
  const ys: number[] = []
  annotations.forEach((a) => {
    xs.push(a.x)
    ys.push(a.y)
    if (a.x2 !== undefined) xs.push(a.x2)
    if (a.y2 !== undefined) ys.push(a.y2)
  })
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)

  const span = Math.max(maxX - minX, maxY - minY, 16)
  const scale = Math.max(1.25, Math.min(2.25, 68 / span))
  const originX = Math.max(18, Math.min(82, (minX + maxX) / 2))
  const originY = Math.max(18, Math.min(82, (minY + maxY) / 2))
  return { scale, originX, originY }
}
