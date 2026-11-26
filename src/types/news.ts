export type NewsCategory =
  | 'All'
  | 'Latest Official News'
  | 'Patch Notes'
  | 'New Agents'
  | 'Agent Buffs and Nerfs'
  | 'Weapon Changes'
  | 'Map Updates'
  | 'Bugs and Fixes'
  | 'Known Issues'
  | 'Leaks'
  | 'Esports News'
  | 'Competitive Updates'

export interface NewsArticle {
  id: string
  title: string
  category: Exclude<NewsCategory, 'All'>
  date: string
  summary: string
  sourceName: string
  sourceUrl: string
  imageUrl: string
  isOfficial: boolean
  isUnconfirmedLeak?: boolean
  tags: string[]
}
