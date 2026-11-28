import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  CheckCircle2,
  Database,
  Download,
  Edit3,
  FileJson,
  Film,
  ImagePlus,
  Plus,
  RotateCcw,
  Save,
  Shield,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react'
import { useGameData } from '../../context/GameDataContext'
import { useToast } from '../../context/ToastContext'
import {
  CONTENT_STORE_EVENT,
  deleteContentById,
  getMergedLineups,
  getMergedSentinelSetups,
  importAuthorizedJsonPayload,
  resetAdminOverrides,
  upsertAdminLineup,
  upsertAdminSetup,
} from '../../services/contentStore'
import {
  getAllStepScreenshotOverrides,
  makeStepMediaKey,
  readAndOptimizeScreenshotFile,
  removeStepScreenshotOverride,
  saveStepScreenshotOverride,
} from '../../services/mediaStorage'
import { buildLineupVisualSteps, buildSetupVisualSteps } from '../../services/visualStepBuilder'
import type {
  ExecutionType,
  LineupDifficulty,
  LineupSide,
  SentinelName,
  SentinelSetup,
  SentinelSetupCategory,
  StepScreenshotOverride,
  TacticalLineup,
} from '../../types/lab'
import { TacticalCard } from '../layout/TacticalCard'

const LICENSE_OPTIONS = [
  'Original In-House Creation',
  'Written Creator Permission',
  'CC-BY 4.0 Attributed Creator',
  'Authorized Community Submission',
  'Unverified / Pending Audit',
]

function emptyLineupDraft(): TacticalLineup {
  const today = new Date().toISOString().slice(0, 10)
  return {
    id: `admin-lineup-${Date.now()}`,
    title: '',
    agentName: 'Sova',
    abilityName: 'Recon Bolt',
    abilitySlot: 'Ability2',
    mapName: 'Ascent',
    site: 'A',
    type: 'Attack',
    side: 'Attack',
    executionType: 'Execute',
    difficulty: 'Easy',
    startingPosition: '',
    startingCallout: 'A Lobby',
    facingDirection: '',
    crosshairPlacement: '',
    aimReference: '',
    movementInstruction: 'Standing still • 2-bar charge • 0 bounces',
    landingLocation: '',
    tacticalPurpose: '',
    patchCompatibility: 'Patch 13.10 Verified',
    verified: false,
    creatorAttribution: 'Tactical Loadout Lab Admin',
    licenseInfo: 'Original In-House Creation',
    verificationDate: today,
    sourceUrl: '',
    videoRefUrl: '',
    minimapCoords: { fromX: 60, fromY: 26, aimX: 47, aimY: 20, toX: 35, toY: 14 },
    abilityConfig: {
      keybind: 'E',
      chargeBars: '2 Bars',
      bounces: 0,
      stance: 'Standing',
      releaseCue: 'Release when entry signal triggers',
    },
  }
}

function emptySetupDraft(): SentinelSetup {
  const today = new Date().toISOString().slice(0, 10)
  return {
    id: `admin-setup-${Date.now()}`,
    title: '',
    agentName: 'Cypher',
    mapName: 'Ascent',
    site: 'B',
    category: 'Defensive Site Setup',
    difficulty: 'Medium',
    patchCompatibility: 'Patch 13.10 Verified',
    verified: false,
    siteOverviewSummary: '',
    anchorPosition: { callout: 'B Back / Boat House', x: 27, y: 88, note: 'Hold safe cover off-angle' },
    enemyEntryPaths: [{ fromX: 44, fromY: 71, toX: 30, toY: 74, label: 'B Main Entry' }],
    utilities: [
      {
        order: 1,
        abilityName: 'Trapwire',
        keybind: 'C',
        placementCallout: 'B Main Choke',
        whyHere: '',
        tacticalAdvantage: '',
        x: 34,
        y: 72,
        zoneRadius: 5,
      },
      {
        order: 2,
        abilityName: 'Cyber Cage',
        keybind: 'Q',
        placementCallout: 'B Choke Lip',
        whyHere: '',
        tacticalAdvantage: '',
        x: 39,
        y: 71,
        zoneRadius: 6,
      },
    ],
    whenEnemiesEnter: ['Pop Cyber Cage as wire connects and spray highlighted target.'],
    enemyEntryDetection: '',
    retakeAndFallbackStrategy: '',
    counterplayVariation: 'Rotate trap placement every 2 rounds.',
    creatorAttribution: 'Tactical Loadout Lab Admin',
    licenseInfo: 'Original In-House Creation',
    verificationDate: today,
    sourceUrl: '',
    videoRefUrl: '',
  }
}

export function LabAdminDashboard() {
  const { db } = useGameData()
  const { pushToast } = useToast()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [mode, setMode] = useState<'lineups' | 'setups' | 'import'>('lineups')
  const [lineups, setLineups] = useState<TacticalLineup[]>(() => getMergedLineups())
  const [setups, setSetups] = useState<SentinelSetup[]>(() => getMergedSentinelSetups())
  const [stepMedia, setStepMedia] = useState<Record<string, StepScreenshotOverride>>({})
  const [listFilter, setListFilter] = useState('')

  const [lineupDraft, setLineupDraft] = useState<TacticalLineup>(() => emptyLineupDraft())
  const [setupDraft, setSetupDraft] = useState<SentinelSetup>(() => emptySetupDraft())
  const [editingLineupId, setEditingLineupId] = useState<string | null>(null)
  const [editingSetupId, setEditingSetupId] = useState<string | null>(null)

  // Authorized JSON Importer state
  const [jsonText, setJsonText] = useState('')
  const [impSourceUrl, setImpSourceUrl] = useState('')
  const [impCreator, setImpCreator] = useState('')
  const [impLicense, setImpLicense] = useState(LICENSE_OPTIONS[1])
  const [impDate, setImpDate] = useState(new Date().toISOString().slice(0, 10))
  const [impVerified, setImpVerified] = useState(false)

  const syncAll = () => {
    setLineups(getMergedLineups())
    setSetups(getMergedSentinelSetups())
    void getAllStepScreenshotOverrides().then(setStepMedia)
  }

  useEffect(() => {
    syncAll()
    window.addEventListener(CONTENT_STORE_EVENT, syncAll)
    return () => window.removeEventListener(CONTENT_STORE_EVENT, syncAll)
  }, [])

  // Preload if opened via ?editType=lineup&editId=...
  useEffect(() => {
    const et = searchParams.get('editType')
    const eid = searchParams.get('editId')
    if (et === 'lineup' && eid) {
      const found = getMergedLineups().find((l) => l.id === eid)
      if (found) {
        setMode('lineups')
        setLineupDraft(found)
        setEditingLineupId(found.id)
      }
    } else if (et === 'setup' && eid) {
      const found = getMergedSentinelSetups().find((s) => s.id === eid)
      if (found) {
        setMode('setups')
        setSetupDraft(found)
        setEditingSetupId(found.id)
      }
    }
  }, [searchParams])

  const selectedLineupAgent = useMemo(
    () => db.agents.find((a) => a.displayName === lineupDraft.agentName) ?? db.agents[0],
    [db.agents, lineupDraft.agentName],
  )

  const handleSaveLineup = (e: React.FormEvent) => {
    e.preventDefault()
    if (!lineupDraft.title.trim() || !lineupDraft.startingPosition.trim() || !lineupDraft.landingLocation.trim()) {
      pushToast('Title, Starting Location, and Landing Location are required.', 'warning')
      return
    }
    if (lineupDraft.verified && (!lineupDraft.creatorAttribution?.trim() || !lineupDraft.licenseInfo?.trim())) {
      pushToast('Verified entries require Creator Attribution and License / Permission.', 'warning')
      return
    }
    const payload: TacticalLineup = {
      ...lineupDraft,
      type:
        lineupDraft.executionType === 'Post-plant'
          ? 'Post-plant'
          : lineupDraft.executionType === 'Retake'
          ? 'Retake'
          : lineupDraft.side === 'Defense'
          ? 'Defense'
          : 'Attack',
      createdAt: lineupDraft.createdAt || new Date().toISOString(),
    }
    upsertAdminLineup(payload)
    syncAll()
    pushToast(editingLineupId ? `Updated lineup "${payload.title}"` : `Added new lineup "${payload.title}"`, 'success')
    setEditingLineupId(payload.id)
  }

  const handleSaveSetup = (e: React.FormEvent) => {
    e.preventDefault()
    if (!setupDraft.title.trim() || !setupDraft.siteOverviewSummary.trim() || !setupDraft.enemyEntryDetection?.trim()) {
      pushToast('Title, Site Overview, and Enemy Entry Detection are required.', 'warning')
      return
    }
    upsertAdminSetup(setupDraft)
    syncAll()
    pushToast(editingSetupId ? `Updated setup "${setupDraft.title}"` : `Added new setup "${setupDraft.title}"`, 'success')
    setEditingSetupId(setupDraft.id)
  }

  const handleUploadStepPhoto = async (
    tType: 'lineup' | 'setup',
    itemId: string,
    stepNum: number,
    file?: File,
  ) => {
    if (!file) return
    try {
      const optimized = await readAndOptimizeScreenshotFile(file)
      const annots =
        tType === 'lineup'
          ? buildLineupVisualSteps(lineupDraft)[stepNum - 1]?.annotations ?? []
          : buildSetupVisualSteps(setupDraft)[stepNum - 1]?.annotations ?? []
      await saveStepScreenshotOverride({
        targetKey: makeStepMediaKey(tType, itemId, stepNum),
        imageDataUrl: optimized,
        annotations: annots,
        updatedAt: new Date().toISOString(),
      })
      syncAll()
      pushToast(`Optimized & attached WebP/image screenshot to Step ${stepNum}!`, 'success')
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Screenshot upload failed.', 'warning')
    }
  }

  const handleExportDatabase = () => {
    const bundle = {
      exportedAt: new Date().toISOString(),
      platform: 'TACTICAL LOADOUT LAB',
      patch: db.version.branch,
      lineups,
      setups,
    }
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `tactical-loadout-lab-db-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    pushToast('Exported complete Lineup & Sentinel Setup JSON!', 'success')
  }

  const handleDownloadSampleTemplate = () => {
    const template = {
      lineups: [
        {
          title: 'Ascent A Site Post-Plant Shock Bolt Example',
          agentName: 'Sova',
          abilityName: 'Shock Bolt',
          mapName: 'Ascent',
          site: 'A',
          side: 'Attack',
          executionType: 'Post-plant',
          difficulty: 'Medium',
          startingPosition: 'A Wine / Lobby pillar corner',
          facingDirection: 'Facing North-East toward A Roof parapet',
          crosshairPlacement: 'Align charge bar HUD corner with rooftop tile antenna',
          aimReference: '1-bar charge over roof corner',
          movementInstruction: 'Standing still • 1-bar • 0 bounces',
          landingLocation: 'A Default Generator Spike Corner',
          tacticalPurpose: 'Delays Spike defusal safely from A Lobby',
          videoRefUrl: '',
          minimapCoords: { fromX: 60, fromY: 26, aimX: 47, aimY: 20, toX: 35, toY: 14 },
        },
      ],
    }
    setJsonText(JSON.stringify(template, null, 2))
    pushToast('Loaded sample Authorized JSON schema into editor.', 'info')
  }

  const handleImportJson = () => {
    if (!jsonText.trim()) {
      pushToast('Paste JSON or upload a .json file first.', 'warning')
      return
    }
    if (!impCreator.trim() || !impLicense.trim()) {
      pushToast('Creator Attribution and Permission / License are required for all imports.', 'warning')
      return
    }
    const res = importAuthorizedJsonPayload(jsonText, {
      sourceUrl: impSourceUrl,
      creatorAttribution: impCreator,
      licenseInfo: impLicense,
      verificationDate: impDate,
      markVerified: impVerified,
    })
    syncAll()
    if (res.errors.length > 0) {
      pushToast(
        `Imported ${res.lineupsImported} lineups & ${res.setupsImported} setups with ${res.errors.length} validation warnings.`,
        'warning',
      )
    } else {
      pushToast(`Successfully imported ${res.lineupsImported} lineups & ${res.setupsImported} setups!`, 'success')
    }
  }

  const filteredLineups = useMemo(() => {
    const q = listFilter.toLowerCase().trim()
    return q
      ? lineups.filter(
          (l) =>
            l.title.toLowerCase().includes(q) ||
            l.agentName.toLowerCase().includes(q) ||
            l.mapName.toLowerCase().includes(q),
        )
      : lineups
  }, [lineups, listFilter])

  const filteredSetups = useMemo(() => {
    const q = listFilter.toLowerCase().trim()
    return q
      ? setups.filter(
          (s) =>
            s.title.toLowerCase().includes(q) ||
            s.agentName.toLowerCase().includes(q) ||
            s.mapName.toLowerCase().includes(q),
        )
      : setups
  }, [setups, listFilter])

  return (
    <div className="space-y-5">
      {/* Header & Mode Switcher */}
      <TacticalCard accent="crimson" className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono-tactical uppercase text-[#ff7380] flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5" />
              Admin Content Management • WebP Image Optimization • Attribution Guardrails
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white mt-0.5">
              Lineup & Sentinel Admin Dashboard
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportDatabase}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-white cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              Export JSON DB
            </button>
            <button
              type="button"
              onClick={() => {
                resetAdminOverrides()
                syncAll()
                pushToast('Restored built-in defaults (custom edits cleared).', 'info')
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/5 hover:bg-red-950/30 border border-white/15 text-xs text-slate-300 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Overrides
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={() => setMode('lineups')}
            className={`px-4 py-2 rounded-lg border text-xs font-bold uppercase cursor-pointer ${
              mode === 'lineups' ? 'bg-[#ff4655] border-[#ff4655] text-white' : 'bg-black/40 border-white/10 text-slate-300'
            }`}
          >
            Manage Lineups ({lineups.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('setups')}
            className={`px-4 py-2 rounded-lg border text-xs font-bold uppercase cursor-pointer ${
              mode === 'setups' ? 'bg-cyan-500/25 border-cyan-400 text-white' : 'bg-black/40 border-white/10 text-slate-300'
            }`}
          >
            Manage Sentinel Setups ({setups.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('import')}
            className={`px-4 py-2 rounded-lg border text-xs font-bold uppercase cursor-pointer inline-flex items-center gap-1.5 ${
              mode === 'import' ? 'bg-emerald-600 border-emerald-500 text-white' : 'bg-black/40 border-white/10 text-slate-300'
            }`}
          >
            <FileJson className="w-3.5 h-3.5" />
            Authorized JSON Import
          </button>
        </div>
      </TacticalCard>

      {/* MODE 1: LINEUP CRUD */}
      {mode === 'lineups' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Existing Lineup Selector for Edit / Delete */}
          <TacticalCard className="lg:col-span-5 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-lg font-bold uppercase text-white">Lineup Entries</span>
              <button
                type="button"
                onClick={() => {
                  setEditingLineupId(null)
                  setLineupDraft(emptyLineupDraft())
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#ff4655] text-white text-[11px] font-bold uppercase cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> New Lineup
              </button>
            </div>
            <input
              value={listFilter}
              onChange={(e) => setListFilter(e.target.value)}
              placeholder="Filter lineups..."
              className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2 text-xs text-white"
            />
            <div className="space-y-2 max-h-[680px] overflow-y-auto pr-1">
              {filteredLineups.map((l) => (
                <div
                  key={l.id}
                  className={`p-3 rounded-xl border text-xs flex items-start justify-between gap-2 ${
                    editingLineupId === l.id ? 'bg-[#ff4655]/15 border-[#ff4655]' : 'bg-black/40 border-white/10'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-mono-tactical text-[10px] text-cyan-300">
                      {l.agentName} • {l.mapName} ({l.site}) • {l.side}
                    </div>
                    <div className="font-semibold text-white truncate mt-0.5">{l.title}</div>
                    <div className="text-[10px] text-slate-400">
                      {l.verified ? 'Verified' : 'Unverified'} • {l.creatorAttribution}
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingLineupId(l.id)
                        setLineupDraft(l)
                      }}
                      className="p-1.5 rounded bg-white/5 hover:bg-white/15 text-slate-200 cursor-pointer"
                      aria-label={`Edit ${l.title}`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteContentById(l.id)
                        syncAll()
                        if (editingLineupId === l.id) {
                          setEditingLineupId(null)
                          setLineupDraft(emptyLineupDraft())
                        }
                        pushToast(`Deleted "${l.title}"`, 'info')
                      }}
                      className="p-1.5 rounded bg-red-950/40 hover:bg-red-900/60 text-red-300 cursor-pointer"
                      aria-label={`Delete ${l.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </TacticalCard>

          {/* Right: Complete 9-Field Lineup + Provenance + WebP Media Form */}
          <TacticalCard className="lg:col-span-7 p-5">
            <form onSubmit={handleSaveLineup} className="space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                <h3 className="font-display text-xl font-bold uppercase text-white">
                  {editingLineupId ? 'Edit Lineup Entry' : 'Create New Verified Lineup'}
                </h3>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold uppercase cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save Lineup
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="sm:col-span-2 space-y-1">
                  <span className="text-slate-400 font-mono-tactical uppercase">Lineup Title *</span>
                  <input
                    value={lineupDraft.title}
                    onChange={(e) => setLineupDraft((d) => ({ ...d, title: e.target.value }))}
                    placeholder="e.g. Ascent A Heaven God Recon"
                    className="w-full rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 font-mono-tactical uppercase">Agent</span>
                  <select
                    value={lineupDraft.agentName}
                    onChange={(e) => {
                      const ag = db.agents.find((a) => a.displayName === e.target.value)
                      const firstAb = ag?.abilities.find((ab) => ab.slot !== 'Passive')?.displayName || 'Utility'
                      setLineupDraft((d) => ({ ...d, agentName: e.target.value, abilityName: firstAb }))
                    }}
                    className="w-full rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white"
                  >
                    {db.agents.map((a) => (
                      <option key={a.uuid} value={a.displayName}>{a.displayName}</option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 font-mono-tactical uppercase">Required Ability</span>
                  <select
                    value={lineupDraft.abilityName}
                    onChange={(e) => setLineupDraft((d) => ({ ...d, abilityName: e.target.value }))}
                    className="w-full rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white"
                  >
                    {selectedLineupAgent?.abilities
                      .filter((ab) => ab.slot !== 'Passive')
                      .map((ab) => (
                        <option key={ab.displayName} value={ab.displayName}>
                          {ab.displayName} [{ab.keybind}]
                        </option>
                      ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 font-mono-tactical uppercase">Map</span>
                  <select
                    value={lineupDraft.mapName}
                    onChange={(e) => setLineupDraft((d) => ({ ...d, mapName: e.target.value }))}
                    className="w-full rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white"
                  >
                    {db.maps.map((m) => (
                      <option key={m.uuid} value={m.displayName}>{m.displayName}</option>
                    ))}
                  </select>
                </label>

                <div className="grid grid-cols-3 gap-2">
                  <label className="space-y-1">
                    <span className="text-slate-400 font-mono-tactical uppercase">Site</span>
                    <select
                      value={lineupDraft.site}
                      onChange={(e) => setLineupDraft((d) => ({ ...d, site: e.target.value }))}
                      className="w-full rounded bg-[#090b10] border border-white/15 px-2 py-2 text-white"
                    >
                      <option value="A">A</option>
                      <option value="B">B</option>
                      <option value="C">C</option>
                      <option value="Mid">Mid</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-400 font-mono-tactical uppercase">Side</span>
                    <select
                      value={lineupDraft.side || 'Attack'}
                      onChange={(e) => setLineupDraft((d) => ({ ...d, side: e.target.value as LineupSide }))}
                      className="w-full rounded bg-[#090b10] border border-white/15 px-2 py-2 text-white"
                    >
                      <option value="Attack">Attack</option>
                      <option value="Defense">Defense</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-400 font-mono-tactical uppercase">Difficulty</span>
                    <select
                      value={lineupDraft.difficulty}
                      onChange={(e) => setLineupDraft((d) => ({ ...d, difficulty: e.target.value as LineupDifficulty }))}
                      className="w-full rounded bg-[#090b10] border border-white/15 px-2 py-2 text-white"
                    >
                      <option value="Easy">Easy</option>
                      <option value="Medium">Medium</option>
                      <option value="Hard">Hard</option>
                    </select>
                  </label>
                </div>

                <label className="space-y-1">
                  <span className="text-slate-400 font-mono-tactical uppercase">Execution Type</span>
                  <select
                    value={lineupDraft.executionType || 'Execute'}
                    onChange={(e) => setLineupDraft((d) => ({ ...d, executionType: e.target.value as ExecutionType }))}
                    className="w-full rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white"
                  >
                    <option value="Execute">Execute</option>
                    <option value="Post-plant">Post-plant</option>
                    <option value="Retake">Retake</option>
                    <option value="One-Way">One-Way</option>
                    <option value="Clear / Disrupt">Clear / Disrupt</option>
                    <option value="Setup / Trap">Setup / Trap</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 font-mono-tactical uppercase flex items-center gap-1">
                    <Film className="w-3 h-3 text-emerald-400" /> Demo Video URL (YouTube / MP4 / WebM)
                  </span>
                  <input
                    value={lineupDraft.videoRefUrl || ''}
                    onChange={(e) => setLineupDraft((d) => ({ ...d, videoRefUrl: e.target.value }))}
                    placeholder="https://... (optional authorized demo)"
                    className="w-full rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white"
                  />
                </label>

                <label className="sm:col-span-2 space-y-1">
                  <span className="text-slate-400 font-mono-tactical uppercase">Exact Standing Location *</span>
                  <input
                    value={lineupDraft.startingPosition}
                    onChange={(e) => setLineupDraft((d) => ({ ...d, startingPosition: e.target.value }))}
                    placeholder="e.g. A Lobby — Press tight against brick wine corner"
                    className="w-full rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white"
                  />
                </label>

                <label className="sm:col-span-2 space-y-1">
                  <span className="text-slate-400 font-mono-tactical uppercase">Direction Player Faces *</span>
                  <input
                    value={lineupDraft.facingDirection || ''}
                    onChange={(e) => setLineupDraft((d) => ({ ...d, facingDirection: e.target.value }))}
                    placeholder="e.g. Facing North-East toward Generator upper roof wall"
                    className="w-full rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 font-mono-tactical uppercase">Crosshair Placement</span>
                  <input
                    value={lineupDraft.crosshairPlacement}
                    onChange={(e) => setLineupDraft((d) => ({ ...d, crosshairPlacement: e.target.value }))}
                    placeholder="e.g. Top-right corner of concrete beam"
                    className="w-full rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 font-mono-tactical uppercase">HUD Aim Reference</span>
                  <input
                    value={lineupDraft.aimReference}
                    onChange={(e) => setLineupDraft((d) => ({ ...d, aimReference: e.target.value }))}
                    placeholder="e.g. Align diamond tip with chimney corner"
                    className="w-full rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white"
                  />
                </label>

                <label className="sm:col-span-2 space-y-1">
                  <span className="text-slate-400 font-mono-tactical uppercase">Throwing & Execution Instructions</span>
                  <input
                    value={lineupDraft.movementInstruction}
                    onChange={(e) => setLineupDraft((d) => ({ ...d, movementInstruction: e.target.value }))}
                    className="w-full rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 font-mono-tactical uppercase">Ability Landing Location *</span>
                  <input
                    value={lineupDraft.landingLocation}
                    onChange={(e) => setLineupDraft((d) => ({ ...d, landingLocation: e.target.value }))}
                    placeholder="e.g. High back wall above A Generator"
                    className="w-full rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 font-mono-tactical uppercase">Tactical Purpose</span>
                  <input
                    value={lineupDraft.tacticalPurpose}
                    onChange={(e) => setLineupDraft((d) => ({ ...d, tacticalPurpose: e.target.value }))}
                    placeholder="Expected tactical outcome"
                    className="w-full rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white"
                  />
                </label>
              </div>

              {/* Per-Step Optimized WebP Screenshot Uploads */}
              <div className="rounded-xl bg-black/45 border border-white/10 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="font-mono-tactical uppercase text-cyan-300">
                    Per-Step Screenshots (Auto-Optimized WebP Storage)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        `/lab?tab=editor&targetType=lineup&targetId=${encodeURIComponent(lineupDraft.id)}&step=1&map=${encodeURIComponent(lineupDraft.mapName)}&agent=${encodeURIComponent(lineupDraft.agentName)}&site=${encodeURIComponent(lineupDraft.site)}`,
                      )
                    }
                    className="text-[11px] text-emerald-300 hover:underline cursor-pointer inline-flex items-center gap-1"
                  >
                    <ImagePlus className="w-3.5 h-3.5" /> Open Full Annotation Canvas →
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    { num: 1, label: 'Step 1: Starting Position' },
                    { num: 2, label: 'Step 2: Crosshair Aim' },
                    { num: 5, label: 'Step 5: Final Landing' },
                  ].map((s) => {
                    const k = makeStepMediaKey('lineup', lineupDraft.id, s.num)
                    const has = !!stepMedia[k]
                    return (
                      <div key={s.num} className="rounded-lg bg-[#090b10] border border-white/10 p-2.5 space-y-1.5">
                        <div className="text-[11px] text-slate-200 font-medium">{s.label}</div>
                        <div className="flex items-center gap-1.5">
                          <label className="flex-1 text-center py-1.5 px-2 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-mono-tactical text-cyan-200 cursor-pointer">
                            {has ? 'Replace WebP/PNG' : 'Upload Photo'}
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              className="hidden"
                              onChange={(e) => void handleUploadStepPhoto('lineup', lineupDraft.id, s.num, e.target.files?.[0])}
                            />
                          </label>
                          {has && (
                            <button
                              type="button"
                              onClick={() => {
                                void removeStepScreenshotOverride(k).then(syncAll)
                              }}
                              className="p-1.5 rounded bg-red-950/30 text-red-300 cursor-pointer"
                              aria-label="Remove step photo"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Attribution, License & Verification */}
              <div className="rounded-xl bg-black/45 border border-white/10 p-3.5 space-y-3">
                <div className="font-mono-tactical uppercase text-amber-300">
                  Source Attribution, License & Verification Record
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-slate-400">Creator Attribution *</span>
                    <input
                      value={lineupDraft.creatorAttribution || ''}
                      onChange={(e) => setLineupDraft((d) => ({ ...d, creatorAttribution: e.target.value }))}
                      className="w-full rounded bg-[#090b10] border border-white/15 px-2.5 py-1.5 text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-400">Permission / License *</span>
                    <select
                      value={lineupDraft.licenseInfo || LICENSE_OPTIONS[0]}
                      onChange={(e) => setLineupDraft((d) => ({ ...d, licenseInfo: e.target.value }))}
                      className="w-full rounded bg-[#090b10] border border-white/15 px-2.5 py-1.5 text-white"
                    >
                      {LICENSE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-400">Authorized Source URL</span>
                    <input
                      value={lineupDraft.sourceUrl || ''}
                      onChange={(e) => setLineupDraft((d) => ({ ...d, sourceUrl: e.target.value }))}
                      placeholder="https://..."
                      className="w-full rounded bg-[#090b10] border border-white/15 px-2.5 py-1.5 text-white"
                    />
                  </label>
                  <div className="flex items-end gap-3">
                    <label className="flex-1 space-y-1">
                      <span className="text-slate-400">Verification Date</span>
                      <input
                        type="date"
                        value={lineupDraft.verificationDate || ''}
                        onChange={(e) => setLineupDraft((d) => ({ ...d, verificationDate: e.target.value }))}
                        className="w-full rounded bg-[#090b10] border border-white/15 px-2.5 py-1.5 text-white"
                      />
                    </label>
                    <label className="inline-flex items-center gap-2 pb-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={lineupDraft.verified}
                        onChange={(e) => setLineupDraft((d) => ({ ...d, verified: e.target.checked }))}
                        className="accent-emerald-500 w-4 h-4"
                      />
                      <span className="text-emerald-300 font-semibold">Verified</span>
                    </label>
                  </div>
                </div>
              </div>
            </form>
          </TacticalCard>
        </div>
      )}

      {/* MODE 2: SENTINEL SETUP CRUD */}
      {mode === 'setups' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <TacticalCard className="lg:col-span-5 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-lg font-bold uppercase text-white flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-cyan-400" /> Sentinel Setups
              </span>
              <button
                type="button"
                onClick={() => {
                  setEditingSetupId(null)
                  setSetupDraft(emptySetupDraft())
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-cyan-600 text-white text-[11px] font-bold uppercase cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> New Setup
              </button>
            </div>
            <input
              value={listFilter}
              onChange={(e) => setListFilter(e.target.value)}
              placeholder="Filter Sentinel setups..."
              className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2 text-xs text-white"
            />
            <div className="space-y-2 max-h-[650px] overflow-y-auto pr-1">
              {filteredSetups.map((s) => (
                <div
                  key={s.id}
                  className={`p-3 rounded-xl border text-xs flex items-start justify-between gap-2 ${
                    editingSetupId === s.id ? 'bg-cyan-500/15 border-cyan-400' : 'bg-black/40 border-white/10'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-mono-tactical text-[10px] text-cyan-300">
                      {s.agentName} • {s.mapName} ({s.site}) • {s.category}
                    </div>
                    <div className="font-semibold text-white truncate mt-0.5">{s.title}</div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSetupId(s.id)
                        setSetupDraft(s)
                      }}
                      className="p-1.5 rounded bg-white/5 hover:bg-white/15 text-slate-200 cursor-pointer"
                      aria-label={`Edit ${s.title}`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteContentById(s.id)
                        syncAll()
                        pushToast(`Deleted setup "${s.title}"`, 'info')
                      }}
                      className="p-1.5 rounded bg-red-950/40 text-red-300 cursor-pointer"
                      aria-label={`Delete ${s.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </TacticalCard>

          <TacticalCard className="lg:col-span-7 p-5">
            <form onSubmit={handleSaveSetup} className="space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                <h3 className="font-display text-xl font-bold uppercase text-white">
                  {editingSetupId ? 'Edit Sentinel Setup' : 'Create New Sentinel Setup'}
                </h3>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold uppercase cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save Setup
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="sm:col-span-2 space-y-1">
                  <span className="text-slate-400 font-mono-tactical uppercase">Setup Title *</span>
                  <input
                    value={setupDraft.title}
                    onChange={(e) => setSetupDraft((d) => ({ ...d, title: e.target.value }))}
                    placeholder="e.g. Cypher Ascent B Main Unbreakable Setup"
                    className="w-full rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 font-mono-tactical uppercase">Sentinel Agent</span>
                  <select
                    value={setupDraft.agentName}
                    onChange={(e) => setSetupDraft((d) => ({ ...d, agentName: e.target.value as SentinelName }))}
                    className="w-full rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white"
                  >
                    {(['Cypher', 'Killjoy', 'Deadlock', 'Chamber', 'Vyse', 'Sage', 'Veto'] as SentinelName[]).map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-slate-400 font-mono-tactical uppercase">Map</span>
                    <select
                      value={setupDraft.mapName}
                      onChange={(e) => setSetupDraft((d) => ({ ...d, mapName: e.target.value }))}
                      className="w-full rounded bg-[#090b10] border border-white/15 px-2 py-2 text-white"
                    >
                      {db.maps.map((m) => (
                        <option key={m.uuid} value={m.displayName}>{m.displayName}</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-400 font-mono-tactical uppercase">Site</span>
                    <select
                      value={setupDraft.site}
                      onChange={(e) => setSetupDraft((d) => ({ ...d, site: e.target.value }))}
                      className="w-full rounded bg-[#090b10] border border-white/15 px-2 py-2 text-white"
                    >
                      <option value="A">A</option>
                      <option value="B">B</option>
                      <option value="C">C</option>
                      <option value="Mid">Mid</option>
                    </select>
                  </label>
                </div>

                <label className="space-y-1">
                  <span className="text-slate-400 font-mono-tactical uppercase">Category</span>
                  <select
                    value={setupDraft.category}
                    onChange={(e) => setSetupDraft((d) => ({ ...d, category: e.target.value as SentinelSetupCategory }))}
                    className="w-full rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white"
                  >
                    <option value="Defensive Site Setup">Defensive Site Setup</option>
                    <option value="One-Way / Hidden Trap">One-Way / Hidden Trap</option>
                    <option value="Anti-Flank Setup">Anti-Flank Setup</option>
                    <option value="Retake Setup">Retake Setup</option>
                    <option value="Post-Plant Setup">Post-Plant Setup</option>
                    <option value="Wall Boost & Off-Angle">Wall Boost & Off-Angle</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-slate-400 font-mono-tactical uppercase">Recommended Anchor Callout</span>
                  <input
                    value={setupDraft.anchorPosition.callout}
                    onChange={(e) =>
                      setSetupDraft((d) => ({
                        ...d,
                        anchorPosition: { ...d.anchorPosition, callout: e.target.value },
                      }))
                    }
                    className="w-full rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white"
                  />
                </label>

                <label className="sm:col-span-2 space-y-1">
                  <span className="text-slate-400 font-mono-tactical uppercase">Site Overview Summary *</span>
                  <textarea
                    rows={2}
                    value={setupDraft.siteOverviewSummary}
                    onChange={(e) => setSetupDraft((d) => ({ ...d, siteOverviewSummary: e.target.value }))}
                    className="w-full rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white"
                  />
                </label>

                <label className="sm:col-span-2 space-y-1">
                  <span className="text-slate-400 font-mono-tactical uppercase">Enemy Entry Detection Explanation *</span>
                  <textarea
                    rows={2}
                    value={setupDraft.enemyEntryDetection || ''}
                    onChange={(e) => setSetupDraft((d) => ({ ...d, enemyEntryDetection: e.target.value }))}
                    placeholder="Explain how traps, sensors, or cams detect attackers entering site..."
                    className="w-full rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white"
                  />
                </label>

                <label className="sm:col-span-2 space-y-1">
                  <span className="text-slate-400 font-mono-tactical uppercase">Retake & Fallback Strategy *</span>
                  <textarea
                    rows={2}
                    value={setupDraft.retakeAndFallbackStrategy || ''}
                    onChange={(e) => setSetupDraft((d) => ({ ...d, retakeAndFallbackStrategy: e.target.value }))}
                    placeholder="Explain safe fallback escape path and retake utility usage when overwhelmed..."
                    className="w-full rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white"
                  />
                </label>
              </div>
            </form>
          </TacticalCard>
        </div>
      )}

      {/* MODE 3: AUTHORIZED JSON IMPORTER */}
      {mode === 'import' && (
        <TacticalCard className="p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div>
              <h3 className="font-display text-xl font-bold uppercase text-white flex items-center gap-2">
                <FileJson className="w-5 h-5 text-emerald-400" />
                Authorized Content JSON Importer
              </h3>
              <p className="text-slate-400 mt-0.5">
                Import only authorized JSON files, in-house screenshots, or licensed creator packages. Source URL, Creator Attribution & License are preserved on every entry.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleDownloadSampleTemplate}
                className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-white font-semibold cursor-pointer"
              >
                Load Sample JSON
              </button>
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#ff4655] hover:bg-[#e13b49] text-white font-bold uppercase cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Upload .json File
                <input
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    const reader = new FileReader()
                    reader.onload = () => setJsonText(String(reader.result || ''))
                    reader.readAsText(file)
                  }}
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="space-y-1">
              <span className="text-slate-400 font-mono-tactical uppercase">Creator Attribution *</span>
              <input
                value={impCreator}
                onChange={(e) => setImpCreator(e.target.value)}
                placeholder="Creator / Coach Name"
                className="w-full rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400 font-mono-tactical uppercase">Permission / License *</span>
              <select
                value={impLicense}
                onChange={(e) => setImpLicense(e.target.value)}
                className="w-full rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white"
              >
                {LICENSE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-slate-400 font-mono-tactical uppercase">Source URL</span>
              <input
                value={impSourceUrl}
                onChange={(e) => setImpSourceUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400 font-mono-tactical uppercase">Verification Date</span>
              <input
                type="date"
                value={impDate}
                onChange={(e) => setImpDate(e.target.value)}
                className="w-full rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white"
              />
            </label>
          </div>

          <textarea
            rows={10}
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            placeholder='Paste JSON array or { "lineups": [...], "setups": [...] } here...'
            className="w-full rounded-xl bg-[#090b10] border border-white/15 p-3 font-mono-tactical text-xs text-slate-200 focus:border-emerald-400 focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={impVerified}
                onChange={(e) => setImpVerified(e.target.checked)}
                className="accent-emerald-500 w-4 h-4"
              />
              {impVerified ? (
                <span className="text-emerald-300 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> Mark verified in-game (attest permission & test date)
                </span>
              ) : (
                <span className="text-amber-300 inline-flex items-center gap-1">
                  <ShieldAlert className="w-4 h-4" /> Import as Unverified until tested
                </span>
              )}
            </label>

            <button
              type="button"
              onClick={handleImportJson}
              className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold uppercase tracking-wider cursor-pointer"
            >
              Validate & Import JSON
            </button>
          </div>
        </TacticalCard>
      )}
    </div>
  )
}
