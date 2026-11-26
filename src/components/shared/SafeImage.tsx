import { useState } from 'react'
import { Shield } from 'lucide-react'

interface SafeImageProps {
  src?: string | null
  alt: string
  className?: string
  fallbackLabel?: string
}

export function SafeImage({ src, alt, className = '', fallbackLabel }: SafeImageProps) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#141822] text-slate-500 border border-white/5 ${className}`}
        aria-label={alt}
      >
        <Shield className="w-5 h-5 text-[#ff4655]/60 mb-1" />
        {fallbackLabel && <span className="text-[10px] uppercase tracking-wider">{fallbackLabel}</span>}
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  )
}
