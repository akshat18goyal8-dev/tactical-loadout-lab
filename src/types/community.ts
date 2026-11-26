export type RegionOption = 'NA' | 'EU' | 'AP' | 'KR' | 'LATAM' | 'BR'
export type RankOption =
  | 'Unranked'
  | 'Iron'
  | 'Bronze'
  | 'Silver'
  | 'Gold'
  | 'Platinum'
  | 'Diamond'
  | 'Ascendant'
  | 'Immortal'
  | 'Radiant'

export type PlayStyleOption = 'Aggressive Entry' | 'Tactical IGL' | 'Support / Flex' | 'Site Anchor' | 'Chill / Casual'
export type SquadSizeOption = 'Solo' | 'Duo' | 'Trio' | 'Five-Stack'

export interface PlayerProfile {
  id: string
  displayName: string
  riotId: string
  tagline: string
  region: RegionOption
  rank: RankOption
  favouriteAgents: string[]
  lookingForTeam: boolean
  preferredSquadSize: SquadSizeOption
  playStyle: PlayStyleOption
  language: string
  bio?: string
  updatedAt: string
}

export interface ChatRoom {
  id: string
  name: string
  slug: string
  description: string
  isPrivate: boolean
  roomType: 'public' | 'recruitment' | 'private'
}

export interface ChatMessage {
  id: string
  roomId: string
  senderId: string
  senderName: string
  senderRiotId?: string
  senderRegion?: string
  senderRank?: string
  content: string
  createdAt: string
}

export interface UserReport {
  id: string
  reporterId: string
  reportedUserId: string
  reportedUserName: string
  reason: string
  details?: string
  createdAt: string
}
