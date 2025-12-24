/**
 * Blocks 内容渲染器
 * 将 Blocks JSON 格式转换为 HTML
 */

interface BlockChild {
  type: string
  text?: string
  bold?: boolean
  italic?: boolean
  underline?: boolean
  strikethrough?: boolean
  code?: boolean
  url?: string
  children?: BlockChild[]
}

interface Block {
  type: string
  children?: BlockChild[]
  level?: number
  format?: string
  image?: {
    url: string
    alternativeText?: string
  }
  url?: string
}

/**
 * 渲染行内文本和格式
 */
function renderChildren(children: BlockChild[]): string {
  return children
    .map((child) => {
      if (child.type === 'text') {
        let text = escapeHtml(child.text || '')
        if (child.bold) text = `<strong>${text}</strong>`
        if (child.italic) text = `<em>${text}</em>`
        if (child.underline) text = `<u>${text}</u>`
        if (child.strikethrough) text = `<s>${text}</s>`
        if (child.code) text = `<code>${text}</code>`
        return text
      }
      if (child.type === 'link' && child.url) {
        return `<a href="${child.url}" target="_blank" rel="noopener">${renderChildren(child.children || [])}</a>`
      }
      return ''
    })
    .join('')
}

/**
 * 转义 HTML 特殊字符
 */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/**
 * 将 Blocks 转换为 HTML
 */
export function renderBlocks(blocks: Block[]): string {
  if (!blocks || !Array.isArray(blocks)) return ''

  return blocks
    .map((block) => {
      const children = block.children ? renderChildren(block.children) : ''

      switch (block.type) {
        case 'paragraph':
          return `<p>${children}</p>`
        case 'heading':
          const level = block.level || 1
          return `<h${level}>${children}</h${level}>`
        case 'list':
          const tag = block.format === 'ordered' ? 'ol' : 'ul'
          const items = (block.children || [])
            .map((item) => `<li>${renderChildren(item.children || [])}</li>`)
            .join('')
          return `<${tag}>${items}</${tag}>`
        case 'quote':
          return `<blockquote>${children}</blockquote>`
        case 'code':
          return `<pre><code>${children}</code></pre>`
        case 'image':
          if (block.image?.url) {
            return `<img src="${block.image.url}" alt="${block.image.alternativeText || ''}" />`
          }
          return ''
        default:
          return children ? `<p>${children}</p>` : ''
      }
    })
    .join('\n')
}
