import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CheckCircle2, Edit3, Eye, RefreshCw, Shield, ShieldAlert, ShieldCheck, Wrench } from 'lucide-react'
import { useGameData } from '../../context/GameDataContext'
import { CONTENT_STORE_EVENT, getMergedSentinelSetups } from '../../services/contentStore'
import type { LineupDifficulty, SentinelName, SentinelSetup, SentinelSetupCategory } from '../../types/lab'
import { RoleBadge, TacticalCard } from '../layout/TacticalCard'
import { SafeImage } from '../shared/SafeImage'
import { TacticalVisualViewer } from './TacticalVisualViewer'

const SENTINEL_ROSTER: SentinelName[] = ['Cypher', 'Killjoy', 'Sage', 'Chamber', 'Deadlock', 'Vyse', 'Veto']

const CATEGORIES: ('All' | SentinelSetupCategory)[] = [
  'All',
  'Defensive Site Setup',
  'One-Way / Hidden Trap',
  'Anti-Flank Setup',
  'Retake Setup',
  'Post-Plant Setup',
  'Wall Boost & Off-Angle',
]

export function SentinelAcademyPanel() {
  const { db } = useGameData()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const paramAgent = searchParams.get('agent') as SentinelName | null
  const paramSetupId = searchParams.get('setup')

  const [allSetups, setAllSetups] = useState<SentinelSetup[]>(() => getMergedSentinelSetups())

  useEffect(() => {
    const sync = () => setAllSetups(getMergedSentinelSetups())
    window.addEventListener(CONTENT_STORE_EVENT, sync)
    return () => window.removeEventListener(CONTENT_STORE_EVENT, sync)
  }, [])

  const [agentFilter, setAgentFilter] = useState<'All' | SentinelName>(
    paramAgent && SENTINEL_ROSTER.includes(paramAgent) ? paramAgent : 'All',
  )
  const [mapFilter, setMapFilter] = useState('All')
  const [categoryFilter, setCategoryFilter] = useState<'All' | SentinelSetupCategory>('All')
  const [diffFilter, setDiffFilter] = useState<'All' | LineupDifficulty>('All')
  const [search, setSearch] = useState('')

  useEffect(() => {
    if (paramAgent && SENTINEL_ROSTER.includes(paramAgent)) {
      setAgentFilter(paramAgent)
    }
  }, [paramAgent])

  const filtered = useMemo(() => {
    return allSetups.filter((s) => {
      if (agentFilter !== 'All' && s.agentName !== agentFilter) return false
      if (mapFilter !== 'All' && s.mapName !== mapFilter) return false
      if (categoryFilter !== 'All' && s.category !== categoryFilter) return false
      if (diffFilter !== 'All' && s.difficulty !== diffFilter) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        return (
          s.title.toLowerCase().includes(q) ||
          s.agentName.toLowerCase().includes(q) ||
          s.mapName.toLowerCase().includes(q) ||
          s.utilities.some((u) => u.abilityName.toLowerCase().includes(q) || u.whyHere.toLowerCase().includes(q))
        )
      }
      return true
    })
  }, [allSetups, agentFilter, mapFilter, categoryFilter, diffFilter, search])

  const [selectedId, setSelectedId] = useState<string>(paramSetupId || allSetups[0]?.id || '')

  useEffect(() => {
    if (paramSetupId) setSelectedId(paramSetupId)
  }, [paramSetupId])

  const activeSetup = useMemo(
    () => filtered.find((s) => s.id === selectedId) ?? filtered[0] ?? null,
    [filtered, selectedId],
  )

  const activeMapObj = useMemo(
    () => (activeSetup ? db.maps.find((m) => m.displayName === activeSetup.mapName) : undefined),
    [db.maps, activeSetup],
  )

  const activeAgentObj = useMemo(
    () => (activeSetup ? db.agents.find((a) => a.displayName === activeSetup.agentName) : undefined),
    [db.agents, activeSetup],
  )

  const availableMaps = useMemo(
    () => Array.from(new Set(allSetups.map((s) => s.mapName))).sort(),
    [allSetups],
  )

  return (
    <div className="space-y-5">
      {/* Banner & Sentinel Roster Selector */}
      <TacticalCard accent="cyan" className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-tactical uppercase text-cyan-300">
              <Shield className="w-3.5 h-3.5" />
              Sentinel Setup Academy • Defensive Hold & Anti-Flank Blueprints
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white mt-0.5">
              Master Every Sentinel Anchor Kit
            </h2>
          </div>
          <span className="px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-xs font-mono-tactical text-cyan-200">
            {allSetups.length} Multi-Utility Setups • {SENTINEL_ROSTER.length} Sentinels
          </span>
        </div>

        {/* Clickable Sentinel Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          <button
            type="button"
            onClick={() => setAgentFilter('All')}
            className={`p-2.5 rounded-xl border text-center cursor-pointer transition-all ${
              agentFilter === 'All'
                ? 'bg-cyan-500/20 border-cyan-400 text-white'
                : 'bg-black/40 border-white/10 text-slate-300 hover:border-white/30'
            }`}
          >
            <div className="font-display text-lg font-bold uppercase">ALL</div>
            <div className="text-[10px] font-mono-tactical text-slate-400">{allSetups.length} Setups</div>
          </button>

          {SENTINEL_ROSTER.map((sName) => {
            const ag = db.agents.find((a) => a.displayName === sName)
            const count = allSetups.filter((s) => s.agentName === sName).length
            const active = agentFilter === sName
            return (
              <button
                key={sName}
                type="button"
                onClick={() => setAgentFilter(sName)}
                className={`p-2 rounded-xl border text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-1 ${
                  active
                    ? 'bg-[#ff4655]/20 border-[#ff4655] text-white'
                    : 'bg-black/40 border-white/10 text-slate-300 hover:border-white/30'
                }`}
              >
                {ag?.displayIcon && (
                  <SafeImage src={ag.displayIcon} alt={sName} className="w-8 h-8 rounded object-cover" />
                )}
                <div className="text-xs font-bold uppercase">{sName}</div>
                <div className="text-[10px] font-mono-tactical text-slate-400">{count} Setups</div>
              </button>
            )
          })}
        </div>

        {/* Search & Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ability (Interceptor, Chokehold, One-way, Shear)..."
            className="sm:col-span-2 rounded-lg bg-[#090b10] border border-white/15 px-3 py-2 text-white focus:border-cyan-400 focus:outline-none"
          />
          <select value={mapFilter} onChange={(e) => setMapFilter(e.target.value)} className="rounded-lg bg-[#090b10] border border-white/15 px-2.5 py-2 text-white">
            <option value="All">All Maps</option>
            {availableMaps.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value as 'All' | SentinelSetupCategory)} className="rounded-lg bg-[#090b10] border border-white/15 px-2 py-2 text-white">
              {CATEGORIES.map((c) => <option key={c} value={c}>{c === 'All' ? 'All Types' : c}</option>)}
            </select>
            <select value={diffFilter} onChange={(e) => setDiffFilter(e.target.value as 'All' | LineupDifficulty)} className="rounded-lg bg-[#090b10] border border-white/15 px-2 py-2 text-white">
              <option value="All">Any Diff</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>
        </div>
      </TacticalCard>

      {/* Main Content: Setup List + Interactive Visual Blueprint & Explanations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 space-y-2.5 max-h-[820px] overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <TacticalCard className="p-6 text-center text-xs text-slate-400">
              No Sentinel setups match these filters.
            </TacticalCard>
          ) : (
            filtered.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedId(s.id)}
                className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                  activeSetup?.id === s.id
                    ? 'bg-cyan-500/15 border-cyan-400'
                    : 'bg-[#10131a] border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono-tactical uppercase px-1.5 py-0.5 rounded bg-white/10 text-cyan-200">
                    {s.agentName} • {s.mapName} ({s.site})
                  </span>
                  <span className="text-[10px] font-mono-tactical text-emerald-300">{s.difficulty}</span>
                </div>
                <div className="font-semibold text-sm text-white mt-1.5">{s.title}</div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {s.category} • {s.utilities.map((u) => u.abilityName).join(' + ')}
                </div>
              </button>
            ))
          )}
        </div>

        {activeSetup && (
          <div className="lg:col-span-8 space-y-4">
            <TacticalCard accent="crimson" className="p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/10 pb-3">
                <div className="flex items-center gap-3">
                  {activeAgentObj?.displayIcon && (
                    <SafeImage
                      src={activeAgentObj.displayIcon}
                      alt={activeSetup.agentName}
                      className="w-12 h-12 rounded-xl object-cover border border-white/15 bg-black/50"
                    />
                  )}
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <RoleBadge role="Sentinel" />
                      <span className="text-xs font-mono-tactical text-cyan-300">
                        {activeSetup.agentName} • {activeSetup.mapName} (Site {activeSetup.site})
                      </span>
                      <span className="text-[10px] font-mono-tactical px-2 py-0.5 rounded bg-white/10 text-slate-200">
                        {activeSetup.category}
                      </span>
                    </div>
                    <h3 className="font-display text-2xl font-bold uppercase text-white mt-1">{activeSetup.title}</h3>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-mono-tactical px-2.5 py-1 rounded-full border ${
                      activeSetup.verified
                        ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                        : 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                    }`}
                  >
                    {activeSetup.verified ? <CheckCircle2 className="w-3.5 h-3.5" /> : <ShieldAlert className="w-3.5 h-3.5" />}
                    {activeSetup.verified ? activeSetup.patchCompatibility : 'Unverified Import'}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate(`/lab?tab=admin&editType=setup&editId=${encodeURIComponent(activeSetup.id)}`)}
                    className="inline-flex items-center gap-1 text-[11px] font-mono-tactical px-2.5 py-1 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" /> Edit Setup
                  </button>
                </div>
              </div>

              {/* Hybrid Step-by-Step Visual Viewer */}
              <TacticalVisualViewer
                targetType="setup"
                setup={activeSetup}
                mapObj={activeMapObj}
                agentObj={activeAgentObj}
              />
            </TacticalCard>

            {/* Detailed Utility Reasoning Cards (Why Each Placement + Advantage) */}
            <TacticalCard className="p-5 space-y-3">
              <div className="font-display text-lg font-bold uppercase text-white flex items-center gap-2">
                <Wrench className="w-4 h-4 text-blue-400" />
                Individual Ability Placements (Why Each Spot Works)
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                {activeSetup.utilities.map((u) => (
                  <div key={u.order} className="rounded-xl bg-black/45 border border-white/10 p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-white">
                        #{u.order} {u.abilityName}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-blue-500/15 border border-blue-400/35 font-mono-tactical text-[10px] text-blue-300">
                        [{u.keybind}]
                      </span>
                    </div>
                    <div className="text-[11px] font-mono-tactical text-cyan-300">{u.placementCallout}</div>
                    <p className="text-slate-300 leading-relaxed">
                      <strong className="text-white">Why Here:</strong> {u.whyHere}
                    </p>
                    <p className="text-emerald-200/90 leading-relaxed">
                      <strong className="text-emerald-300">Advantage:</strong> {u.tacticalAdvantage}
                    </p>
                  </div>
                ))}
              </div>
            </TacticalCard>

            {/* Enemy Entry Detection + Retake/Fallback + Trigger Sequence */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <TacticalCard className="p-4 space-y-2.5">
                <div className="font-mono-tactical uppercase text-[#ff7380] flex items-center gap-1.5">
                  <Eye className="w-4 h-4" /> Enemy Entry Detection & Trigger Chain
                </div>
                <p className="text-slate-200 leading-relaxed bg-black/35 border border-white/10 rounded-lg p-2.5">
                  {activeSetup.enemyEntryDetection}
                </p>
                <div className="space-y-1 pt-1">
                  {activeSetup.whenEnemiesEnter.map((step, i) => (
                    <p key={i} className="text-slate-300 leading-relaxed">
                      <span className="text-[#ff4655] font-mono-tactical font-bold mr-1.5">{i + 1}.</span>
                      {step}
                    </p>
                  ))}
                </div>
              </TacticalCard>

              <TacticalCard className="p-4 space-y-2.5">
                <div className="font-mono-tactical uppercase text-cyan-300 flex items-center gap-1.5">
                  <RefreshCw className="w-4 h-4" /> Retake, Fallback & Counterplay
                </div>
                <p className="text-slate-200 leading-relaxed bg-black/35 border border-white/10 rounded-lg p-2.5">
                  <strong className="text-cyan-200">Retake & Fallback:</strong> {activeSetup.retakeAndFallbackStrategy}
                </p>
                <div className="pt-1 text-emerald-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Recommended Anchor: {activeSetup.anchorPosition.callout} — {activeSetup.anchorPosition.note}</span>
                </div>
                <div className="pt-2 border-t border-white/10 text-[10px] font-mono-tactical text-slate-400">
                  Attribution: {activeSetup.creatorAttribution} • {activeSetup.licenseInfo}
                  {activeSetup.verificationDate ? ` • Verified ${activeSetup.verificationDate}` : ''}
                </div>
              </TacticalCard>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
