// ---------- 测评量表 ----------
export interface ScaleOption {
  label: string
  value: number
}

export interface ScaleQuestion {
  id: number
  text: string
}

export type ScaleLevel = 'minimal' | 'mild' | 'moderate' | 'severe'

export interface ScaleResultBand {
  min: number
  max: number
  level: ScaleLevel
  title: string
  summary: string
  suggestion: string
  watch: string // 什么情况下该找专业帮助
}

export interface ScaleDimension {
  key: string
  name: string
  items: number[] // 该维度包含的题号（从 1 开始）
}

export interface Scale {
  id: string
  name: string
  shortName: string
  category: '情绪' | '压力' | '睡眠' | '人际' | '自我'
  description: string
  evidence: string // 信效度说明
  timeframe: string // 题目回顾的时间范围
  prompt: string // 答题引导语
  duration: string
  questions: ScaleQuestion[]
  options: ScaleOption[]
  bands: ScaleResultBand[]
  maxScore: number
  theme: 'amber' | 'moss' | 'mist'
  direction: 'risk' | 'resource' // 分数越高越需要关注 / 分数越高越有资源
  reverseItems?: number[] // 反向计分题号（从 1 开始）
  dimensions: ScaleDimension[] // 结果页按方面拆分
  scaleNote: string // 计分方式与分档依据
}

// ---------- 文章 ----------
export interface Article {
  id: string
  kind: 'article' | 'book'
  title: string
  subtitle?: string
  author?: string
  digest: string
  content?: string[]
  evidence: string // 文献依据
  tags: string[]
  minutes: number // 阅读时长
  mood: string[] // 适配情绪
}

// ---------- 心愿 ----------
export interface Wish {
  id: number
  content: string
  author: string
  authorId: number
  likes: number
  liked: boolean
  createdAt: number
  timeLabel: string
  mine?: boolean
}

// ---------- 聊天 ----------
export interface ChatMessage {
  id: string
  role: 'user' | 'companion'
  content: string
  time: string
}

// ---------- 测评记录 ----------
export interface AssessRecord {
  scaleId: string
  scaleName: string
  score: number
  maxScore: number
  level: ScaleLevel
  levelTitle: string
  date: string
  answers?: number[]
}
