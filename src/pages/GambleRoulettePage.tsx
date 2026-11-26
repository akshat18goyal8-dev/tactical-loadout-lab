import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Coins, Cpu, Dices, EyeOff, History, RefreshCw, ShieldCheck, User, Users, Zap } from 'lucide-react'
import {
  AbilityChallengePanel,
  AiLoadoutPanel,
  BlindChallengePanel,
  ChallengeHistoryPanel,
  RandomRoundRoulettePanel,
} from '../components/roulette/RoundAndAbilityPanels'
import { DuoTrioRoulettePanel, FiveStackRoulettePanel, SoloRoulettePanel } from '../components/roulette/SquadRoulettePanels'

type RouletteTab =
  | 'solo'
  | 'duo'
  | 'trio'
  | 'five-stack'
  | 'ai-loadout'
  | 'blind'
  | 'random-round'
  | 'ability'
  | 'history'

const TABS: { id: RouletteTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'solo', label: 'Solo', icon: User },
  { id: 'duo', label: 'Duo', icon: Users },
  { id: 'trio', label: 'Trio', icon: Users },
  { id: 'five-stack', label: '5-Stack', icon: Users },
  { id: 'ai-loadout', label: 'AI Loadout', icon: Cpu },
  { id: 'blind', label: 'Blind', icon: EyeOff },
  { id: 'random-round', label: 'Round Roulette', icon: RefreshCw },
  { id: 'ability', label: 'Ability', icon: Zap },
  { id: 'history', label: 'History', icon: History },
]

export function GambleRoulettePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialTab = (searchParams.get('tab') as RouletteTab) || 'solo'
  const [activeTab, setActiveTab] = useState<RouletteTab>(
    TABS.some((t) => t.id === initialTab) ? initialTab : 'solo',
  )

  useEffect(() => {
    const paramTab = searchParams.get('tab') as RouletteTab | null
    if (paramTab && TABS.some((t) => t.id === paramTab)) {
      setActiveTab(paramTab)
    }
  }, [searchParams])

  const selectTab = (tab: RouletteTab) => {
    setActiveTab(tab)
    setSearchParams({ tab })
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-mono-tactical uppercase tracking-widest text-[#ff4655]">
            <Dices className="w-3.5 h-3.5" />
            Section 01 • Tactical Challenge Engine
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase text-white mt-0.5">
            Gamble & Roulette
          </h1>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-950/30 border border-emerald-500/30 text-xs text-emerald-200">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="inline-flex items-center gap-1">
            <Coins className="w-3.5 h-3.5 text-amber-300" /> Virtual Credits Only — No Real Money
          </span>
        </div>
      </div>

      {/* Responsive Tab Rail */}
      <div className="flex md:flex-wrap gap-1.5 overflow-x-auto md:overflow-visible no-scrollbar pb-1 border-b border-white/10">
        {TABS.map((t) => {
          const Icon = t.icon
          const active = activeTab === t.id
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => selectTab(t.id)}
              className={`shrink-0 inline-flex items-center gap-2 px-3.5 py-2.5 rounded-t-lg text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
                active
                  ? 'border-[#ff4655] bg-[#ff4655]/15 text-white'
                  : 'border-transparent text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#ff4655]' : ''}`} />
              {t.label}
            </button>
          )
        })}
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === 'solo' && <SoloRoulettePanel />}
        {activeTab === 'duo' && <DuoTrioRoulettePanel mode="duo" />}
        {activeTab === 'trio' && <DuoTrioRoulettePanel mode="trio" />}
        {activeTab === 'five-stack' && <FiveStackRoulettePanel />}
        {activeTab === 'ai-loadout' && <AiLoadoutPanel />}
        {activeTab === 'blind' && <BlindChallengePanel />}
        {activeTab === 'random-round' && <RandomRoundRoulettePanel />}
        {activeTab === 'ability' && <AbilityChallengePanel />}
        {activeTab === 'history' && <ChallengeHistoryPanel />}
      </div>
    </div>
  )
}
