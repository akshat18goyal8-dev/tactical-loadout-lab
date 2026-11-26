import { useMemo, useState } from 'react'
import { CheckCircle2, Compass, Crosshair, MapPin, PlusCircle, ShieldAlert, Sparkles } from 'lucide-react'
import { useGameData } from '../../context/GameDataContext'
import { useToast } from '../../context/ToastContext'
import { VERIFIED_LINEUPS } from '../../data/lineupsData'
import { getMapStrategy } from '../../data/mapStrategiesData'
import { addUserLineup, getUserLineups } from '../../services/storage'
import type { LineupDifficulty, LineupType, TacticalLineup } from '../../types/lab'
import { TacticalCard } from '../layout/TacticalCard'
import { SafeImage } from '../shared/SafeImage'

/* ===================== C. TACTICAL LINEUP LIBRARY ===================== */
export function LineupLibraryPanel() {
  const { db } = useGameData()
  const { pushToast } = useToast()
  const [userLineups, setUserLineups] = useState<TacticalLineup[]>(() => getUserLineups())

  const [search, setSearch] = useState('')
  const [agentFilter, setAgentFilter] = useState('All')
  const [mapFilter, setMapFilter] = useState('All')
  const [siteFilter, setSiteFilter] = useState('All')
  const [typeFilter, setTypeFilter] = useState<'All' | LineupType>('All')
  const [diffFilter, setDiffFilter] = useState<'All' | LineupDifficulty>('All')
  const [showSubmit, setShowSubmit] = useState(false)

  const allLineups = useMemo(() => [...userLineups, ...VERIFIED_LINEUPS], [userLineups])

  const filtered = useMemo(() => {
    return allLineups.filter((l) => {
      if (agentFilter !== 'All' && l.agentName !== agentFilter) return false
      if (mapFilter !== 'All' && l.mapName !== mapFilter) return false
      if (siteFilter !== 'All' && l.site !== siteFilter) return false
      if (typeFilter !== 'All' && l.type !== typeFilter) return false
      if (diffFilter !== 'All' && l.difficulty !== diffFilter) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        return (
          l.title.toLowerCase().includes(q) ||
          l.agentName.toLowerCase().includes(q) ||
          l.abilityName.toLowerCase().includes(q) ||
          l.mapName.toLowerCase().includes(q) ||
          l.tacticalPurpose.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [allLineups, agentFilter, mapFilter, siteFilter, typeFilter, diffFilter, search])

  const [selectedId, setSelectedId] = useState<string>(VERIFIED_LINEUPS[0].id)
  const activeLineup = useMemo(
    () => filtered.find((l) => l.id === selectedId) ?? filtered[0] ?? null,
    [filtered, selectedId],
  )

  const activeMapObj = useMemo(
    () => (activeLineup ? db.maps.find((m) => m.displayName === activeLineup.mapName) : undefined),
    [db.maps, activeLineup],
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
      difficulty: formDiff,
      startingPosition: formStart.trim(),
      crosshairPlacement: formAim.trim(),
      aimReference: formAim.trim(),
      movementInstruction: 'Community submitted setup',
      landingLocation: formLanding.trim() || `${formSite} Site`,
      tacticalPurpose: formPurpose.trim() || 'Community tactical utility lineup.',
      patchCompatibility: db.version.branch.replace('release-', 'Patch '),
      verified: false,
      author: 'Community Contributor',
      minimapCoords: { fromX: 35, fromY: 28, toX: 62, toY: 64 },
      createdAt: new Date().toISOString(),
    }
    const next = addUserLineup(created)
    setUserLineups(next)
    setSelectedId(created.id)
    setShowSubmit(false)
    setFormTitle('')
    setFormStart('')
    setFormAim('')
    setFormLanding('')
    setFormPurpose('')
    pushToast('Lineup submitted as Unverified Community Entry', 'success')
  }

  return (
    <div className="space-y-5">
      <TacticalCard className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search lineups (Sova Recon, Brimstone Incendiary, Cypher, Viper, Haven C)..."
            className="flex-1 min-w-[220px] rounded-lg bg-[#090b10] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:border-[#ff4655] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowSubmit((s) => !s)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#ff4655] hover:bg-[#e13b49] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            {showSubmit ? 'Close Form' : 'Submit Community Lineup'}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
          <select value={agentFilter} onChange={(e) => setAgentFilter(e.target.value)} className="rounded-lg bg-[#090b10] border border-white/15 px-2.5 py-2 text-white">
            <option value="All">All Agents</option>
            {db.agents.map((a) => (
              <option key={a.uuid} value={a.displayName}>{a.displayName}</option>
            ))}
          </select>
          <select value={mapFilter} onChange={(e) => setMapFilter(e.target.value)} className="rounded-lg bg-[#090b10] border border-white/15 px-2.5 py-2 text-white">
            <option value="All">All Maps</option>
            {db.maps.map((m) => (
              <option key={m.uuid} value={m.displayName}>{m.displayName}</option>
            ))}
          </select>
          <select value={siteFilter} onChange={(e) => setSiteFilter(e.target.value)} className="rounded-lg bg-[#090b10] border border-white/15 px-2.5 py-2 text-white">
            <option value="All">All Sites</option>
            <option value="A">Site A</option>
            <option value="B">Site B</option>
            <option value="C">Site C</option>
          </select>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as 'All' | LineupType)} className="rounded-lg bg-[#090b10] border border-white/15 px-2.5 py-2 text-white">
            <option value="All">All Situations</option>
            <option value="Attack">Attack</option>
            <option value="Defense">Defense</option>
            <option value="Post-plant">Post-plant</option>
            <option value="Retake">Retake</option>
          </select>
          <select value={diffFilter} onChange={(e) => setDiffFilter(e.target.value as 'All' | LineupDifficulty)} className="rounded-lg bg-[#090b10] border border-white/15 px-2.5 py-2 text-white">
            <option value="All">Any Difficulty</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>
      </TacticalCard>

      {showSubmit && (
        <TacticalCard accent="amber" className="p-5">
          <form onSubmit={handleSubmitLineup} className="space-y-3 text-xs">
            <div className="font-display text-lg font-bold uppercase text-white">
              Submit Community Lineup (Labeled Unverified Until Reviewed)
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
        <div className="lg:col-span-5 space-y-2.5 max-h-[640px] overflow-y-auto pr-1">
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
                  <span
                    className={`text-[10px] font-mono-tactical px-1.5 py-0.5 rounded border ${
                      l.verified
                        ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                        : 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                    }`}
                  >
                    {l.verified ? 'VERIFIED' : 'UNVERIFIED COMMUNITY'}
                  </span>
                </div>
                <div className="font-semibold text-sm text-white mt-1.5">{l.title}</div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {l.mapName} • Site {l.site} • {l.type} • {l.difficulty}
                </div>
              </button>
            ))
          )}
        </div>

        {/* Active Lineup Visual Blueprint */}
        {activeLineup && (
          <TacticalCard accent="crimson" className="lg:col-span-7 p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-mono-tactical text-[#ff7380] uppercase">
                    {activeLineup.agentName} • {activeLineup.abilityName}
                  </span>
                  <span className="text-xs font-mono-tactical text-slate-400">
                    {activeLineup.mapName} ({activeLineup.site} Site)
                  </span>
                </div>
                <h3 className="font-display text-2xl font-bold uppercase text-white mt-1">{activeLineup.title}</h3>
              </div>
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-mono-tactical px-2.5 py-1 rounded-full border ${
                  activeLineup.verified
                    ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                    : 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                }`}
              >
                {activeLineup.verified ? <CheckCircle2 className="w-3.5 h-3.5" /> : <ShieldAlert className="w-3.5 h-3.5" />}
                {activeLineup.verified ? activeLineup.patchCompatibility : 'Unverified Community Submission'}
              </span>
            </div>

            {/* Interactive Minimap Trajectory Blueprint */}
            <div className="relative aspect-square max-h-80 w-full mx-auto rounded-xl bg-[#07090d] border border-white/15 overflow-hidden flex items-center justify-center">
              {activeMapObj?.displayIcon ? (
                <img
                  src={activeMapObj.displayIcon}
                  alt={`${activeLineup.mapName} minimap`}
                  className="w-full h-full object-contain opacity-85"
                />
              ) : (
                <div className="text-xs text-slate-500">Minimap Blueprint</div>
              )}
              <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none">
                <defs>
                  <marker id="arrowhead" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto">
                    <polygon points="0 0, 6 3, 0 6" fill="#ff4655" />
                  </marker>
                </defs>
                <line
                  x1={activeLineup.minimapCoords.fromX}
                  y1={activeLineup.minimapCoords.fromY}
                  x2={activeLineup.minimapCoords.toX}
                  y2={activeLineup.minimapCoords.toY}
                  stroke="#ff4655"
                  strokeWidth="1.2"
                  strokeDasharray="2.5 1.5"
                  markerEnd="url(#arrowhead)"
                />
                <circle cx={activeLineup.minimapCoords.fromX} cy={activeLineup.minimapCoords.fromY} r="2.6" fill="#22d3ee" stroke="#08090c" strokeWidth="0.8" />
                <circle cx={activeLineup.minimapCoords.toX} cy={activeLineup.minimapCoords.toY} r="2.8" fill="#ff4655" stroke="#ffffff" strokeWidth="0.8" />
              </svg>
              <div className="absolute bottom-2 left-2 right-2 flex justify-between text-[10px] font-mono-tactical bg-black/75 px-2.5 py-1 rounded border border-white/10">
                <span className="text-cyan-300">● Stand: {activeLineup.startingPosition.split('—')[0]}</span>
                <span className="text-[#ff7380]">◎ Land: {activeLineup.site} Site</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg bg-black/40 border border-white/10 p-3 space-y-1">
                <div className="font-mono-tactical uppercase text-cyan-300 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" /> Starting Position
                </div>
                <p className="text-slate-200">{activeLineup.startingPosition}</p>
              </div>
              <div className="rounded-lg bg-black/40 border border-white/10 p-3 space-y-1">
                <div className="font-mono-tactical uppercase text-[#ff7380] flex items-center gap-1.5">
                  <Crosshair className="w-3.5 h-3.5" /> Crosshair & Aim Reference
                </div>
                <p className="text-slate-200">{activeLineup.crosshairPlacement}</p>
                <p className="text-slate-400">{activeLineup.aimReference}</p>
              </div>
              <div className="rounded-lg bg-black/40 border border-white/10 p-3 space-y-1">
                <div className="font-mono-tactical uppercase text-amber-300">Movement / Charge</div>
                <p className="text-slate-200">{activeLineup.movementInstruction}</p>
              </div>
              <div className="rounded-lg bg-black/40 border border-white/10 p-3 space-y-1">
                <div className="font-mono-tactical uppercase text-emerald-300">Landing & Tactical Purpose</div>
                <p className="text-slate-200">{activeLineup.landingLocation}</p>
                <p className="text-slate-400">{activeLineup.tacticalPurpose}</p>
              </div>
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
