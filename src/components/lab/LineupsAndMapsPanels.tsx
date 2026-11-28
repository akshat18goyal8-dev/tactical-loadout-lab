import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CheckCircle2, Compass, Crosshair, Edit3, Eye, MapPin, PlusCircle, ShieldAlert, Sparkles } from 'lucide-react'
import { useGameData } from '../../context/GameDataContext'
import { useToast } from '../../context/ToastContext'
import { CONTENT_STORE_EVENT, getMergedLineups } from '../../services/contentStore'
import { getMapStrategy } from '../../data/mapStrategiesData'
import { addUserLineup } from '../../services/storage'
import type { ExecutionType, LineupDifficulty, LineupSide, LineupType, TacticalLineup } from '../../types/lab'
import { TacticalCard } from '../layout/TacticalCard'
import { SafeImage } from '../shared/SafeImage'
import { TacticalVisualViewer } from './TacticalVisualViewer'

const PRIORITY_LINEUP_AGENTS = [
  'All',
  'Sova',
  'Viper',
  'Brimstone',
  'KAY/O',
  'Killjoy',
  'Gekko',
  'Fade',
  'Tejo',
  'Raze',
  'Phoenix',
  'Sage',
  'Harbor',
]

/* ===================== C. TACTICAL LINEUP LIBRARY ===================== */
export function LineupLibraryPanel() {
  const { db } = useGameData()
  const { pushToast } = useToast()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [allLineups, setAllLineups] = useState<TacticalLineup[]>(() => getMergedLineups())

  useEffect(() => {
    const sync = () => setAllLineups(getMergedLineups())
    window.addEventListener(CONTENT_STORE_EVENT, sync)
    return () => window.removeEventListener(CONTENT_STORE_EVENT, sync)
  }, [])

  const paramAgent = searchParams.get('agent')
  const paramLineup = searchParams.get('lineup')

  const [search, setSearch] = useState('')
  const [agentFilter, setAgentFilter] = useState(paramAgent || 'All')
  const [abilityFilter, setAbilityFilter] = useState('All')
  const [mapFilter, setMapFilter] = useState('All')
  const [siteFilter, setSiteFilter] = useState('All')
  const [sideFilter, setSideFilter] = useState<'All' | LineupSide>('All')
  const [execFilter, setExecFilter] = useState<'All' | ExecutionType>('All')
  const [diffFilter, setDiffFilter] = useState<'All' | LineupDifficulty>('All')
  const [showSubmit, setShowSubmit] = useState(false)

  useEffect(() => {
    if (paramAgent) {
      setAgentFilter(paramAgent)
      setAbilityFilter('All')
    }
  }, [paramAgent])

  const filterAgentObj = useMemo(
    () => (agentFilter !== 'All' ? db.agents.find((a) => a.displayName === agentFilter) : undefined),
    [db.agents, agentFilter],
  )

  const filtered = useMemo(() => {
    return allLineups.filter((l) => {
      if (agentFilter !== 'All' && l.agentName !== agentFilter) return false
      if (abilityFilter !== 'All' && l.abilityName !== abilityFilter) return false
      if (mapFilter !== 'All' && l.mapName !== mapFilter) return false
      if (siteFilter !== 'All' && l.site !== siteFilter) return false
      if (sideFilter !== 'All' && l.side !== sideFilter) return false
      if (execFilter !== 'All' && l.executionType !== execFilter) return false
      if (diffFilter !== 'All' && l.difficulty !== diffFilter) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        return (
          l.title.toLowerCase().includes(q) ||
          l.agentName.toLowerCase().includes(q) ||
          l.abilityName.toLowerCase().includes(q) ||
          l.mapName.toLowerCase().includes(q) ||
          (l.facingDirection || '').toLowerCase().includes(q) ||
          l.tacticalPurpose.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [allLineups, agentFilter, abilityFilter, mapFilter, siteFilter, sideFilter, execFilter, diffFilter, search])

  const [selectedId, setSelectedId] = useState<string>(paramLineup || allLineups[0]?.id || '')

  useEffect(() => {
    if (paramLineup) setSelectedId(paramLineup)
  }, [paramLineup])

  const activeLineup = useMemo(
    () => filtered.find((l) => l.id === selectedId) ?? filtered[0] ?? null,
    [filtered, selectedId],
  )

  const activeMapObj = useMemo(
    () => (activeLineup ? db.maps.find((m) => m.displayName === activeLineup.mapName) : undefined),
    [db.maps, activeLineup],
  )

  const activeAgentObj = useMemo(
    () => (activeLineup ? db.agents.find((a) => a.displayName === activeLineup.agentName) : undefined),
    [db.agents, activeLineup],
  )

  // Community submission form state
  const [formTitle, setFormTitle] = useState('')
  const [formAgent, setFormAgent] = useState('Sova')
  const [formAbility, setFormAbility] = useState('Recon Bolt')
  const [formMap, setFormMap] = useState('Ascent')
  const [formSite, setFormSite] = useState('A')
  const [formType, setFormType] = useState<LineupType>('Attack')
  const [formDiff, setFormDiff] = useState<LineupDifficulty>('Easy')
  const [formStart, setFormStart] = useState('')
  const [formFacing, setFormFacing] = useState('')
  const [formAim, setFormAim] = useState('')
  const [formLanding, setFormLanding] = useState('')
  const [formPurpose, setFormPurpose] = useState('')

  const handleSubmitLineup = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formTitle.trim() || !formStart.trim() || !formAim.trim()) {
      pushToast('Please enter a title, starting position, and crosshair aim reference.', 'warning')
      return
    }
    const created: TacticalLineup = {
      id: `community-${Date.now()}`,
      title: formTitle.trim(),
      agentName: formAgent,
      abilityName: formAbility.trim() || 'Utility',
      abilitySlot: 'Ability1',
      mapName: formMap,
      site: formSite,
      type: formType,
      side: formType === 'Defense' || formType === 'Retake' ? 'Defense' : 'Attack',
      executionType: formType === 'Post-plant' ? 'Post-plant' : formType === 'Retake' ? 'Retake' : 'Execute',
      difficulty: formDiff,
      startingPosition: formStart.trim(),
      facingDirection: formFacing.trim() || `Facing ${formMap} ${formSite} reference`,
      crosshairPlacement: formAim.trim(),
      aimReference: formAim.trim(),
      movementInstruction: 'Community submitted setup',
      landingLocation: formLanding.trim() || `${formSite} Site`,
      tacticalPurpose: formPurpose.trim() || 'Community tactical utility lineup.',
      patchCompatibility: db.version.branch.replace('release-', 'Patch '),
      verified: false,
      author: 'Community Contributor',
      creatorAttribution: 'Community Contributor',
      licenseInfo: 'Unverified Community Submission',
      minimapCoords: { fromX: 35, fromY: 28, toX: 62, toY: 64 },
      createdAt: new Date().toISOString(),
    }
    addUserLineup(created)
    setAllLineups(getMergedLineups())
    setSelectedId(created.id)
    setShowSubmit(false)
    setFormTitle('')
    setFormStart('')
    setFormFacing('')
    setFormAim('')
    setFormLanding('')
    setFormPurpose('')
    pushToast('Lineup submitted as Unverified Community Entry', 'success')
  }

  return (
    <div className="space-y-5">
      {/* VALODATA-Inspired Unified Filter Command Panel */}
      <TacticalCard className="p-4 sm:p-5 space-y-4">
        {/* Map Visual Thumbnail Selector Strip */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] font-mono-tactical uppercase text-slate-400">
            <span>Select Map Location ({mapFilter})</span>
            <button
              type="button"
              onClick={() => navigate('/lab?tab=admin')}
              className="text-cyan-300 hover:underline cursor-pointer"
            >
              Open Admin Content Studio →
            </button>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-7 gap-2">
            <button
              type="button"
              onClick={() => setMapFilter('All')}
              className={`relative h-14 rounded-lg border overflow-hidden flex items-center justify-center text-xs font-bold uppercase cursor-pointer transition-all ${
                mapFilter === 'All'
                  ? 'border-cyan-400 bg-cyan-500/15 text-white ring-1 ring-cyan-400/50'
                  : 'border-white/10 bg-[#090b10] text-slate-300 hover:border-white/30'
              }`}
            >
              ALL MAPS ({allLineups.length})
            </button>
            {db.maps.map((m) => {
              const cnt = allLineups.filter((l) => l.mapName === m.displayName).length
              const active = mapFilter === m.displayName
              return (
                <button
                  key={m.uuid}
                  type="button"
                  onClick={() => setMapFilter(m.displayName)}
                  className={`relative h-14 rounded-lg border overflow-hidden text-left cursor-pointer transition-all group ${
                    active ? 'border-cyan-400 ring-1 ring-cyan-400/60' : 'border-white/10 hover:border-white/35'
                  }`}
                >
                  <img
                    src={m.listViewIcon || m.splash}
                    alt={m.displayName}
                    loading="lazy"
                    className="absolute inset-0 w-full h-full object-cover opacity-55 group-hover:opacity-75 transition-opacity"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />
                  <div className="relative z-10 h-full p-2 flex flex-col justify-end">
                    <div className="text-[11px] font-bold uppercase text-white leading-none">{m.displayName}</div>
                    <div className="text-[9px] font-mono-tactical text-cyan-300 mt-0.5">{cnt} setups</div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Search + Attack/Defense + Execution Type + Difficulty */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 text-xs">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search lineups (Sova Recon, Harbor Cove, Mid, Veto, One-way, Standing callout)..."
            className="lg:col-span-5 rounded-lg bg-[#090b10] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:border-[#ff4655] focus:outline-none"
          />

          <div className="lg:col-span-3 grid grid-cols-3 gap-1.5">
            {(['All', 'Attack', 'Defense'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSideFilter(s)}
                className={`py-2 rounded-lg border text-[11px] font-bold uppercase cursor-pointer ${
                  sideFilter === s
                    ? 'bg-[#ff4655] border-[#ff4655] text-white'
                    : 'bg-[#090b10] border-white/15 text-slate-300'
                }`}
              >
                {s === 'All' ? 'All Sides' : s}
              </button>
            ))}
          </div>

          <div className="lg:col-span-4 grid grid-cols-3 gap-2">
            <select
              value={execFilter}
              onChange={(e) => setExecFilter(e.target.value as 'All' | ExecutionType)}
              className="rounded-lg bg-[#090b10] border border-white/15 px-2.5 py-2 text-white"
            >
              <option value="All">All Types</option>
              <option value="Execute">Execute</option>
              <option value="Post-plant">Post-plant</option>
              <option value="Retake">Retake</option>
              <option value="One-Way">One-Way</option>
              <option value="Clear / Disrupt">Clear / Disrupt</option>
              <option value="Setup / Trap">Setup / Trap</option>
            </select>

            <select
              value={diffFilter}
              onChange={(e) => setDiffFilter(e.target.value as 'All' | LineupDifficulty)}
              className="rounded-lg bg-[#090b10] border border-white/15 px-2.5 py-2 text-white"
            >
              <option value="All">Any Diff</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>

            <button
              type="button"
              onClick={() => setShowSubmit((s) => !s)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#ff4655] hover:bg-[#e13b49] text-white font-bold uppercase cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              {showSubmit ? 'Close' : 'Submit'}
            </button>
          </div>
        </div>

        {/* Agent Pills + Dynamic Site Buttons (A/B/C/Mid) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-2 border-t border-white/10 items-start">
          <div className="lg:col-span-9 space-y-2">
            <div className="text-[10px] font-mono-tactical uppercase text-slate-400">
              Select Agent Operative (Click Agent to Reveal Ability Sub-Filter)
            </div>
            <div className="flex gap-1.5 overflow-x-auto md:flex-wrap md:overflow-visible no-scrollbar">
              {PRIORITY_LINEUP_AGENTS.map((agName) => {
                const cnt = agName === 'All' ? allLineups.length : allLineups.filter((l) => l.agentName === agName).length
                const agObj = db.agents.find((a) => a.displayName === agName)
                const active = agentFilter === agName
                return (
                  <button
                    key={agName}
                    type="button"
                    onClick={() => {
                      setAgentFilter(agName)
                      setAbilityFilter('All')
                    }}
                    className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-mono-tactical cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#ff4655] border-[#ff4655] text-white font-bold'
                        : 'bg-black/40 border-white/10 text-slate-300 hover:border-white/30'
                    }`}
                  >
                    {agObj?.displayIcon && (
                      <img src={agObj.displayIcon} alt={agName} loading="lazy" className="w-4 h-4 rounded-full object-cover" />
                    )}
                    {agName} ({cnt})
                  </button>
                )
              })}
            </div>

            {/* Dynamic Ability Sub-Filter Strip when an Agent is Selected */}
            {filterAgentObj && (
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-dashed border-white/15">
                <span className="text-[10px] font-mono-tactical uppercase text-blue-300 mr-1">
                  {filterAgentObj.displayName} Abilities:
                </span>
                <button
                  type="button"
                  onClick={() => setAbilityFilter('All')}
                  className={`px-2.5 py-1 rounded text-[11px] font-mono-tactical border cursor-pointer ${
                    abilityFilter === 'All'
                      ? 'bg-blue-500/25 border-blue-400 text-white'
                      : 'bg-black/40 border-white/10 text-slate-300'
                  }`}
                >
                  All Abilities
                </button>
                {filterAgentObj.abilities
                  .filter((ab) => ab.slot !== 'Passive')
                  .map((ab) => {
                    const cnt = allLineups.filter(
                      (l) => l.agentName === filterAgentObj.displayName && l.abilityName === ab.displayName,
                    ).length
                    const active = abilityFilter === ab.displayName
                    return (
                      <button
                        key={ab.displayName}
                        type="button"
                        onClick={() => setAbilityFilter(ab.displayName)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-mono-tactical border cursor-pointer ${
                          active
                            ? 'bg-blue-500/25 border-blue-400 text-white font-semibold'
                            : 'bg-black/40 border-white/10 text-slate-300 hover:border-white/30'
                        }`}
                      >
                        {ab.displayIcon && (
                          <img src={ab.displayIcon} alt={ab.displayName} loading="lazy" className="w-3.5 h-3.5 object-contain" />
                        )}
                        {ab.displayName} ({cnt})
                      </button>
                    )
                  })}
              </div>
            )}
          </div>

          {/* Objective Site Selector (All / A / B / C / Mid) */}
          <div className="lg:col-span-3 space-y-2">
            <div className="text-[10px] font-mono-tactical uppercase text-slate-400">Objective Site</div>
            <div className="grid grid-cols-5 gap-1">
              {(['All', 'A', 'B', 'C', 'Mid'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSiteFilter(s)}
                  className={`py-2 rounded-lg border text-[11px] font-bold uppercase cursor-pointer ${
                    siteFilter === s
                      ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                      : 'bg-black/40 border-white/10 text-slate-300 hover:border-white/30'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
      </TacticalCard>

      {showSubmit && (
        <TacticalCard accent="amber" className="p-5">
          <form onSubmit={handleSubmitLineup} className="space-y-3 text-xs">
            <div className="font-display text-lg font-bold uppercase text-white">
              Submit Community Lineup (Labeled Unverified Until Tested)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input value={formTitle} onChange={(e) => setFormTitle(e.target.value)} placeholder="Lineup Title *" className="rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white sm:col-span-2" />
              <input value={formAbility} onChange={(e) => setFormAbility(e.target.value)} placeholder="Ability Name (e.g. Shock Bolt)" className="rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white" />
              <select value={formAgent} onChange={(e) => setFormAgent(e.target.value)} className="rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white">
                {db.agents.map((a) => <option key={a.uuid} value={a.displayName}>{a.displayName}</option>)}
              </select>
              <select value={formMap} onChange={(e) => setFormMap(e.target.value)} className="rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white">
                {db.maps.map((m) => <option key={m.uuid} value={m.displayName}>{m.displayName}</option>)}
              </select>
              <div className="grid grid-cols-3 gap-1.5">
                <select value={formSite} onChange={(e) => setFormSite(e.target.value)} className="rounded bg-[#090b10] border border-white/15 px-2 py-2 text-white">
                  <option value="A">Site A</option>
                  <option value="B">Site B</option>
                  <option value="C">Site C</option>
                  <option value="Mid">Mid</option>
                </select>
                <select value={formType} onChange={(e) => setFormType(e.target.value as LineupType)} className="rounded bg-[#090b10] border border-white/15 px-2 py-2 text-white">
                  <option value="Attack">Attack</option>
                  <option value="Defense">Defense</option>
                  <option value="Post-plant">Post-plant</option>
                  <option value="Retake">Retake</option>
                </select>
                <select value={formDiff} onChange={(e) => setFormDiff(e.target.value as LineupDifficulty)} className="rounded bg-[#090b10] border border-white/15 px-2 py-2 text-white">
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
              <input value={formStart} onChange={(e) => setFormStart(e.target.value)} placeholder="Starting Position *" className="rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white" />
              <input value={formFacing} onChange={(e) => setFormFacing(e.target.value)} placeholder="Facing Direction (e.g. North toward A Roof)" className="rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white" />
              <input value={formAim} onChange={(e) => setFormAim(e.target.value)} placeholder="Crosshair Placement / Aim Ref *" className="rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white" />
              <input value={formLanding} onChange={(e) => setFormLanding(e.target.value)} placeholder="Landing Location" className="rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white" />
            </div>
            <input value={formPurpose} onChange={(e) => setFormPurpose(e.target.value)} placeholder="Tactical Purpose" className="w-full rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white" />
            <button type="submit" className="px-5 py-2 rounded-lg bg-[#ff4655] text-white font-bold uppercase cursor-pointer">
              Publish Community Lineup
            </button>
          </form>
        </TacticalCard>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Lineup List */}
        <div className="lg:col-span-5 space-y-2.5 max-h-[820px] overflow-y-auto pr-1">
          <div className="text-[11px] font-mono-tactical uppercase text-slate-400 px-1">
            Tactical Configurations ({filtered.length})
          </div>
          {filtered.length === 0 ? (
            <TacticalCard className="p-6 text-center text-sm text-slate-400">
              No lineups match the current filters.
            </TacticalCard>
          ) : (
            filtered.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setSelectedId(l.id)}
                className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                  activeLineup?.id === l.id
                    ? 'bg-[#ff4655]/15 border-[#ff4655]'
                    : 'bg-[#10131a] border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[10px] font-mono-tactical uppercase px-1.5 py-0.5 rounded bg-white/10 text-white">
                    {l.agentName} • {l.abilityName}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono-tactical px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-200 border border-cyan-500/30">
                      {l.side || l.type} • {l.site}
                    </span>
                    <span
                      className={`text-[10px] font-mono-tactical px-1.5 py-0.5 rounded border ${
                        l.verified
                          ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                          : 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                      }`}
                    >
                      {l.verified ? 'VERIFIED' : 'UNVERIFIED'}
                    </span>
                  </div>
                </div>
                <div className="font-semibold text-sm text-white mt-1.5">{l.title}</div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {l.mapName} • {l.executionType || l.type} • {l.difficulty}
                </div>
              </button>
            ))
          )}
        </div>

        {/* Active Lineup 9-Field Visual Blueprint */}
        {activeLineup && (
          <TacticalCard accent="crimson" className="lg:col-span-7 p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-mono-tactical text-[#ff7380] uppercase">
                    {activeLineup.agentName} • {activeLineup.abilityName}
                  </span>
                  <span className="text-xs font-mono-tactical text-slate-400">
                    {activeLineup.mapName} ({activeLineup.site}) • {activeLineup.side} • {activeLineup.executionType}
                  </span>
                </div>
                <h3 className="font-display text-2xl font-bold uppercase text-white mt-1">{activeLineup.title}</h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-mono-tactical px-2.5 py-1 rounded-full border ${
                    activeLineup.verified
                      ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                      : 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                  }`}
                >
                  {activeLineup.verified ? <CheckCircle2 className="w-3.5 h-3.5" /> : <ShieldAlert className="w-3.5 h-3.5" />}
                  {activeLineup.verified ? activeLineup.patchCompatibility : 'Unverified Entry — Test In Custom Game'}
                </span>
                <button
                  type="button"
                  onClick={() => navigate(`/lab?tab=admin&editType=lineup&editId=${encodeURIComponent(activeLineup.id)}`)}
                  className="inline-flex items-center gap-1 text-[11px] font-mono-tactical px-2.5 py-1 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 cursor-pointer"
                >
                  <Edit3 className="w-3 h-3" /> Edit
                </button>
              </div>
            </div>

            {/* Hybrid Step-by-Step Visual Learning Gallery + Lightbox + Video */}
            <TacticalVisualViewer
              targetType="lineup"
              lineup={activeLineup}
              mapObj={activeMapObj}
              agentObj={activeAgentObj}
            />

            {/* Structured 9-Field Tactical Breakdown */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg bg-black/40 border border-white/10 p-3 space-y-1">
                <div className="font-mono-tactical uppercase text-[#ff7380] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" /> Standing Position & Facing
                </div>
                <p className="text-slate-200">{activeLineup.startingPosition}</p>
                <p className="text-slate-400 flex items-start gap-1">
                  <Eye className="w-3.5 h-3.5 text-[#ff4655] shrink-0 mt-0.5" />
                  <span>{activeLineup.facingDirection}</span>
                </p>
              </div>
              <div className="rounded-lg bg-black/40 border border-white/10 p-3 space-y-1">
                <div className="font-mono-tactical uppercase text-yellow-300 flex items-center gap-1.5">
                  <Crosshair className="w-3.5 h-3.5" /> Crosshair & Aim Reference
                </div>
                <p className="text-slate-200">{activeLineup.crosshairPlacement}</p>
                <p className="text-slate-400">{activeLineup.aimReference}</p>
              </div>
              <div className="rounded-lg bg-black/40 border border-white/10 p-3 space-y-1">
                <div className="font-mono-tactical uppercase text-blue-300">Required Ability & Execution</div>
                <p className="text-slate-200">
                  {activeLineup.abilityName} ({activeLineup.abilityConfig?.keybind ?? 'UTIL'}) • {activeLineup.difficulty}
                </p>
                <p className="text-slate-400">{activeLineup.movementInstruction}</p>
              </div>
              <div className="rounded-lg bg-black/40 border border-white/10 p-3 space-y-1">
                <div className="font-mono-tactical uppercase text-emerald-300">Landing Location & Result</div>
                <p className="text-slate-200">{activeLineup.landingLocation}</p>
                <p className="text-slate-400">{activeLineup.tacticalPurpose}</p>
              </div>
            </div>

            <div className="text-[10px] font-mono-tactical text-slate-400 pt-2 border-t border-white/10 flex flex-wrap justify-between gap-2">
              <span>
                Attribution: {activeLineup.creatorAttribution} • License: {activeLineup.licenseInfo}
              </span>
              {activeLineup.verificationDate && <span>Verified: {activeLineup.verificationDate}</span>}
            </div>
          </TacticalCard>
        )}
      </div>
    </div>
  )
}

/* ===================== D. MAP STRATEGIES ===================== */
export function MapStrategiesPanel({ initialMapName }: { initialMapName?: string | null }) {
  const { db } = useGameData()
  const [selectedMapName, setSelectedMapName] = useState(initialMapName || db.maps[0]?.displayName || 'Ascent')
  const [showCalloutsOnMap, setShowCalloutsOnMap] = useState(true)

  const activeMap = useMemo(
    () => db.maps.find((m) => m.displayName === selectedMapName) ?? db.maps[0],
    [db.maps, selectedMapName],
  )
  const guide = useMemo(() => getMapStrategy(activeMap), [activeMap])

  return (
    <div className="space-y-5">
      {/* Map Picker */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {db.maps.map((m) => (
          <button
            key={m.uuid}
            type="button"
            onClick={() => setSelectedMapName(m.displayName)}
            className={`shrink-0 px-4 py-2.5 rounded-xl border text-xs font-bold uppercase cursor-pointer transition-all ${
              activeMap.uuid === m.uuid
                ? 'bg-[#ff4655] border-[#ff4655] text-white'
                : 'bg-[#10131a] border-white/10 text-slate-300 hover:border-white/30'
            }`}
          >
            {m.displayName} ({m.validSites.join('/')})
          </button>
        ))}
      </div>

      {/* Hero Artwork + Minimap */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <TacticalCard className="lg:col-span-7 overflow-hidden">
          <div className="relative h-56 sm:h-72">
            <SafeImage src={activeMap.splash} alt={activeMap.displayName} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#08090c] via-black/40 to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-end justify-between gap-2">
              <div>
                <div className="text-[11px] font-mono-tactical uppercase text-[#ff7380]">
                  {activeMap.coordinates} • {activeMap.tacticalDescription}
                </div>
                <h2 className="font-display text-3xl sm:text-4xl font-bold uppercase text-white">{activeMap.displayName}</h2>
              </div>
              <div className="flex gap-1.5">
                {activeMap.validSites.map((s) => (
                  <span key={s} className="px-2.5 py-1 rounded bg-[#ff4655] text-white text-xs font-bold uppercase">
                    Site {s}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="p-5 space-y-4">
            <div>
              <div className="text-xs font-mono-tactical uppercase text-cyan-300 mb-1.5">Special Map Mechanics</div>
              {guide.specialMechanics.map((m, i) => (
                <p key={i} className="text-xs sm:text-sm text-slate-300 leading-relaxed">• {m}</p>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg bg-black/40 border border-white/10 p-3.5 space-y-1.5">
                <div className="font-mono-tactical uppercase text-[#ff7380]">Attacker Tactical Routes</div>
                {guide.attackerRoutes.map((r, i) => <p key={i} className="text-slate-300">• {r}</p>)}
              </div>
              <div className="rounded-lg bg-black/40 border border-white/10 p-3.5 space-y-1.5">
                <div className="font-mono-tactical uppercase text-emerald-300">Defender Setups</div>
                {guide.defenderSetups.map((d, i) => <p key={i} className="text-slate-300">• {d}</p>)}
              </div>
            </div>

            <div>
              <div className="text-xs font-mono-tactical uppercase text-amber-300 mb-2">Recommended Agent Picks</div>
              <div className="flex flex-wrap gap-2">
                {guide.recommendedAgents.map((agName) => {
                  const ag = db.agents.find((a) => a.displayName === agName)
                  return (
                    <span key={agName} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-white">
                      {ag?.displayIcon && <img src={ag.displayIcon} alt={agName} className="w-5 h-5 rounded object-cover" />}
                      {agName}
                    </span>
                  )
                })}
              </div>
            </div>
          </div>
        </TacticalCard>

        {/* Interactive Minimap + Callouts */}
        <TacticalCard accent="cyan" className="lg:col-span-5 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold uppercase text-white flex items-center gap-2">
              <Compass className="w-4 h-4 text-cyan-400" />
              Tactical Minimap & Callouts ({activeMap.callouts.length})
            </h3>
            <button
              type="button"
              onClick={() => setShowCalloutsOnMap((v) => !v)}
              className="text-[11px] font-mono-tactical px-2.5 py-1 rounded bg-white/5 border border-white/10 text-slate-300 cursor-pointer"
            >
              {showCalloutsOnMap ? 'Hide Pins' : 'Show Pins'}
            </button>
          </div>

          <div className="relative aspect-square w-full rounded-xl bg-[#07090d] border border-white/10 overflow-hidden flex items-center justify-center">
            {activeMap.displayIcon ? (
              <img src={activeMap.displayIcon} alt={`${activeMap.displayName} minimap`} className="w-full h-full object-contain" />
            ) : (
              <span className="text-xs text-slate-500">Minimap Unavailable</span>
            )}
            {showCalloutsOnMap &&
              activeMap.xMultiplier !== 0 &&
              activeMap.callouts.map((c, idx) => {
                // Valorant API minimap coordinate transform:
                // x_img = y * xMultiplier + xScalarToAdd; y_img = x * yMultiplier + yScalarToAdd
                const leftPct = (c.location.y * activeMap.xMultiplier + activeMap.xScalarToAdd) * 100
                const topPct = (c.location.x * activeMap.yMultiplier + activeMap.yScalarToAdd) * 100
                if (leftPct < 2 || leftPct > 98 || topPct < 2 || topPct > 98) return null
                return (
                  <div
                    key={`${c.regionName}-${idx}`}
                    style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                  >
                    <span className="px-1 py-0.5 rounded bg-black/75 border border-white/15 text-[8px] sm:text-[9px] font-mono-tactical text-white whitespace-nowrap">
                      {c.regionName}
                    </span>
                  </div>
                )
              })}
          </div>

          <div className="max-h-40 overflow-y-auto flex flex-wrap gap-1.5">
            {activeMap.callouts.map((c, idx) => (
              <span key={`${c.regionName}-${idx}`} className="text-[11px] px-2 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300">
                <strong className="text-cyan-300">{c.superRegionName}:</strong> {c.regionName}
              </span>
            ))}
          </div>
        </TacticalCard>
      </div>

      {/* Site Execution + Retake + Post-Plant + Mistakes */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <TacticalCard className="p-4 space-y-2">
          <div className="font-mono-tactical uppercase text-[#ff7380] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Site Execution
          </div>
          {Object.entries(guide.siteExecution).map(([siteKey, steps]) => (
            <div key={siteKey} className="space-y-1">
              <div className="font-bold text-white">Site {siteKey}:</div>
              {steps.map((s, idx) => <p key={idx} className="text-slate-300">• {s}</p>)}
            </div>
          ))}
        </TacticalCard>
        <TacticalCard className="p-4 space-y-2">
          <div className="font-mono-tactical uppercase text-cyan-300">Retake Strategies</div>
          {guide.retakeStrategies.map((r, i) => <p key={i} className="text-slate-300">• {r}</p>)}
        </TacticalCard>
        <TacticalCard className="p-4 space-y-2">
          <div className="font-mono-tactical uppercase text-amber-300">Post-Plant & Rotations</div>
          {guide.postPlantStrategies.map((p, i) => <p key={i} className="text-slate-300">• {p}</p>)}
          {guide.rotationStrategies.map((rt, i) => <p key={i} className="text-slate-400">↻ {rt}</p>)}
        </TacticalCard>
        <TacticalCard className="p-4 space-y-2">
          <div className="font-mono-tactical uppercase text-red-400">Common Mistakes</div>
          {guide.commonMistakes.map((cm, i) => <p key={i} className="text-red-200/90">! {cm}</p>)}
        </TacticalCard>
      </div>
    </div>
  )
}
