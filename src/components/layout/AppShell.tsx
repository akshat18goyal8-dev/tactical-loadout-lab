import React, { useMemo, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Database,
  Dices,
  FlaskConical,
  Home,
  Newspaper,
  RefreshCw,
  Search,
  Settings,
  Users,
  X,
} from 'lucide-react'
import { useGameData } from '../../context/GameDataContext'
import { SafeImage } from '../shared/SafeImage'

interface NavItem {
  to: string
  label: string
  shortLabel: string
  icon: React.ComponentType<{ className?: string }>
  badge?: string
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Command Home', shortLabel: 'Home', icon: Home },
  { to: '/roulette', label: 'Gamble & Roulette', shortLabel: 'Roulette', icon: Dices, badge: 'CHALLENGES' },
  { to: '/lab', label: 'Valorant Lab', shortLabel: 'Lab', icon: FlaskConical, badge: 'ACADEMY' },
  { to: '/news', label: 'Valorant News', shortLabel: 'News', icon: Newspaper },
  { to: '/community', label: 'Community', shortLabel: 'Squad', icon: Users },
]

export function AppShell({ children }: { children: React.ReactNode }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const { db, isRefreshing, refreshDatabase, settings, setSettings } = useGameData()
  const navigate = useNavigate()
  const location = useLocation()

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return { agents: [], weapons: [], maps: [] }
    return {
      agents: db.agents.filter((a) => a.displayName.toLowerCase().includes(q) || a.role.displayName.toLowerCase().includes(q)).slice(0, 6),
      weapons: db.weapons.filter((w) => w.displayName.toLowerCase().includes(q) || w.categoryLabel.toLowerCase().includes(q)).slice(0, 5),
      maps: db.maps.filter((m) => m.displayName.toLowerCase().includes(q)).slice(0, 4),
    }
  }, [query, db])

  const patchLabel = db.version.branch.replace('release-', 'Patch ')

  const sourceColor =
    db.source === 'live'
      ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10'
      : db.source === 'cached'
      ? 'text-cyan-300 border-cyan-500/30 bg-cyan-500/10'
      : 'text-amber-300 border-amber-500/30 bg-amber-500/10'

  const handleJump = (path: string) => {
    setSearchOpen(false)
    setQuery('')
    navigate(path)
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#08090c] text-slate-100 tactical-grid-bg">
      {/* Desktop / Tablet Collapsible Sidebar */}
      <aside
        className={`hidden md:flex flex-col sticky top-0 h-screen shrink-0 border-r border-white/10 bg-[#0b0d13]/95 backdrop-blur-xl transition-all duration-200 z-30 ${
          sidebarCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-white/10">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-3 text-left overflow-hidden cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg bg-[#ff4655]/15 border border-[#ff4655]/50 flex items-center justify-center shrink-0">
              <Crosshair className="w-5 h-5 text-[#ff4655]" />
            </div>
            {!sidebarCollapsed && (
              <div className="leading-tight">
                <div className="font-display font-bold text-base tracking-wider text-white">TACTICAL</div>
                <div className="text-[10px] font-mono-tactical uppercase tracking-[0.2em] text-[#ff4655]">LOADOUT LAB</div>
              </div>
            )}
          </button>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto" aria-label="Primary Sidebar Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to)
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg border transition-all ${
                  active
                    ? 'bg-[#ff4655]/15 border-[#ff4655]/45 text-white shadow-[0_0_20px_rgba(255,70,85,0.12)]'
                    : 'border-transparent text-slate-400 hover:text-white hover:bg-white/5'
                }`}
                title={item.label}
              >
                <Icon className={`w-5 h-5 shrink-0 ${active ? 'text-[#ff4655]' : ''}`} />
                {!sidebarCollapsed && (
                  <div className="flex-1 flex items-center justify-between gap-2 min-w-0">
                    <span className="text-sm font-medium truncate">{item.label}</span>
                    {item.badge && (
                      <span className="text-[9px] font-mono-tactical px-1.5 py-0.5 rounded bg-white/5 text-slate-300 border border-white/10">
                        {item.badge}
                      </span>
                    )}
                  </div>
                )}
              </NavLink>
            )
          })}
        </nav>

        {/* Database Status Footer */}
        <div className="p-3 border-t border-white/10">
          {!sidebarCollapsed ? (
            <div className="rounded-lg bg-[#111520] border border-white/10 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono-tactical uppercase tracking-wider text-slate-400">Game Data</span>
                <span className={`text-[10px] font-mono-tactical px-1.5 py-0.5 rounded border uppercase ${sourceColor}`}>
                  {db.source}
                </span>
              </div>
              <div className="text-xs font-semibold text-white">{patchLabel}</div>
              <div className="text-[11px] text-slate-400">
                {db.agents.length} Agents • {db.weapons.length - 1} Guns • {db.maps.length} Maps
              </div>
              <button
                type="button"
                onClick={() => void refreshDatabase(true)}
                disabled={isRefreshing}
                className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-medium text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#ff4655]' : ''}`} />
                {isRefreshing ? 'Syncing API...' : 'Sync Game DB'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void refreshDatabase(true)}
              className="w-full flex items-center justify-center p-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 cursor-pointer"
              title={`Sync Game DB (${patchLabel})`}
            >
              <Database className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-[#ff4655]' : ''}`} />
            </button>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar (Desktop & Mobile Compact Header) */}
        <header className="sticky top-0 z-20 h-14 md:h-16 border-b border-white/10 bg-[#0b0d13]/90 backdrop-blur-xl px-3 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-3">
          {/* Mobile Brand */}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex md:hidden items-center gap-2 shrink-0 cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-[#ff4655]/15 border border-[#ff4655]/50 flex items-center justify-center shrink-0">
              <Crosshair className="w-4 h-4 text-[#ff4655]" />
            </div>
            <div className="text-left leading-none hidden min-[360px]:block">
              <div className="font-display font-bold text-sm tracking-wider text-white">TACTICAL LAB</div>
              <div className="text-[9px] font-mono-tactical text-[#ff4655] uppercase">{patchLabel}</div>
            </div>
          </button>

          {/* Search trigger */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex-1 min-w-0 max-w-md flex items-center gap-2 px-2.5 sm:px-3.5 py-2 rounded-lg bg-[#121621] border border-white/10 hover:border-[#ff4655]/40 text-xs sm:text-sm text-slate-400 transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4 text-[#ff4655] shrink-0" />
            <span className="truncate">Search agents, guns, maps...</span>
          </button>

          {/* Right Utilities */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span className={`hidden sm:inline-flex items-center gap-1.5 text-[11px] font-mono-tactical px-2.5 py-1 rounded-full border ${sourceColor}`}>
              <span className="w-1.5 h-1.5 rounded-full bg-current" />
              {patchLabel}
            </span>
            <button
              type="button"
              onClick={() => void refreshDatabase(true)}
              disabled={isRefreshing}
              className="md:hidden p-2 rounded-lg bg-white/5 border border-white/10 text-slate-300"
              aria-label="Sync Game Database"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-[#ff4655]' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer"
              aria-label="Open Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8 pb-24 md:pb-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#0b0d13]/95 backdrop-blur-xl border-t border-white/10 px-1 pt-1.5 pb-safe grid grid-cols-5"
        aria-label="Mobile Bottom Navigation"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const active = item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to)
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={`flex flex-col items-center justify-center py-1.5 rounded-lg transition-colors ${
                active ? 'text-[#ff4655]' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium mt-0.5">{item.shortLabel}</span>
            </NavLink>
          )
        })}
      </nav>

      {/* Global Search Modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-xl bg-[#10131a] border border-white/15 shadow-2xl overflow-hidden">
            <div className="flex items-center gap-3 px-4 py-3 border-b border-white/10">
              <Search className="w-4 h-4 text-[#ff4655]" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type an agent (Hush, Sova), weapon (Vandal), or map (Haven)..."
                className="flex-1 bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
                aria-label="Close search"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto p-4 space-y-4">
              {!query.trim() ? (
                <div className="text-xs text-slate-400 space-y-2">
                  <p className="uppercase font-mono-tactical tracking-wider text-slate-500">Quick Jumps</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleJump('/roulette')}
                      className="p-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-left text-slate-200 cursor-pointer"
                    >
                      Random Round Roulette
                    </button>
                    <button
                      type="button"
                      onClick={() => handleJump('/lab?tab=academy')}
                      className="p-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-left text-slate-200 cursor-pointer"
                    >
                      Agent Academy ({db.agents.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => handleJump('/lab?tab=lineups')}
                      className="p-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-left text-slate-200 cursor-pointer"
                    >
                      Tactical Lineup Library
                    </button>
                    <button
                      type="button"
                      onClick={() => handleJump('/lab?tab=weapons')}
                      className="p-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-left text-slate-200 cursor-pointer"
                    >
                      Weapon Lab ({db.weapons.length - 1})
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {searchResults.agents.length > 0 && (
                    <div>
                      <div className="text-[10px] font-mono-tactical uppercase tracking-wider text-slate-400 mb-2">Agents</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {searchResults.agents.map((ag) => (
                          <button
                            key={ag.uuid}
                            type="button"
                            onClick={() => handleJump(`/lab?tab=academy&agent=${encodeURIComponent(ag.displayName)}`)}
                            className="flex items-center gap-3 p-2 rounded-lg bg-white/5 hover:bg-[#ff4655]/15 border border-white/5 text-left cursor-pointer"
                          >
                            <SafeImage src={ag.displayIcon} alt={ag.displayName} className="w-9 h-9 rounded-md object-cover" />
                            <div>
                              <div className="text-sm font-semibold text-white">{ag.displayName}</div>
                              <div className="text-[11px] text-slate-400">{ag.role.displayName}</div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {searchResults.weapons.length > 0 && (
                    <div>
                      <div className="text-[10px] font-mono-tactical uppercase tracking-wider text-slate-400 mb-2">Weapons</div>
                      <div className="space-y-1.5">
                        {searchResults.weapons.map((wp) => (
                          <button
                            key={wp.uuid}
                            type="button"
                            onClick={() => handleJump(`/lab?tab=weapons&weapon=${encodeURIComponent(wp.displayName)}`)}
                            className="w-full flex items-center justify-between p-2 rounded-lg bg-white/5 hover:bg-[#ff4655]/15 text-left cursor-pointer"
                          >
                            <div className="flex items-center gap-3">
                              <SafeImage src={wp.displayIcon} alt={wp.displayName} className="w-14 h-6 object-contain" />
                              <span className="text-sm font-medium text-white">{wp.displayName}</span>
                            </div>
                            <span className="text-xs font-mono-tactical text-[#ff4655]">{wp.cost} CR</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {searchResults.maps.length > 0 && (
                    <div>
                      <div className="text-[10px] font-mono-tactical uppercase tracking-wider text-slate-400 mb-2">Maps</div>
                      <div className="space-y-1.5">
                        {searchResults.maps.map((mp) => (
                          <button
                            key={mp.uuid}
                            type="button"
                            onClick={() => handleJump(`/lab?tab=maps&map=${encodeURIComponent(mp.displayName)}`)}
                            className="w-full flex items-center justify-between p-2 rounded-lg bg-white/5 hover:bg-[#ff4655]/15 text-left cursor-pointer"
                          >
                            <span className="text-sm font-medium text-white">{mp.displayName}</span>
                            <span className="text-xs font-mono-tactical text-slate-400">{mp.validSites.join('/')} Sites</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {searchResults.agents.length === 0 &&
                    searchResults.weapons.length === 0 &&
                    searchResults.maps.length === 0 && (
                      <p className="text-sm text-slate-400 text-center py-6">No matching agents, weapons, or maps found.</p>
                    )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl bg-[#10131a] border border-white/15 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-[#141923]">
              <div className="flex items-center gap-2">
                <Settings className="w-4 h-4 text-[#ff4655]" />
                <h3 className="font-display text-lg font-bold uppercase text-white">Platform Settings</h3>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
                aria-label="Close settings"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-sm">
              <div className="rounded-lg bg-[#0a0d12] border border-white/10 p-3.5 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Database Version</span>
                  <span className="font-mono-tactical text-white">{db.version.version}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Source Mode</span>
                  <span className="font-mono-tactical uppercase text-emerald-400">{db.source}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Last Updated</span>
                  <span className="font-mono-tactical text-slate-300">
                    {new Date(db.lastUpdatedAt).toLocaleString()}
                  </span>
                </div>
              </div>

              <label className="flex items-center justify-between gap-3 p-3 rounded-lg bg-white/5 border border-white/10 cursor-pointer">
                <div>
                  <div className="font-medium text-white">Auto-Refresh Game Database</div>
                  <div className="text-xs text-slate-400">Periodically check valorant-api.com for new agents/patches</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.autoRefreshDb}
                  onChange={(e) => setSettings({ autoRefreshDb: e.target.checked })}
                  className="accent-[#ff4655] w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between gap-3 p-3 rounded-lg bg-white/5 border border-white/10 cursor-pointer">
                <div>
                  <div className="font-medium text-white">Reduce Motion</div>
                  <div className="text-xs text-slate-400">Minimize roulette spin animations</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.reduceMotion}
                  onChange={(e) => setSettings({ reduceMotion: e.target.checked })}
                  className="accent-[#ff4655] w-4 h-4"
                />
              </label>

              <button
                type="button"
                onClick={() => void refreshDatabase(true)}
                disabled={isRefreshing}
                className="w-full py-2.5 rounded-lg bg-[#ff4655] hover:bg-[#e13b49] text-white font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                {isRefreshing ? 'Refreshing...' : 'Force Manual Database Refresh'}
              </button>

              <p className="text-[11px] text-slate-500 leading-relaxed">
                TACTICAL LOADOUT LAB uses virtual credits only — zero real-money wagers. Game assets & data are fetched from the public unofficial valorant-api.com service; Riot Games owns all VALORANT IP.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
