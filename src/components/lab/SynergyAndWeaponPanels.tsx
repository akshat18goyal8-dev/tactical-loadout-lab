import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowLeftRight, CheckCircle2, Crosshair, FolderOpen, Heart, Layers, ShieldAlert, Sparkles } from 'lucide-react'
import { useGameData } from '../../context/GameDataContext'
import { analyzeTeamComposition } from '../../services/loadoutEngine'
import { getSavedComps } from '../../services/storage'
import type { Agent, Weapon } from '../../types/game'
import { RoleBadge, TacticalCard } from '../layout/TacticalCard'
import { SafeImage } from '../shared/SafeImage'

/* ===================== E. TEAM COMPOSITION & SYNERGY ===================== */
export function TeamSynergyPanel() {
  const { db } = useGameData()
  const [searchParams] = useSearchParams()
  const savedComps = useMemo(() => getSavedComps(), [])
  const [selectedNames, setSelectedNames] = useState<string[]>(['Jett', 'Sova', 'Omen', 'Killjoy', 'Phoenix'])
  const [selectedMapName, setSelectedMapName] = useState(db.maps[0]?.displayName || 'Ascent')

  useEffect(() => {
    const compId = searchParams.get('compId')
    if (compId) {
      const found = getSavedComps().find((c) => c.id === compId)
      if (found && found.slots.length === 5) {
        setSelectedNames(found.slots.map((s) => s.agentName))
        if (found.mapName) setSelectedMapName(found.mapName)
      }
    }
  }, [searchParams])

  const selectedAgents: Agent[] = useMemo(
    () => selectedNames.map((n, idx) => db.agents.find((a) => a.displayName === n) ?? db.agents[idx]),
    [db.agents, selectedNames],
  )

  const report = useMemo(() => analyzeTeamComposition(selectedAgents, db.maps), [selectedAgents, db.maps])
  const selectedMap = useMemo(
    () => db.maps.find((m) => m.displayName === selectedMapName) ?? db.maps[0],
    [db.maps, selectedMapName],
  )

  const siteSuggestions = useMemo(() => {
    const names = selectedAgents.map((a) => a.displayName)
    const entry = selectedAgents.find((a) => a.role.displayName === 'Duelist')?.displayName ?? names[0]
    const smoke = selectedAgents.find((a) => a.role.displayName === 'Controller')?.displayName ?? names[1]
    const info = selectedAgents.find((a) => a.role.displayName === 'Initiator')?.displayName ?? names[2]
    const anchor = selectedAgents.find((a) => a.role.displayName === 'Sentinel')?.displayName ?? names[3]

    return selectedMap.validSites.map((site) => ({
      site,
      attackPlan: `${smoke} smokes ${selectedMap.displayName} ${site} Defender Spawn & Link -> ${info} scans/flashes back-site -> ${entry} takes initial space while ${anchor} watches flank and prepares post-plant setup.`,
      defensePlan: `${anchor} anchors ${site} Site with trap/delay utility while ${smoke} holds one-way or retake smokes; ${info} gathers early ${site} Main info for fast team rotations.`,
    }))
  }, [selectedAgents, selectedMap])

  return (
    <div className="space-y-5">
      <TacticalCard className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-bold uppercase text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-cyan-400" />
              5-Agent Team Composition & Synergy Lab
            </h3>
            <p className="text-xs text-slate-400">
              Select five agents manually to analyze role balance, ability combinations, and map/site execution plans.
            </p>
          </div>
          <span className="px-3 py-1.5 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 font-mono-tactical text-xs font-bold">
            {report.grade} • {report.score}/100
          </span>
        </div>

        {savedComps.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
            <span className="inline-flex items-center gap-1.5 font-mono-tactical uppercase text-slate-400">
              <FolderOpen className="w-3.5 h-3.5 text-cyan-400" />
              Load Saved 5-Stack:
            </span>
            {savedComps.slice(0, 5).map((comp) => (
              <button
                key={comp.id}
                type="button"
                onClick={() => {
                  setSelectedNames(comp.slots.map((s) => s.agentName))
                  if (comp.mapName) setSelectedMapName(comp.mapName)
                }}
                className="px-2.5 py-1 rounded bg-white/5 hover:bg-cyan-500/15 border border-white/10 text-slate-200 cursor-pointer"
              >
                {comp.name} ({comp.mapName})
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {selectedAgents.map((ag, idx) => (
            <div key={idx} className="rounded-xl bg-black/40 border border-white/10 p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono-tactical uppercase text-slate-400">Slot {idx + 1}</span>
                <RoleBadge role={ag.role.displayName} />
              </div>
              <div className="flex items-center gap-2.5">
                <SafeImage src={ag.displayIcon} alt={ag.displayName} className="w-11 h-11 rounded-lg object-cover" />
                <select
                  value={ag.displayName}
                  onChange={(e) => {
                    const next = [...selectedNames]
                    next[idx] = e.target.value
                    setSelectedNames(next)
                  }}
                  className="flex-1 min-w-0 rounded bg-[#090b10] border border-white/15 px-2 py-2 text-xs text-white"
                >
                  {db.agents.map((opt) => (
                    <option key={opt.uuid} value={opt.displayName}>
                      {opt.displayName} ({opt.role.displayName})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      </TacticalCard>

      {/* Role Counts + Strengths / Weaknesses / Combos */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {Object.entries(report.roles).map(([role, count]) => (
          <TacticalCard key={role} className="p-4 text-center">
            <div className="text-[11px] font-mono-tactical uppercase text-slate-400">{role} Count</div>
            <div className="font-display text-3xl font-bold text-white mt-1">{count}</div>
          </TacticalCard>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
        <TacticalCard className="p-4 space-y-2">
          <div className="font-mono-tactical uppercase text-emerald-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> Team Strengths
          </div>
          {report.strengths.map((s, i) => <p key={i} className="text-slate-200 leading-relaxed">• {s}</p>)}
        </TacticalCard>

        <TacticalCard className="p-4 space-y-2">
          <div className="font-mono-tactical uppercase text-amber-400 flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4" /> Team Weaknesses
          </div>
          {report.weaknesses.length > 0 ? (
            report.weaknesses.map((w, i) => <p key={i} className="text-amber-100/90 leading-relaxed">! {w}</p>)
          ) : (
            <p className="text-emerald-300">Zero major role gaps detected for standard competitive play.</p>
          )}
        </TacticalCard>

        <TacticalCard accent="crimson" className="p-4 space-y-2">
          <div className="font-mono-tactical uppercase text-[#ff7380] flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" /> Ability Synergy Combos
          </div>
          {report.abilityCombos.map((c, i) => <p key={i} className="text-slate-200 leading-relaxed">⚡ {c}</p>)}
        </TacticalCard>
      </div>

      {/* Per-Map & Per-Site Suggestions */}
      <TacticalCard accent="cyan" className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <h4 className="font-display text-lg font-bold uppercase text-white">Map & Site Execution Blueprint</h4>
            <p className="text-xs text-slate-400">Tailored Attack & Defense plans for this 5-agent squad</p>
          </div>
          <select
            value={selectedMap.displayName}
            onChange={(e) => setSelectedMapName(e.target.value)}
            className="rounded-lg bg-[#090b10] border border-white/15 px-3 py-2 text-xs text-white"
          >
            {db.maps.map((m) => (
              <option key={m.uuid} value={m.displayName}>
                {m.displayName} ({m.validSites.join('/')} Sites)
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {siteSuggestions.map((s) => (
            <div key={s.site} className="rounded-xl bg-black/40 border border-white/10 p-4 space-y-2">
              <div className="font-display text-lg font-bold uppercase text-white">Site {s.site} Playbook</div>
              <p className="text-slate-300">
                <strong className="text-[#ff7380]">Attack:</strong> {s.attackPlan}
              </p>
              <p className="text-slate-300">
                <strong className="text-cyan-300">Defense:</strong> {s.defensePlan}
              </p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-2">
          {report.mapRecommendations.map((mr) => (
            <button
              key={mr.mapName}
              type="button"
              onClick={() => setSelectedMapName(mr.mapName)}
              className={`p-2.5 rounded-lg border text-left cursor-pointer ${
                selectedMap.displayName === mr.mapName
                  ? 'bg-cyan-500/15 border-cyan-400 text-white'
                  : 'bg-black/40 border-white/10 text-slate-300'
              }`}
            >
              <div className="text-xs font-bold">{mr.mapName}</div>
              <div className="text-[11px] font-mono-tactical text-cyan-300">{mr.fitScore}% Fit</div>
            </button>
          ))}
        </div>
      </TacticalCard>
    </div>
  )
}

/* ===================== F. WEAPON LAB ===================== */
export function WeaponLabPanel({ initialWeaponName }: { initialWeaponName?: string | null }) {
  const { db, favouriteWeapons, toggleFavWeapon } = useGameData()
  const firearms = useMemo(() => db.weapons.filter((w) => !w.isMelee), [db.weapons])

  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState('All')
  const [compareA, setCompareA] = useState(initialWeaponName || 'Vandal')
  const [compareB, setCompareB] = useState('Phantom')

  const categories = useMemo(() => {
    const set = new Set<string>(firearms.map((w) => w.categoryLabel))
    return ['All', ...Array.from(set)]
  }, [firearms])

  const filtered = useMemo(() => {
    return firearms.filter((w) => {
      if (catFilter !== 'All' && w.categoryLabel !== catFilter) return false
      if (search.trim() && !w.displayName.toLowerCase().includes(search.toLowerCase())) return false
      return true
    })
  }, [firearms, catFilter, search])

  const weaponA: Weapon = useMemo(() => firearms.find((w) => w.displayName === compareA) ?? firearms[0], [firearms, compareA])
  const weaponB: Weapon = useMemo(() => firearms.find((w) => w.displayName === compareB) ?? firearms[1] ?? firearms[0], [firearms, compareB])

  const wallPenLabel = (raw?: string) => (raw ? raw.replace('EWallPenetrationDisplayType::', '') : 'N/A')

  return (
    <div className="space-y-6">
      {/* Side-by-Side Comparison */}
      <TacticalCard accent="crimson" className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-xl font-bold uppercase text-white flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5 text-[#ff4655]" />
            Weapon Ballistics Comparison
          </h3>
          <div className="flex flex-wrap gap-2 text-xs">
            <select
              value={weaponA.displayName}
              onChange={(e) => setCompareA(e.target.value)}
              className="rounded-lg bg-[#090b10] border border-white/15 px-3 py-2 text-white"
            >
              {firearms.map((w) => <option key={w.uuid} value={w.displayName}>{w.displayName}</option>)}
            </select>
            <span className="self-center text-slate-400 font-mono-tactical">VS</span>
            <select
              value={weaponB.displayName}
              onChange={(e) => setCompareB(e.target.value)}
              className="rounded-lg bg-[#090b10] border border-white/15 px-3 py-2 text-white"
            >
              {firearms.map((w) => <option key={w.uuid} value={w.displayName}>{w.displayName}</option>)}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[weaponA, weaponB].map((wp, idx) => (
            <div key={`${wp.uuid}-${idx}`} className="rounded-xl bg-black/40 border border-white/10 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-display text-2xl font-bold uppercase text-white">{wp.displayName}</div>
                  <div className="text-xs text-slate-400">{wp.categoryLabel}</div>
                </div>
                <span className="font-mono-tactical text-sm font-bold text-[#ff4655]">{wp.cost} CR</span>
              </div>
              <SafeImage src={wp.displayIcon} alt={wp.displayName} className="h-16 w-full object-contain my-2" />
              {wp.weaponStats && (
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded bg-white/5 p-2">
                    <span className="text-slate-400 block text-[10px]">Fire Rate</span>
                    <span className="font-mono-tactical text-white font-semibold">{wp.weaponStats.fireRate} rds/s</span>
                  </div>
                  <div className="rounded bg-white/5 p-2">
                    <span className="text-slate-400 block text-[10px]">Magazine</span>
                    <span className="font-mono-tactical text-white font-semibold">{wp.weaponStats.magazineSize} rds</span>
                  </div>
                  <div className="rounded bg-white/5 p-2">
                    <span className="text-slate-400 block text-[10px]">Reload / Equip</span>
                    <span className="font-mono-tactical text-white font-semibold">
                      {wp.weaponStats.reloadTimeSeconds}s / {wp.weaponStats.equipTimeSeconds}s
                    </span>
                  </div>
                  <div className="rounded bg-white/5 p-2">
                    <span className="text-slate-400 block text-[10px]">Penetration</span>
                    <span className="font-mono-tactical text-white font-semibold">{wallPenLabel(wp.weaponStats.wallPenetration)}</span>
                  </div>
                </div>
              )}
              {wp.weaponStats?.damageRanges && (
                <div className="space-y-1 pt-1">
                  <div className="text-[10px] font-mono-tactical uppercase text-cyan-300">Damage Falloff</div>
                  {wp.weaponStats.damageRanges.map((dr, i) => (
                    <div key={i} className="flex justify-between text-[11px] font-mono-tactical text-slate-300 bg-white/[0.03] px-2.5 py-1 rounded">
                      <span>{dr.rangeStartMeters}–{dr.rangeEndMeters}m</span>
                      <span>
                        H:<strong className="text-[#ff7380]">{Math.round(dr.headDamage)}</strong> • B:{Math.round(dr.bodyDamage)} • L:{Math.round(dr.legDamage)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </TacticalCard>

      {/* Search + Category Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search firearms (Vandal, Warden, Bandit, Outlaw, Operator)..."
          className="flex-1 rounded-lg bg-[#090b10] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:border-[#ff4655] focus:outline-none"
        />
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCatFilter(cat)}
              className={`shrink-0 px-3.5 py-2 rounded-lg border text-xs font-semibold uppercase cursor-pointer ${
                catFilter === cat ? 'bg-[#ff4655] border-[#ff4655] text-white' : 'bg-white/5 border-white/10 text-slate-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Weapon Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((wp) => {
          const isFav = favouriteWeapons.includes(wp.displayName)
          const firstRange = wp.weaponStats?.damageRanges?.[0]
          return (
            <TacticalCard key={wp.uuid} hoverable className="p-4 space-y-3 flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-[10px] font-mono-tactical uppercase text-slate-400">{wp.categoryLabel}</div>
                  <h4 className="font-display text-xl font-bold uppercase text-white">{wp.displayName}</h4>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono-tactical font-bold text-[#ff4655]">{wp.cost} CR</span>
                  <button
                    type="button"
                    onClick={() => toggleFavWeapon(wp.displayName)}
                    className="p-1.5 rounded bg-white/5 hover:bg-white/10 cursor-pointer"
                    aria-label={`Favourite ${wp.displayName}`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-[#ff4655] text-[#ff4655]' : 'text-slate-400'}`} />
                  </button>
                </div>
              </div>

              <div className="py-2 flex justify-center">
                <SafeImage src={wp.displayIcon} alt={wp.displayName} className="h-14 w-full object-contain" />
              </div>

              {wp.weaponStats && (
                <div className="grid grid-cols-3 gap-1.5 text-center text-[11px] font-mono-tactical pt-2 border-t border-white/10">
                  <div className="rounded bg-black/40 p-1.5">
                    <span className="text-slate-500 block text-[9px]">HEAD</span>
                    <span className="text-white">{firstRange ? Math.round(firstRange.headDamage) : '-'}</span>
                  </div>
                  <div className="rounded bg-black/40 p-1.5">
                    <span className="text-slate-500 block text-[9px]">MAG</span>
                    <span className="text-white">{wp.weaponStats.magazineSize}</span>
                  </div>
                  <div className="rounded bg-black/40 p-1.5">
                    <span className="text-slate-500 block text-[9px]">RELOAD</span>
                    <span className="text-white">{wp.weaponStats.reloadTimeSeconds}s</span>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setCompareA(wp.displayName)}
                className="w-full py-1.5 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-mono-tactical text-slate-300 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Crosshair className="w-3 h-3 text-[#ff4655]" /> Load into Comparison Slot A
              </button>
            </TacticalCard>
          )
        })}
      </div>
    </div>
  )
}
