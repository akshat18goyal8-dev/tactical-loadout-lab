import React from 'react'

interface TacticalCardProps {
  children: React.ReactNode
  className?: string
  accent?: 'crimson' | 'cyan' | 'amber' | 'none'
  hoverable?: boolean
}

export function TacticalCard({
  children,
  className = '',
  accent = 'none',
  hoverable = false,
}: TacticalCardProps) {
  const accentBorder =
    accent === 'crimson'
      ? 'border-[#ff4655]/35'
      : accent === 'cyan'
      ? 'border-cyan-400/30'
      : accent === 'amber'
      ? 'border-amber-400/30'
      : 'border-white/10'

  return (
    <div
      className={`relative rounded-xl bg-[#10131a]/95 border ${accentBorder} shadow-lg ${
        hoverable ? 'hover:border-[#ff4655]/50 hover:bg-[#141923] transition-all duration-200' : ''
      } ${className}`}
    >
      {children}
    </div>
  )
}

export function RoleBadge({ role }: { role: string }) {
  const color =
    role === 'Duelist'
      ? 'bg-[#ff4655]/15 text-[#ff6b78] border-[#ff4655]/30'
      : role === 'Controller'
      ? 'bg-violet-500/15 text-violet-300 border-violet-500/30'
      : role === 'Initiator'
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
      : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider border ${color}`}>
      {role}
    </span>
  )
}
