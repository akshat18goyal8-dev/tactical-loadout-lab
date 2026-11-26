import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { ChatMessage, ChatRoom, PlayerProfile } from '../types/community'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL?.trim() || ''
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || ''

export const isSupabaseConfigured = Boolean(
  SUPABASE_URL &&
    SUPABASE_ANON_KEY &&
    SUPABASE_URL.startsWith('https://') &&
    !SUPABASE_URL.includes('YOUR_PROJECT'),
)

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null

const LOCAL_PROFILE_KEY = 'tll_local_player_profile_v1'
const LOCAL_BLOCKS_KEY = 'tll_blocked_users_v1'
const LOCAL_REPORTS_KEY = 'tll_local_reports_v1'

export function getLocalProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(LOCAL_PROFILE_KEY)
    if (raw) return JSON.parse(raw) as PlayerProfile
  } catch {
    // ignore
  }
  return {
    id: `local-${Math.random().toString(36).slice(2, 10)}`,
    displayName: 'TacticalAgent',
    riotId: '',
    tagline: '',
    region: 'NA',
    rank: 'Unranked',
    favouriteAgents: ['Jett', 'Omen'],
    lookingForTeam: true,
    preferredSquadSize: 'Duo',
    playStyle: 'Support / Flex',
    language: 'English',
    updatedAt: new Date().toISOString(),
  }
}

export function saveLocalProfile(profile: PlayerProfile): PlayerProfile {
  const next = { ...profile, updatedAt: new Date().toISOString() }
  try {
    localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(next))
  } catch {
    // ignore
  }
  return next
}

export function getBlockedUserIds(): string[] {
  try {
    const raw = localStorage.getItem(LOCAL_BLOCKS_KEY)
    return raw ? (JSON.parse(raw) as string[]) : []
  } catch {
    return []
  }
}

export function toggleBlockUser(userId: string): string[] {
  const current = getBlockedUserIds()
  const next = current.includes(userId) ? current.filter((id) => id !== userId) : [...current, userId]
  try {
    localStorage.setItem(LOCAL_BLOCKS_KEY, JSON.stringify(next))
  } catch {
    // ignore
  }
  return next
}

export function saveLocalReport(report: { reportedUserId: string; reportedUserName: string; reason: string }) {
  try {
    const raw = localStorage.getItem(LOCAL_REPORTS_KEY)
    const list = raw ? (JSON.parse(raw) as unknown[]) : []
    list.unshift({ ...report, createdAt: new Date().toISOString() })
    localStorage.setItem(LOCAL_REPORTS_KEY, JSON.stringify(list.slice(0, 30)))
  } catch {
    // ignore
  }
}

// Message validation, credential protection & rate limiting
let lastSentTimestamp = 0
let lastSentContent = ''

const BANNED_CREDENTIAL_REGEX = /(password|passcode|login\s*info|riot\s*password|send\s*otp|2fa\s*code)/i
const EXCESSIVE_CAPS_OR_SPAM_REGEX = /(.)\1{9,}/

export function validateChatMessage(rawText: string): { ok: true; sanitized: string } | { ok: false; error: string } {
  const trimmed = rawText.trim()
  if (!trimmed) {
    return { ok: false, error: 'Message cannot be empty.' }
  }
  if (trimmed.length > 400) {
    return { ok: false, error: 'Message exceeds 400 character limit.' }
  }
  if (BANNED_CREDENTIAL_REGEX.test(trimmed)) {
    return { ok: false, error: 'Blocked by safety filter: Never request or share Riot passwords or 2FA codes.' }
  }
  if (EXCESSIVE_CAPS_OR_SPAM_REGEX.test(trimmed)) {
    return { ok: false, error: 'Blocked by anti-spam filter: Repeated character spam detected.' }
  }
  const now = Date.now()
  if (now - lastSentTimestamp < 2500) {
    return { ok: false, error: 'Rate limit active: Please wait 2.5 seconds between messages.' }
  }
  if (trimmed.toLowerCase() === lastSentContent.toLowerCase() && now - lastSentTimestamp < 15000) {
    return { ok: false, error: 'Duplicate spam protection: Please avoid repeating identical messages.' }
  }
  return { ok: true, sanitized: trimmed }
}

export function markMessageSent(content: string) {
  lastSentTimestamp = Date.now()
  lastSentContent = content
}

export async function ensureAnonymousSession(): Promise<string | null> {
  if (!supabase) return null
  const { data: sessionData } = await supabase.auth.getSession()
  if (sessionData.session?.user?.id) {
    return sessionData.session.user.id
  }
  const { data, error } = await supabase.auth.signInAnonymously()
  if (error) throw error
  return data.user?.id ?? null
}

export async function upsertRemoteProfile(userId: string, profile: PlayerProfile): Promise<void> {
  if (!supabase) return
  const { error } = await supabase.from('profiles').upsert({
    id: userId,
    display_name: profile.displayName,
    riot_id: profile.riotId,
    tagline: profile.tagline,
    region: profile.region,
    rank: profile.rank,
    favourite_agents: profile.favouriteAgents,
    looking_for_team: profile.lookingForTeam,
    preferred_squad_size: profile.preferredSquadSize,
    play_style: profile.playStyle,
    language: profile.language,
    updated_at: new Date().toISOString(),
  })
  if (error) throw error
}

export async function fetchRemoteProfiles(): Promise<PlayerProfile[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('updated_at', { ascending: false })
    .limit(60)
  if (error) throw error
  return (data || []).map((row) => ({
    id: row.id,
    displayName: row.display_name,
    riotId: row.riot_id || '',
    tagline: row.tagline || '',
    region: row.region,
    rank: row.rank,
    favouriteAgents: row.favourite_agents || [],
    lookingForTeam: Boolean(row.looking_for_team),
    preferredSquadSize: row.preferred_squad_size || 'Duo',
    playStyle: row.play_style || 'Support / Flex',
    language: row.language || 'English',
    updatedAt: row.updated_at,
  }))
}

export async function fetchChatRooms(): Promise<ChatRoom[]> {
  if (!supabase) return []
  const { data, error } = await supabase.from('chat_rooms').select('*').order('created_at', { ascending: true })
  if (error) throw error
  return (data || []).map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    description: r.description,
    isPrivate: Boolean(r.is_private),
    roomType: r.room_type,
  }))
}

export async function createPrivateRoom(name: string, slug: string, userId: string): Promise<ChatRoom> {
  if (!supabase) throw new Error('Supabase not configured')
  const { data, error } = await supabase
    .from('chat_rooms')
    .insert({
      name: name.trim(),
      slug: slug.trim().toLowerCase(),
      description: 'Private tactical squad room',
      room_type: 'private',
      is_private: true,
      created_by: userId,
    })
    .select('*')
    .single()
  if (error) throw error
  return {
    id: data.id,
    name: data.name,
    slug: data.slug,
    description: data.description,
    isPrivate: Boolean(data.is_private),
    roomType: data.room_type,
  }
}

export async function fetchRoomMessages(roomId: string): Promise<ChatMessage[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('chat_messages')
    .select('*')
    .eq('room_id', roomId)
    .order('created_at', { ascending: true })
    .limit(80)
  if (error) throw error
  return (data || []).map((m) => ({
    id: m.id,
    roomId: m.room_id,
    senderId: m.sender_id,
    senderName: m.sender_name,
    senderRiotId: m.sender_riot_id,
    senderRegion: m.sender_region,
    senderRank: m.sender_rank,
    content: m.content,
    createdAt: m.created_at,
  }))
}

export async function sendRemoteMessage(params: {
  roomId: string
  senderId: string
  profile: PlayerProfile
  content: string
}): Promise<void> {
  if (!supabase) throw new Error('Supabase not configured')
  const riotTag = params.profile.riotId
    ? `${params.profile.riotId}${params.profile.tagline ? `#${params.profile.tagline}` : ''}`
    : ''
  const { error } = await supabase.from('chat_messages').insert({
    room_id: params.roomId,
    sender_id: params.senderId,
    sender_name: params.profile.displayName,
    sender_riot_id: riotTag,
    sender_region: params.profile.region,
    sender_rank: params.profile.rank,
    content: params.content,
  })
  if (error) throw error
}

export async function submitRemoteReport(params: {
  reporterId: string
  reportedUserId: string
  reportedUserName: string
  reason: string
  details?: string
}): Promise<void> {
  if (!supabase) return
  const { error } = await supabase.from('user_reports').insert({
    reporter_id: params.reporterId,
    reported_user_id: params.reportedUserId,
    reported_user_name: params.reportedUserName,
    reason: params.reason,
    details: params.details || '',
  })
  if (error) throw error
}
