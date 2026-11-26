import { useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, ExternalLink, Info, Newspaper, RefreshCw, Search } from 'lucide-react'
import { TacticalCard } from '../components/layout/TacticalCard'
import { SafeImage } from '../components/shared/SafeImage'
import { useGameData } from '../context/GameDataContext'
import { NEWS_ARTICLES, NEWS_CATEGORIES, NEWS_LAST_VERIFIED_ISO } from '../data/newsData'
import type { NewsCategory } from '../types/news'

export function ValorantNewsPage() {
  const { db, isRefreshing, refreshError, refreshDatabase } = useGameData()
  const [category, setCategory] = useState<NewsCategory>('All')
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    return NEWS_ARTICLES.filter((a) => {
      if (category !== 'All' && a.category !== category) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        return (
          a.title.toLowerCase().includes(q) ||
          a.summary.toLowerCase().includes(q) ||
          a.tags.some((t) => t.toLowerCase().includes(q))
        )
      }
      return true
    })
  }, [category, search])

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-mono-tactical uppercase tracking-widest text-amber-300">
            <Newspaper className="w-3.5 h-3.5" />
            Section 03 • Verified Intel & Patch Updates
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase text-white mt-0.5">
            Valorant News
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 font-mono-tactical text-slate-300">
            Last Sync: {new Date(db.lastUpdatedAt || NEWS_LAST_VERIFIED_ISO).toLocaleString()}
          </span>
          <button
            type="button"
            onClick={() => void refreshDatabase(true)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#ff4655] hover:bg-[#e13b49] text-white font-semibold cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            Check Live Version
          </button>
        </div>
      </div>

      {/* Honest Source Availability Notice */}
      <TacticalCard className="p-4 flex items-start gap-3 text-xs text-slate-300">
        <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p>
            Official Riot articles link directly to <strong className="text-white">playvalorant.com</strong> and{' '}
            <strong className="text-white">valorantesports.com</strong> (Riot does not expose an open browser-CORS RSS feed for static GitHub Pages apps).
            Live game build verification runs against <code className="text-cyan-300">valorant-api.com/v1/version</code> ({db.version.version}).
          </p>
          {refreshError && (
            <p className="text-amber-300">
              Live version check currently unavailable ({refreshError}); displaying verified local archive.
            </p>
          )}
        </div>
      </TacticalCard>

      {/* Search & Category Pills */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search patch notes, Hush, Champions 2026, Sentinel buffs, Corrode..."
            className="w-full rounded-xl bg-[#10131a] border border-white/15 pl-10 pr-4 py-2.5 text-sm text-white focus:border-[#ff4655] focus:outline-none"
          />
        </div>

        <div className="flex md:flex-wrap gap-1.5 overflow-x-auto md:overflow-visible no-scrollbar pb-1">
          {NEWS_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`shrink-0 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                category === cat
                  ? 'bg-[#ff4655] border-[#ff4655] text-white'
                  : 'bg-[#10131a] border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Articles Grid */}
      {filtered.length === 0 ? (
        <TacticalCard className="p-8 text-center text-sm text-slate-400">
          No verified news entries match your filter. Try selecting "All" or clearing the search box.
        </TacticalCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((art) => (
            <TacticalCard
              key={art.id}
              accent={art.isUnconfirmedLeak ? 'amber' : 'none'}
              hoverable
              className="overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="relative h-44 bg-[#080a0f] overflow-hidden">
                  <SafeImage src={art.imageUrl} alt={art.title} className="w-full h-full object-cover opacity-85" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#10131a] via-black/30 to-transparent" />
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded bg-black/75 border border-white/15 text-[10px] font-mono-tactical uppercase text-white">
                      {art.category}
                    </span>
                    {art.isUnconfirmedLeak ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[10px] font-mono-tactical uppercase">
                        <AlertTriangle className="w-3 h-3" /> Unconfirmed Leak
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[10px] font-mono-tactical uppercase">
                        <CheckCircle2 className="w-3 h-3" /> Official
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-4 space-y-2.5">
                  <div className="text-[11px] font-mono-tactical text-slate-400">{art.date} • {art.sourceName}</div>
                  <h2 className="font-display text-xl font-bold text-white leading-snug">{art.title}</h2>
                  <p className="text-xs text-slate-300 leading-relaxed">{art.summary}</p>
                </div>
              </div>

              <div className="px-4 pb-4 pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1">
                  {art.tags.slice(0, 3).map((tag) => (
                    <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-slate-400">
                      #{tag}
                    </span>
                  ))}
                </div>
                <a
                  href={art.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#ff4655] hover:underline shrink-0"
                >
                  Source <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </TacticalCard>
          ))}
        </div>
      )}
    </div>
  )
}
