import MarkdownIt from 'markdown-it'
import hljs from 'highlight.js'
import 'highlight.js/styles/atom-one-dark.css'

// 创建 markdown-it 实例，配置代码高亮
const md = new MarkdownIt({
  html: true,
  linkify: true,
  typographer: true,
  highlight: (str, lang) => {
    const langLabel = lang || 'code'
    let highlighted = ''
    
    if (lang && hljs.getLanguage(lang)) {
      try {
        highlighted = hljs.highlight(str, { language: lang }).value
      } catch {
        highlighted = md.utils.escapeHtml(str)
      }
    } else {
      highlighted = md.utils.escapeHtml(str)
    }
    
    // 返回简洁的代码块（无复制按钮）
    return `<div class="code-block">
      <div class="code-header">
        <span class="code-lang">${langLabel}</span>
      </div>
      <pre class="hljs"><code>${highlighted}</code></pre>
    </div>`
  },
})

/**
 * 将 Markdown 字符串转换为 HTML
 */
export function renderMarkdown(content: string): string {
  if (!content) return ''
  return md.render(content)
}
