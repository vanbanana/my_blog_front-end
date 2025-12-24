/**
 * 媒体文件 URL 处理工具
 */

const API_URL = import.meta.env.VITE_API_URL || ''

/**
 * 获取完整的媒体文件 URL
 * @param url - 媒体文件路径（可能是相对路径或完整 URL）
 * @returns 完整的媒体文件 URL
 */
export function getMediaUrl(url: string | null | undefined): string {
  if (!url) return ''
  
  // 如果已经是完整 URL，直接返回
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url
  }
  
  // 相对路径，补全域名
  return `${API_URL}${url.startsWith('/') ? '' : '/'}${url}`
}
