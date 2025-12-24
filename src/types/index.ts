// 数据类型定义

export interface Project {
  id: number
  title: string
  description: string
  cover: Media | null
  images: Media[] | null
  demoUrl: string
  repoUrl: string
  tags: string[]
  createdAt: string
}

export interface Article {
  id: number
  title: string
  slug: string
  summary: string
  content: any
  cover: Media | null
  publishedAt: string
  category?: string
  tags?: string[]
}

export interface Bookmark {
  id: number
  name: string
  description: string
  link: string
  icon: Media | null
  category: string
}

export interface Media {
  id: number
  url: string
  originalName: string
  width?: number
  height?: number
  thumbnailUrl?: string
  smallUrl?: string
  mediumUrl?: string
  largeUrl?: string
}
