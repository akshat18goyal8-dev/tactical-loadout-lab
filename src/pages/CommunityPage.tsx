import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  Ban,
  Database,
  Flag,
  Lock,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react'
import { TacticalCard } from '../components/layout/TacticalCard'
import { useGameData } from '../context/GameDataContext'
import { useToast } from '../context/ToastContext'
import {
  createPrivateRoom,
  ensureAnonymousSession,
  fetchChatRooms,
  fetchRemoteProfiles,
  fetchRoomMessages,
  getBlockedUserIds,
  getLocalProfile,
  isSupabaseConfigured,
  markMessageSent,
  saveLocalProfile,
  saveLocalReport,
  sendRemoteMessage,
  submitRemoteReport,
  supabase,
  toggleBlockUser,
  upsertRemoteProfile,
  validateChatMessage,
} from '../services/supabaseClient'
import type {
  ChatMessage,
  ChatRoom,
  PlayerProfile,
  PlayStyleOption,
  RankOption,
  RegionOption,
  SquadSizeOption,
} from '../types/community'

type CommunityTab = 'chat' | 'teammates' | 'profile' | 'safety'

const REGIONS: RegionOption[] = ['NA', 'EU', 'AP', 'KR', 'LATAM', 'BR']
const RANKS: RankOption[] = [
  'Unranked',
  'Iron',
  'Bronze',
  'Silver',
  'Gold',
  'Platinum',
  'Diamond',
  'Ascendant',
  'Immortal',
  'Radiant',
]
const PLAY_STYLES: PlayStyleOption[] = [
  'Aggressive Entry',
  'Tactical IGL',
  'Support / Flex',
  'Site Anchor',
  'Chill / Casual',
]
const SQUAD_SIZES: SquadSizeOption[] = ['Solo', 'Duo', 'Trio', 'Five-Stack']

export function CommunityPage() {
  const { db } = useGameData()
  const { pushToast } = useToast()

  const [activeTab, setActiveTab] = useState<CommunityTab>('chat')
  const [profile, setProfile] = useState<PlayerProfile>(() => getLocalProfile())
  const [userId, setUserId] = useState<string | null>(null)
  const [authError, setAuthError] = useState<string | null>(null)

  const [rooms, setRooms] = useState<ChatRoom[]>([])
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [messageInput, setMessageInput] = useState('')
  const [newRoomName, setNewRoomName] = useState('')
  const [privateJoinSlug, setPrivateJoinSlug] = useState('')

  const [remoteProfiles, setRemoteProfiles] = useState<PlayerProfile[]>([])
  const [blockedIds, setBlockedIds] = useState<string[]>(() => getBlockedUserIds())

  // Find Teammates filters
  const [filterSquad, setFilterSquad] = useState<'All' | SquadSizeOption>('All')
  const [filterRegion, setFilterRegion] = useState<'All' | RegionOption>('All')
  const [filterRank, setFilterRank] = useState<'All' | RankOption>('All')
  const [filterAgent, setFilterAgent] = useState('All')
  const [filterStyle, setFilterStyle] = useState<'All' | PlayStyleOption>('All')
  const [filterLang, setFilterLang] = useState('')

  // Report modal state
  const [reportTarget, setReportTarget] = useState<{ id: string; name: string } | null>(null)
  const [reportReason, setReportReason] = useState('Harassment or Toxic Behavior')
  const [reportDetails, setReportDetails] = useState('')

  // Connect to Supabase if configured
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return

    let cancelled = false
    const init = async () => {
      try {
        const uid = await ensureAnonymousSession()
        if (cancelled) return
        setUserId(uid)
        const [rmList, profList] = await Promise.all([fetchChatRooms(), fetchRemoteProfiles()])
        if (cancelled) return
        setRooms(rmList)
        if (rmList.length > 0) setActiveRoomId((prev) => prev || rmList[0].id)
        setRemoteProfiles(profList)
      } catch (err) {
        if (!cancelled) {
          setAuthError(err instanceof Error ? err.message : 'Unable to connect to Supabase Realtime.')
        }
      }
    }
    void init()
    return () => {
      cancelled = true
    }
  }, [])

  // Subscribe to active chatroom messages
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !activeRoomId) return

    let active = true
    void fetchRoomMessages(activeRoomId)
      .then((list) => {
        if (active) setMessages(list)
      })
      .catch(() => {
        // handled quietly
      })

    const channel = supabase
      .channel(`room-${activeRoomId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `room_id=eq.${activeRoomId}` },
        (payload) => {
          const row = payload.new as {
            id: string
            room_id: string
            sender_id: string
            sender_name: string
            sender_riot_id?: string
            sender_region?: string
            sender_rank?: string
            content: string
            created_at: string
          }
          setMessages((prev) => [
            ...prev,
            {
              id: row.id,
              roomId: row.room_id,
              senderId: row.sender_id,
              senderName: row.sender_name,
              senderRiotId: row.sender_riot_id,
              senderRegion: row.sender_region,
              senderRank: row.sender_rank,
              content: row.content,
              createdAt: row.created_at,
            },
          ])
        },
      )
      .subscribe()

    return () => {
      active = false
      void supabase?.removeChannel(channel)
    }
  }, [activeRoomId])

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (profile.displayName.trim().length < 2) {
      pushToast('Display name must be at least 2 characters.', 'warning')
      return
    }
    const saved = saveLocalProfile(profile)
    setProfile(saved)
    if (isSupabaseConfigured && userId) {
      try {
        await upsertRemoteProfile(userId, saved)
        const updated = await fetchRemoteProfiles()
        setRemoteProfiles(updated)
        pushToast('Player profile saved and published to Squad Directory', 'success')
        return
      } catch (err) {
        pushToast(err instanceof Error ? err.message : 'Saved locally; remote sync failed.', 'warning')
        return
      }
    }
    pushToast('Player profile saved locally on this browser', 'success')
  }

  const handleSendMessage = async (textToSend?: string) => {
    const raw = textToSend ?? messageInput
    const check = validateChatMessage(raw)
    if (!check.ok) {
      pushToast(check.error, 'warning')
      return
    }
    if (!isSupabaseConfigured || !userId || !activeRoomId) {
      pushToast('Supabase Realtime is not configured yet.', 'warning')
      return
    }
    try {
      await sendRemoteMessage({
        roomId: activeRoomId,
        senderId: userId,
        profile,
        content: check.sanitized,
      })
      markMessageSent(check.sanitized)
      if (!textToSend) setMessageInput('')
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Failed to send message', 'warning')
    }
  }

  const handleShareRiotId = () => {
    if (!profile.riotId.trim()) {
      pushToast('Add your optional Riot ID in "My Player Profile" first.', 'warning')
      return
    }
    const idTag = `${profile.riotId}${profile.tagline ? `#${profile.tagline}` : ''}`
    void handleSendMessage(
      `[SQUAD CARD] ${profile.displayName} • Riot ID: ${idTag} • ${profile.region} • ${profile.rank} • Looking for ${profile.preferredSquadSize}`,
    )
  }

  const handleCreatePrivateRoom = async () => {
    if (!isSupabaseConfigured || !userId || !newRoomName.trim()) return
    const slug = `${newRoomName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Math.random().toString(36).slice(2, 6)}`
    try {
      const room = await createPrivateRoom(newRoomName, slug, userId)
      setRooms((prev) => [...prev, room])
      setActiveRoomId(room.id)
      setNewRoomName('')
      pushToast(`Private room created! Share code: ${room.slug}`, 'success')
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Could not create private room', 'warning')
    }
  }

  const handleJoinByCode = () => {
    const match = rooms.find((r) => r.slug.toLowerCase() === privateJoinSlug.trim().toLowerCase())
    if (match) {
      setActiveRoomId(match.id)
      setPrivateJoinSlug('')
      pushToast(`Joined room: ${match.name}`, 'success')
    } else {
      pushToast('No room matched that invite slug.', 'warning')
    }
  }

  const handleBlock = (targetId: string, targetName: string) => {
    const next = toggleBlockUser(targetId)
    setBlockedIds(next)
    pushToast(next.includes(targetId) ? `Blocked ${targetName}` : `Unblocked ${targetName}`, 'info')
  }

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!reportTarget) return
    saveLocalReport({
      reportedUserId: reportTarget.id,
      reportedUserName: reportTarget.name,
      reason: reportReason,
    })
    if (isSupabaseConfigured && userId) {
      try {
        await submitRemoteReport({
          reporterId: userId,
          reportedUserId: reportTarget.id,
          reportedUserName: reportTarget.name,
          reason: reportReason,
          details: reportDetails,
        })
      } catch {
        // local safety audit recorded
      }
    }
    pushToast(`Submitted moderation report against ${reportTarget.name}`, 'success')
    setReportTarget(null)
    setReportDetails('')
  }

  const visibleMessages = useMemo(
    () => messages.filter((m) => !blockedIds.includes(m.senderId)),
    [messages, blockedIds],
  )

  const filteredTeammates = useMemo(() => {
    return remoteProfiles.filter((p) => {
      if (blockedIds.includes(p.id)) return false
      if (!p.lookingForTeam) return false
      if (filterSquad !== 'All' && p.preferredSquadSize !== filterSquad) return false
      if (filterRegion !== 'All' && p.region !== filterRegion) return false
      if (filterRank !== 'All' && p.rank !== filterRank) return false
      if (filterAgent !== 'All' && !p.favouriteAgents.includes(filterAgent)) return false
      if (filterStyle !== 'All' && p.playStyle !== filterStyle) return false
      if (filterLang.trim() && !p.language.toLowerCase().includes(filterLang.toLowerCase())) return false
      return true
    })
  }, [remoteProfiles, blockedIds, filterSquad, filterRegion, filterRank, filterAgent, filterStyle, filterLang])

  const UnconfiguredNotice = () => (
    <TacticalCard accent="amber" className="p-6 space-y-4">
      <div className="flex items-start gap-3">
        <Database className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-1.5">
          <h3 className="font-display text-xl font-bold uppercase text-white">
            Supabase Real-Time Community Not Configured
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            This public deployment does not have <code className="text-amber-300">VITE_SUPABASE_URL</code> and{' '}
            <code className="text-amber-300">VITE_SUPABASE_ANON_KEY</code> configured yet. Rather than showing fake chat messages or bot teammates, live chat and teammate discovery stay offline until connected to your Supabase project.
          </p>
        </div>
      </div>

      <div className="rounded-xl bg-black/50 border border-white/10 p-4 space-y-2 text-xs text-slate-300">
        <div className="font-mono-tactical uppercase text-cyan-300">Quick Setup Checklist</div>
        <p>1. Create a free project at supabase.com and enable <strong>Anonymous Sign-Ins</strong> under Authentication → Providers.</p>
        <p>2. Run the SQL schema located at <code className="text-white">supabase/schema.sql</code> in the Supabase SQL Editor (creates tables, RLS, and Realtime).</p>
        <p>3. Add <code className="text-white">VITE_SUPABASE_URL</code> and <code className="text-white">VITE_SUPABASE_ANON_KEY</code> to your GitHub Repository Secrets / <code className="text-white">.env</code> and redeploy.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className="px-4 py-2 rounded-lg bg-[#ff4655] hover:bg-[#e13b49] text-white text-xs font-bold uppercase cursor-pointer"
        >
          Configure Local Player Card
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('safety')}
          className="px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-slate-200 text-xs font-semibold uppercase cursor-pointer"
        >
          Inspect Safety Controls
        </button>
      </div>
    </TacticalCard>
  )

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-mono-tactical uppercase tracking-widest text-emerald-400">
            <Users className="w-3.5 h-3.5" />
            Section 04 • Multiplayer Squad Hub
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase text-white mt-0.5">
            Community
          </h1>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-xs">
          <ShieldCheck className={`w-4 h-4 ${isSupabaseConfigured ? 'text-emerald-400' : 'text-amber-400'}`} />
          <span>
            {isSupabaseConfigured
              ? userId
                ? 'Supabase Realtime Connected (Anonymous Session)'
                : 'Connecting to Supabase...'
              : 'Local Mode (Supabase Env Vars Unset)'}
          </span>
        </div>
      </div>

      {authError && (
        <TacticalCard accent="amber" className="p-4 text-xs text-amber-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Supabase connection error: {authError}</span>
        </TacticalCard>
      )}

      {/* Sub-navigation */}
      <div className="flex md:flex-wrap gap-1.5 overflow-x-auto md:overflow-visible no-scrollbar pb-1 border-b border-white/10">
        {[
          { id: 'chat', label: 'Chatrooms', icon: MessageSquare },
          { id: 'teammates', label: 'Find Teammates', icon: Users },
          { id: 'profile', label: 'My Player Profile', icon: UserCheck },
          { id: 'safety', label: 'Safety & Moderation', icon: ShieldCheck },
        ].map((t) => {
          const Icon = t.icon
          const active = activeTab === t.id
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as CommunityTab)}
              className={`shrink-0 inline-flex items-center gap-2 px-3.5 py-2.5 rounded-t-lg text-xs font-semibold uppercase border-b-2 cursor-pointer ${
                active
                  ? 'border-emerald-400 bg-emerald-500/10 text-white'
                  : 'border-transparent text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${active ? 'text-emerald-400' : ''}`} />
              {t.label}
            </button>
          )
        })}
      </div>

      {/* CHATROOMS TAB */}
      {activeTab === 'chat' &&
        (!isSupabaseConfigured ? (
          <UnconfiguredNotice />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Rooms List */}
            <TacticalCard className="lg:col-span-4 p-4 space-y-4">
              <div className="text-xs font-mono-tactical uppercase text-slate-400">Chat Channels</div>
              <div className="space-y-1.5">
                {rooms
                  .filter((r) => !r.isPrivate || r.id === activeRoomId)
                  .map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setActiveRoomId(r.id)}
                      className={`w-full text-left p-3 rounded-lg border cursor-pointer ${
                        activeRoomId === r.id
                          ? 'bg-[#ff4655]/15 border-[#ff4655] text-white'
                          : 'bg-black/40 border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm flex items-center gap-1.5">
                          {r.isPrivate && <Lock className="w-3.5 h-3.5 text-amber-300" />}
                          #{r.name}
                        </span>
                        <span className="text-[10px] font-mono-tactical uppercase text-slate-400">{r.roomType}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">{r.description}</p>
                    </button>
                  ))}
              </div>

              {/* Private Room Creation / Join */}
              <div className="pt-3 border-t border-white/10 space-y-2.5 text-xs">
                <div className="font-mono-tactical uppercase text-slate-400">Private Squad Rooms</div>
                <div className="flex gap-2">
                  <input
                    value={newRoomName}
                    onChange={(e) => setNewRoomName(e.target.value)}
                    placeholder="New private room name..."
                    className="flex-1 rounded bg-[#090b10] border border-white/15 px-2.5 py-2 text-white"
                  />
                  <button
                    type="button"
                    onClick={() => void handleCreatePrivateRoom()}
                    className="px-3 py-2 rounded bg-white/10 hover:bg-white/15 text-white cursor-pointer"
                    aria-label="Create private room"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    value={privateJoinSlug}
                    onChange={(e) => setPrivateJoinSlug(e.target.value)}
                    placeholder="Join by invite code..."
                    className="flex-1 rounded bg-[#090b10] border border-white/15 px-2.5 py-2 text-white"
                  />
                  <button
                    type="button"
                    onClick={handleJoinByCode}
                    className="px-3 py-2 rounded bg-cyan-500/20 border border-cyan-400/35 text-cyan-200 cursor-pointer"
                  >
                    Join
                  </button>
                </div>
              </div>
            </TacticalCard>

            {/* Chat Feed */}
            <TacticalCard className="lg:col-span-8 p-4 flex flex-col h-[560px]">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
                <div>
                  <div className="font-display text-lg font-bold uppercase text-white">
                    #{rooms.find((r) => r.id === activeRoomId)?.name || 'Channel'}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Active as <strong className="text-white">{profile.displayName}</strong> ({profile.region})
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleShareRiotId}
                  className="px-3 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 text-xs font-semibold cursor-pointer"
                >
                  Share Riot ID Card
                </button>
              </div>

              <div className="flex-1 overflow-y-auto py-3 space-y-2.5">
                {visibleMessages.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-12">
                    No messages in this room yet. Say hello or share your LFT squad card!
                  </p>
                ) : (
                  visibleMessages.map((msg) => (
                    <div key={msg.id} className="rounded-lg bg-black/40 border border-white/10 p-3 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap text-xs">
                          <span className="font-bold text-white">{msg.senderName}</span>
                          {msg.senderRiotId && (
                            <span className="font-mono-tactical text-[10px] text-cyan-300">{msg.senderRiotId}</span>
                          )}
                          {msg.senderRegion && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-slate-300">
                              {msg.senderRegion} • {msg.senderRank}
                            </span>
                          )}
                        </div>
                        {msg.senderId !== userId && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleBlock(msg.senderId, msg.senderName)}
                              className="p-1 text-slate-400 hover:text-amber-300 cursor-pointer"
                              title="Block User"
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setReportTarget({ id: msg.senderId, name: msg.senderName })}
                              className="p-1 text-slate-400 hover:text-red-400 cursor-pointer"
                              title="Report User"
                            >
                              <Flag className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                      <p className="text-sm text-slate-200 break-words">{msg.content}</p>
                    </div>
                  ))
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  void handleSendMessage()
                }}
                className="pt-3 border-t border-white/10 flex gap-2"
              >
                <input
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  maxLength={400}
                  placeholder="Type a message (max 400 chars, anti-spam protected)..."
                  className="flex-1 rounded-lg bg-[#090b10] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:border-[#ff4655] focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-lg bg-[#ff4655] hover:bg-[#e13b49] text-white font-semibold text-xs uppercase inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  Send
                </button>
              </form>
            </TacticalCard>
          </div>
        ))}

      {/* FIND TEAMMATES TAB */}
      {activeTab === 'teammates' &&
        (!isSupabaseConfigured ? (
          <UnconfiguredNotice />
        ) : (
          <div className="space-y-4">
            <TacticalCard className="p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
              <select value={filterSquad} onChange={(e) => setFilterSquad(e.target.value as 'All' | SquadSizeOption)} className="rounded bg-[#090b10] border border-white/15 px-2.5 py-2 text-white">
                <option value="All">All Squad Sizes</option>
                {SQUAD_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select value={filterRegion} onChange={(e) => setFilterRegion(e.target.value as 'All' | RegionOption)} className="rounded bg-[#090b10] border border-white/15 px-2.5 py-2 text-white">
                <option value="All">All Regions</option>
                {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
              <select value={filterRank} onChange={(e) => setFilterRank(e.target.value as 'All' | RankOption)} className="rounded bg-[#090b10] border border-white/15 px-2.5 py-2 text-white">
                <option value="All">All Ranks</option>
                {RANKS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
              <select value={filterAgent} onChange={(e) => setFilterAgent(e.target.value)} className="rounded bg-[#090b10] border border-white/15 px-2.5 py-2 text-white">
                <option value="All">Any Preferred Agent</option>
                {db.agents.map((a) => <option key={a.uuid} value={a.displayName}>{a.displayName}</option>)}
              </select>
              <select value={filterStyle} onChange={(e) => setFilterStyle(e.target.value as 'All' | PlayStyleOption)} className="rounded bg-[#090b10] border border-white/15 px-2.5 py-2 text-white">
                <option value="All">Any Play Style</option>
                {PLAY_STYLES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
              <input
                value={filterLang}
                onChange={(e) => setFilterLang(e.target.value)}
                placeholder="Language (e.g. English)"
                className="rounded bg-[#090b10] border border-white/15 px-2.5 py-2 text-white"
              />
            </TacticalCard>

            {filteredTeammates.length === 0 ? (
              <TacticalCard className="p-8 text-center text-sm text-slate-400">
                No active Looking-For-Team profiles match your filters yet. Publish your profile in "My Player Profile" to appear here!
              </TacticalCard>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredTeammates.map((p) => (
                  <TacticalCard key={p.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-display text-xl font-bold text-white">{p.displayName}</div>
                        <div className="text-xs font-mono-tactical text-cyan-300">
                          {p.riotId ? `${p.riotId}#${p.tagline || '000'}` : 'Riot ID Private'}
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[10px] font-mono-tactical uppercase">
                        LFT • {p.preferredSquadSize}
                      </span>
                    </div>
                    <div className="text-xs text-slate-300 flex flex-wrap gap-2">
                      <span className="px-2 py-0.5 rounded bg-white/5">{p.region}</span>
                      <span className="px-2 py-0.5 rounded bg-white/5">{p.rank}</span>
                      <span className="px-2 py-0.5 rounded bg-white/5">{p.playStyle}</span>
                      <span className="px-2 py-0.5 rounded bg-white/5">{p.language}</span>
                    </div>
                    <div className="text-xs text-slate-400">
                      Mains: <strong className="text-white">{p.favouriteAgents.join(', ') || 'Flex'}</strong>
                    </div>
                    {p.id !== userId && (
                      <div className="pt-2 border-t border-white/10 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleBlock(p.id, p.displayName)}
                          className="text-[11px] text-slate-400 hover:text-amber-300 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Ban className="w-3 h-3" /> Block
                        </button>
                        <button
                          type="button"
                          onClick={() => setReportTarget({ id: p.id, name: p.displayName })}
                          className="text-[11px] text-slate-400 hover:text-red-400 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Flag className="w-3 h-3" /> Report
                        </button>
                      </div>
                    )}
                  </TacticalCard>
                ))}
              </div>
            )}
          </div>
        ))}

      {/* PLAYER PROFILE TAB */}
      {activeTab === 'profile' && (
        <TacticalCard className="p-5">
          <form onSubmit={(e) => void handleSaveProfile(e)} className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <h3 className="font-display text-xl font-bold uppercase text-white">Player Profile Card</h3>
                <p className="text-slate-400">
                  Lightweight identity — never enter Riot account passwords or private login credentials.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <label className="space-y-1.5">
                <span className="font-mono-tactical uppercase text-slate-400">Display Name *</span>
                <input
                  value={profile.displayName}
                  onChange={(e) => setProfile({ ...profile, displayName: e.target.value })}
                  maxLength={28}
                  className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2.5 text-sm text-white"
                />
              </label>
              <label className="space-y-1.5">
                <span className="font-mono-tactical uppercase text-slate-400">Optional Riot ID</span>
                <input
                  value={profile.riotId}
                  onChange={(e) => setProfile({ ...profile, riotId: e.target.value })}
                  maxLength={20}
                  placeholder="e.g. TacticalAce"
                  className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2.5 text-sm text-white"
                />
              </label>
              <label className="space-y-1.5">
                <span className="font-mono-tactical uppercase text-slate-400">Optional Tagline</span>
                <input
                  value={profile.tagline}
                  onChange={(e) => setProfile({ ...profile, tagline: e.target.value.replace('#', '') })}
                  maxLength={8}
                  placeholder="e.g. NA1"
                  className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2.5 text-sm text-white"
                />
              </label>

              <label className="space-y-1.5">
                <span className="font-mono-tactical uppercase text-slate-400">Region</span>
                <select
                  value={profile.region}
                  onChange={(e) => setProfile({ ...profile, region: e.target.value as RegionOption })}
                  className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2.5 text-sm text-white"
                >
                  {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="font-mono-tactical uppercase text-slate-400">Optional Rank</span>
                <select
                  value={profile.rank}
                  onChange={(e) => setProfile({ ...profile, rank: e.target.value as RankOption })}
                  className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2.5 text-sm text-white"
                >
                  {RANKS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="font-mono-tactical uppercase text-slate-400">Preferred Squad Size</span>
                <select
                  value={profile.preferredSquadSize}
                  onChange={(e) => setProfile({ ...profile, preferredSquadSize: e.target.value as SquadSizeOption })}
                  className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2.5 text-sm text-white"
                >
                  {SQUAD_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="font-mono-tactical uppercase text-slate-400">Play Style</span>
                <select
                  value={profile.playStyle}
                  onChange={(e) => setProfile({ ...profile, playStyle: e.target.value as PlayStyleOption })}
                  className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2.5 text-sm text-white"
                >
                  {PLAY_STYLES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="font-mono-tactical uppercase text-slate-400">Primary Language</span>
                <input
                  value={profile.language}
                  onChange={(e) => setProfile({ ...profile, language: e.target.value })}
                  maxLength={24}
                  className="w-full rounded-lg bg-[#090b10] border border-white/15 px-3 py-2.5 text-sm text-white"
                />
              </label>

              <div className="flex items-end">
                <label className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#090b10] border border-white/15 cursor-pointer">
                  <span className="text-sm text-white">Looking For Team (LFT)</span>
                  <input
                    type="checkbox"
                    checked={profile.lookingForTeam}
                    onChange={(e) => setProfile({ ...profile, lookingForTeam: e.target.checked })}
                    className="accent-emerald-400 w-4 h-4"
                  />
                </label>
              </div>
            </div>

            <div className="space-y-2">
              <span className="font-mono-tactical uppercase text-slate-400">Favourite Agents (Pick up to 5)</span>
              <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto p-2 rounded-lg bg-black/40 border border-white/10">
                {db.agents.map((ag) => {
                  const selected = profile.favouriteAgents.includes(ag.displayName)
                  return (
                    <button
                      key={ag.uuid}
                      type="button"
                      onClick={() => {
                        const next = selected
                          ? profile.favouriteAgents.filter((n) => n !== ag.displayName)
                          : [...profile.favouriteAgents, ag.displayName].slice(0, 5)
                        setProfile({ ...profile, favouriteAgents: next })
                      }}
                      className={`px-2.5 py-1 rounded text-xs cursor-pointer border ${
                        selected ? 'bg-[#ff4655] border-[#ff4655] text-white' : 'bg-white/5 border-white/10 text-slate-300'
                      }`}
                    >
                      {ag.displayName}
                    </button>
                  )
                })}
              </div>
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-[#ff4655] hover:bg-[#e13b49] text-white font-bold uppercase tracking-wider cursor-pointer"
            >
              Save Player Profile
            </button>
          </form>
        </TacticalCard>
      )}

      {/* SAFETY & MODERATION TAB */}
      {activeTab === 'safety' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <TacticalCard className="p-5 space-y-3">
            <h3 className="font-display text-lg font-bold uppercase text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              Active Safety & Anti-Spam Protections
            </h3>
            <ul className="space-y-2 text-slate-300 leading-relaxed">
              <li>• <strong>No Riot Credentials:</strong> Never requests Riot passwords, OTPs, or Riot OAuth tokens.</li>
              <li>• <strong>Credential Phishing Filter:</strong> Messages asking for passwords or 2FA codes are automatically rejected.</li>
              <li>• <strong>Rate Limiting:</strong> Client cooldown (2.5s) + Supabase PostgreSQL RLS server-side rate enforcement (2s minimum between inserts).</li>
              <li>• <strong>Duplicate & Spam Filter:</strong> Blocks repeated character floods and identical rapid reposts.</li>
              <li>• <strong>Row Level Security (RLS):</strong> Users can only modify their own profile, delete their own messages, and manage their private block/report lists.</li>
            </ul>
          </TacticalCard>

          <TacticalCard className="p-5 space-y-3">
            <h3 className="font-display text-lg font-bold uppercase text-white flex items-center gap-2">
              <Ban className="w-5 h-5 text-amber-400" />
              Blocked Users ({blockedIds.length})
            </h3>
            {blockedIds.length === 0 ? (
              <p className="text-slate-400">You have not blocked any users.</p>
            ) : (
              <div className="space-y-2">
                {blockedIds.map((id) => (
                  <div key={id} className="flex items-center justify-between p-2.5 rounded bg-black/40 border border-white/10">
                    <span className="font-mono-tactical text-slate-300 truncate">{id}</span>
                    <button
                      type="button"
                      onClick={() => handleBlock(id, id)}
                      className="text-xs text-cyan-300 hover:underline cursor-pointer"
                    >
                      Unblock
                    </button>
                  </div>
                ))}
              </div>
            )}
          </TacticalCard>
        </div>
      )}

      {/* REPORT USER MODAL */}
      {reportTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl bg-[#10131a] border border-white/15 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold uppercase text-white">Report {reportTarget.name}</h3>
              <button type="button" onClick={() => setReportTarget(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleReportSubmit(e)} className="space-y-3 text-xs">
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full rounded bg-[#090b10] border border-white/15 px-3 py-2 text-white"
              >
                <option>Harassment or Toxic Behavior</option>
                <option>Spam or Scam Links</option>
                <option>Credential Phishing Attempt</option>
                <option>Inappropriate Display Name</option>
              </select>
              <textarea
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                rows={3}
                placeholder="Optional context..."
                className="w-full rounded bg-[#090b10] border border-white/15 p-2.5 text-white"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-[#ff4655] text-white font-bold uppercase cursor-pointer"
              >
                Submit Report
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
