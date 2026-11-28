import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BookOpen, Compass, Crosshair, Database, FlaskConical, ImagePlus, Layers, MapPin, Shield, Sparkles, Zap } from 'lucide-react'
import { AgentAcademyPanel, AbilityLabPanel, NewAgentLearningPanel } from '../components/lab/AcademyAndAbilityPanels'
import { AnnotatedScreenshotEditor } from '../components/lab/AnnotatedScreenshotEditor'
import { LabAdminDashboard } from '../components/lab/LabAdminDashboard'
import { LineupLibraryPanel, MapStrategiesPanel } from '../components/lab/LineupsAndMapsPanels'
import { SentinelAcademyPanel } from '../components/lab/SentinelAcademyPanel'
import { TeamSynergyPanel, WeaponLabPanel } from '../components/lab/SynergyAndWeaponPanels'

type LabTab =
  | 'academy'
  | 'abilities'
  | 'lineups'
  | 'sentinels'
  | 'editor'
  | 'admin'
  | 'maps'
  | 'synergy'
  | 'weapons'
  | 'new-agents'

const TABS: { id: LabTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'academy', label: 'Agent Academy', icon: BookOpen },
  { id: 'abilities', label: 'Ability Lab', icon: Zap },
  { id: 'lineups', label: 'Lineup Library', icon: MapPin },
  { id: 'sentinels', label: 'Sentinel Academy', icon: Shield },
  { id: 'editor', label: 'Screenshot Studio', icon: ImagePlus },
  { id: 'admin', label: 'Admin Manager', icon: Database },
  { id: 'maps', label: 'Map Strategies', icon: Compass },
  { id: 'synergy', label: 'Team Synergy', icon: Layers },
  { id: 'weapons', label: 'Weapon Lab', icon: Crosshair },
  { id: 'new-agents', label: 'New Agents', icon: Sparkles },
]

export function ValorantLabPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialTab = (searchParams.get('tab') as LabTab) || 'academy'
  const [activeTab, setActiveTab] = useState<LabTab>(TABS.some((t) => t.id === initialTab) ? initialTab : 'academy')

  const initialAgent = searchParams.get('agent')
  const initialMap = searchParams.get('map')
  const initialWeapon = searchParams.get('weapon')

  useEffect(() => {
    const paramTab = searchParams.get('tab') as LabTab | null
    if (paramTab && TABS.some((t) => t.id === paramTab)) {
      setActiveTab(paramTab)
    }
  }, [searchParams])

  const selectTab = (tab: LabTab) => {
    setActiveTab(tab)
    setSearchParams({ tab })
  }

  return (
    <div className="space-y-5">
      <div>
        <div className="inline-flex items-center gap-2 text-[11px] font-mono-tactical uppercase tracking-widest text-cyan-400">
          <FlaskConical className="w-3.5 h-3.5" />
          Section 02 • Tactical Knowledge & Analytics
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase text-white mt-0.5">
          Valorant Lab
        </h1>
      </div>

      {/* Scrollable Tab Rail */}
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
                  ? 'border-cyan-400 bg-cyan-500/10 text-white'
                  : 'border-transparent text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${active ? 'text-cyan-400' : ''}`} />
              {t.label}
            </button>
          )
        })}
      </div>

      <div>
        {activeTab === 'academy' && <AgentAcademyPanel initialAgentName={initialAgent} />}
        {activeTab === 'abilities' && <AbilityLabPanel />}
        {activeTab === 'lineups' && <LineupLibraryPanel />}
        {activeTab === 'sentinels' && <SentinelAcademyPanel />}
        {activeTab === 'editor' && <AnnotatedScreenshotEditor />}
        {activeTab === 'admin' && <LabAdminDashboard />}
        {activeTab === 'maps' && <MapStrategiesPanel initialMapName={initialMap} />}
        {activeTab === 'synergy' && <TeamSynergyPanel />}
        {activeTab === 'weapons' && <WeaponLabPanel initialWeaponName={initialWeapon} />}
        {activeTab === 'new-agents' && <NewAgentLearningPanel />}
      </div>
    </div>
  )
}
