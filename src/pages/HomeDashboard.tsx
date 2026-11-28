import { motion } from 'framer-motion'
import {
  ArrowRight,
  Cpu,
  Dices,
  FlaskConical,
  Newspaper,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  Zap,
} from 'lucide-react'
import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { RoleBadge, TacticalCard } from '../components/layout/TacticalCard'
import { SafeImage } from '../components/shared/SafeImage'
import { useGameData } from '../context/GameDataContext'
import { NEWS_ARTICLES } from '../data/newsData'

export function HomeDashboard() {
  const navigate = useNavigate()
  const { db, history, favouriteAgents, favouriteWeapons } = useGameData()

  const newAgents = useMemo(() => db.agents.filter((a) => a.isNew), [db.agents])
  const featuredAgent = newAgents[0] ?? db.agents[0]
  const latestNews = NEWS_ARTICLES.slice(0, 3)

  const sections = [
    {
      title: 'Gamble & Roulette',
      subtitle: 'Virtual Credit Challenge Engine',
      desc: 'Solo, Duo, Trio & Balanced 5-Stack team builder (1-1-1-2 presets, lock & swap), AI economy loadouts, Blind Challenges & Ability Lockouts.',
      to: '/roulette',
      icon: Dices,
      accent: 'from-[#ff4655]/25 to-transparent',
      stats: `${history.length} Saved Challenges`,
    },
    {
      title: 'Valorant Lab',
      subtitle: 'Academy, Sentinels, Visual Guides & Synergy',
      desc: 'All 30 agents, Sentinel Setup Academy (including Veto), 5-step annotated lineup guides, Screenshot Annotation Studio, Map Strategies & Weapon Lab.',
      to: '/lab',
      icon: FlaskConical,
      accent: 'from-cyan-500/20 to-transparent',
      stats: `${db.agents.length} Agents • ${db.maps.length} Maps`,
    },
    {
      title: 'Valorant News',
      subtitle: 'Patch Notes & Competitive Intel',
      desc: 'Official Riot announcements, Patch 13.10 highlights, weapon & agent changes, bug fixes, esports, and clearly labeled leaks.',
      to: '/news',
      icon: Newspaper,
      accent: 'from-amber-500/20 to-transparent',
      stats: `${NEWS_ARTICLES.length} Verified Briefs`,
    },
    {
      title: 'Community',
      subtitle: 'Real-Time Squad Finder & Chat',
      desc: 'Find Solo, Duo, Trio, or 5-Stack teammates by region & rank, join tactical chatrooms, and customize your player card.',
      to: '/community',
      icon: Users,
      accent: 'from-emerald-500/20 to-transparent',
      stats: 'Supabase Realtime Ready',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative overflow-hidden rounded-2xl border border-[#ff4655]/30 bg-gradient-to-br from-[#161b26] via-[#0e1118] to-[#08090c] p-6 sm:p-8"
      >
        <div className="absolute -right-24 -top-24 w-72 h-72 rounded-full bg-[#ff4655]/15 blur-3xl pointer-events-none" />
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ff4655]/15 border border-[#ff4655]/40 text-[11px] font-mono-tactical uppercase tracking-widest text-[#ff7380]">
              <Sparkles className="w-3.5 h-3.5" />
              Live Telemetry • {db.version.branch.replace('release-', 'Patch ')} ({db.source.toUpperCase()})
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-wide text-white uppercase leading-none">
              Tactical Loadout <span className="text-[#ff4655]">Lab</span>
            </h1>
            <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
              Your complete VALORANT tactical command platform. Spin squad roulettes with virtual credits, compute budget-accurate AI buys, master every agent and lineup, track live patch intel, and link up with teammates.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate('/roulette')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#ff4655] hover:bg-[#e13b49] text-white font-semibold text-xs sm:text-sm uppercase tracking-wider shadow-lg shadow-[#ff4655]/25 transition-all cursor-pointer"
              >
                <Dices className="w-4 h-4" />
                Launch Roulette Engine
              </button>
              <button
                type="button"
                onClick={() => navigate('/lab?tab=academy')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-xs sm:text-sm uppercase tracking-wider transition-all cursor-pointer"
              >
                <FlaskConical className="w-4 h-4 text-cyan-400" />
                Explore Valorant Lab
              </button>
            </div>
          </div>

          {/* Quick Telemetry Box */}
          <div className="lg:col-span-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-black/40 border border-white/10 p-3.5">
              <div className="text-[10px] font-mono-tactical uppercase text-slate-400">Playable Agents</div>
              <div className="font-display text-2xl font-bold text-white mt-1">{db.agents.length}</div>
              <div className="text-[11px] text-emerald-400 mt-0.5">Synced live</div>
            </div>
            <div className="rounded-xl bg-black/40 border border-white/10 p-3.5">
              <div className="text-[10px] font-mono-tactical uppercase text-slate-400">Standard Maps</div>
              <div className="font-display text-2xl font-bold text-white mt-1">{db.maps.length}</div>
              <div className="text-[11px] text-cyan-300 mt-0.5">Site-validated</div>
            </div>
            <div className="rounded-xl bg-black/40 border border-white/10 p-3.5">
              <div className="text-[10px] font-mono-tactical uppercase text-slate-400">Firearms</div>
              <div className="font-display text-2xl font-bold text-white mt-1">
                {db.weapons.filter((w) => !w.isMelee).length}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">Stats & costs</div>
            </div>
            <div className="rounded-xl bg-black/40 border border-white/10 p-3.5">
              <div className="text-[10px] font-mono-tactical uppercase text-slate-400">Favourites</div>
              <div className="font-display text-2xl font-bold text-white mt-1">
                {favouriteAgents.length + favouriteWeapons.length}
              </div>
              <div className="text-[11px] text-[#ff4655] mt-0.5">Saved locally</div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Four Main Sections Grid */}
      <section aria-label="Main Modules">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-xl font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <Target className="w-5 h-5 text-[#ff4655]" />
            Command Modules
          </h2>
          <span className="text-xs text-slate-400 hidden sm:inline">Shared Central Game Database</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sections.map((sec) => {
            const Icon = sec.icon
            return (
              <TacticalCard
                key={sec.to}
                hoverable
                className="p-5 flex flex-col justify-between overflow-hidden group cursor-pointer"
              >
                <div
                  onClick={() => navigate(sec.to)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && navigate(sec.to)}
                  className="space-y-4 focus:outline-none"
                >
                  <div className={`absolute inset-x-0 top-0 h-20 bg-gradient-to-b ${sec.accent} pointer-events-none`} />
                  <div className="relative flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center group-hover:border-[#ff4655]/50 transition-colors">
                        <Icon className="w-5 h-5 text-[#ff4655]" />
                      </div>
                      <div>
                        <h3 className="font-display text-xl font-bold uppercase text-white group-hover:text-[#ff4655] transition-colors">
                          {sec.title}
                        </h3>
                        <p className="text-xs font-mono-tactical text-slate-400">{sec.subtitle}</p>
                      </div>
                    </div>
                    <ArrowRight className="w-5 h-5 text-slate-500 group-hover:text-white group-hover:translate-x-1 transition-all" />
                  </div>
                  <p className="relative text-sm text-slate-300 leading-relaxed">{sec.desc}</p>
                  <div className="relative flex items-center justify-between pt-2 border-t border-white/10 text-xs">
                    <span className="font-mono-tactical text-slate-400">{sec.stats}</span>
                    <span className="text-[#ff4655] font-semibold uppercase tracking-wider">Open Module →</span>
                  </div>
                </div>
              </TacticalCard>
            )
          })}
        </div>
      </section>

      {/* Spotlight Row: New Agent Learning + Latest News + Quick Tools */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* New Agent Spotlight */}
        {featuredAgent && (
          <TacticalCard accent="crimson" className="lg:col-span-5 p-5 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono-tactical uppercase text-[#ff4655]">
                  <Zap className="w-3.5 h-3.5" />
                  New Agent Learning
                </span>
                <RoleBadge role={featuredAgent.role.displayName} />
              </div>
              <div className="flex items-center gap-4">
                <SafeImage
                  src={featuredAgent.fullPortrait || featuredAgent.displayIcon}
                  alt={featuredAgent.displayName}
                  className="w-24 h-24 rounded-xl bg-black/50 object-cover border border-white/10 shrink-0"
                />
                <div className="space-y-1.5 min-w-0">
                  <h3 className="font-display text-2xl font-bold uppercase text-white">{featuredAgent.displayName}</h3>
                  <p className="text-xs text-slate-300 line-clamp-3">
                    {featuredAgent.releaseNote || featuredAgent.description}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {featuredAgent.abilities
                  .filter((a) => a.slot !== 'Passive')
                  .map((ab) => (
                    <span
                      key={ab.displayName}
                      className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-white/5 border border-white/10 text-[11px] text-slate-200"
                    >
                      {ab.displayIcon && (
                        <img src={ab.displayIcon} alt={ab.displayName} className="w-3.5 h-3.5 object-contain" />
                      )}
                      {ab.displayName}
                    </span>
                  ))}
              </div>
            </div>
            <div className="pt-4 mt-4 border-t border-white/10 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => navigate('/lab?tab=new-agents')}
                className="px-3.5 py-2 rounded-lg bg-[#ff4655] hover:bg-[#e13b49] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
              >
                Study {featuredAgent.displayName}
              </button>
              <button
                type="button"
                onClick={() => navigate('/roulette?tab=ai-loadout')}
                className="px-3.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-xs font-semibold uppercase tracking-wider cursor-pointer inline-flex items-center gap-1.5"
              >
                <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                Build AI Buy
              </button>
            </div>
          </TacticalCard>
        )}

        {/* Latest Intel Feed */}
        <TacticalCard className="lg:col-span-7 p-5 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono-tactical uppercase text-amber-300">Latest Official & Competitive Intel</span>
              <button
                type="button"
                onClick={() => navigate('/news')}
                className="text-xs text-[#ff4655] hover:underline cursor-pointer"
              >
                All Categories →
              </button>
            </div>
            <div className="space-y-2.5">
              {latestNews.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate('/news')}
                  className="w-full text-left p-3 rounded-lg bg-white/[0.03] hover:bg-white/[0.07] border border-white/5 transition-colors flex items-start justify-between gap-3 cursor-pointer"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-mono-tactical uppercase px-1.5 py-0.5 rounded bg-[#ff4655]/15 text-[#ff6b78] border border-[#ff4655]/30">
                        {item.category}
                      </span>
                      <span className="text-[11px] text-slate-500">{item.date}</span>
                    </div>
                    <div className="text-sm font-semibold text-white truncate">{item.title}</div>
                    <p className="text-xs text-slate-400 line-clamp-1">{item.summary}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-500 shrink-0 mt-1" />
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-white/10 flex items-center gap-2 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Virtual credits only — 100% free companion tools with zero real-money gambling or Riot credential requests.</span>
          </div>
        </TacticalCard>
      </section>
    </div>
  )
}
