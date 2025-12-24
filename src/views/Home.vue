<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { api } from '../utils/http'
import PortfolioGrid from '../components/PortfolioGrid.vue'
import ContactModal from '../components/ContactModal.vue'
import type { Project } from '../types'
import avatarImg from '../imgs/头像.jpg'

// ========== 联系对话框 ==========
const showContactModal = ref(false)

// ========== 项目数据 ==========
const projects = ref<Project[]>([])

onMounted(async () => {
  try {
    const res = await api.get<Project[]>('/projects', { populate: '*' })
    projects.value = res.data
  } catch (error) {
    console.error('Failed to fetch projects:', error)
  }
})

// ========== 打字机效果 ==========
const typewriterText = ref('')
const fullText = "我是一个独立游戏开发者，有合作意愿请联系！"
const typewriterIndex = ref(0)

function typeWriter() {
  if (typewriterIndex.value < fullText.length) {
    typewriterText.value += fullText.charAt(typewriterIndex.value)
    typewriterIndex.value++
    setTimeout(typeWriter, 50)
  }
}

// ========== 实时时间 ==========
const currentTime = ref('')
const timeZone = 'Asia/Shanghai' // 修改为你的时区

function updateTime() {
  currentTime.value = new Date().toLocaleTimeString('zh-CN', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

let timeInterval: number

// ========== 技术栈 ==========
const techStack = [
  { name: 'Godot', icon: '' },
  { name: 'Blender', icon: '' },
  { name: '虚幻5', icon: '' },
  { name: '场景美术', icon: '' },
  { name: '计算机图形学', icon: '' },
  { name: '地形编辑', icon: '' },
  { name: '关卡策划', icon: '' },
  { name: 'Unity', icon: '' },
  { name: 'SketchUp', icon: '' },
]

// 复制一份用于无缝滚动
const marqueeItems = computed(() => [...techStack, ...techStack])

// ========== 终端功能 ==========
const terminalInput = ref('')
const terminalOutput = ref<{ text: string; type: 'input' | 'output' | 'error' | 'success' }[]>([])
const terminalBody = ref<HTMLElement | null>(null)

const commands: Record<string, () => string | void> = {
  '/help': () => {
    return `可用命令:
  /adm    - 打开后台管理
  /blog   - 打开博客列表
  /about  - 关于我
  /time   - 显示当前时间
  /clear  - 清空终端
  /matrix - 进入黑客模式
  /hi     - 打个招呼
  /luck   - 今日运势`
  },
  '/adm': () => {
    window.open('/admin', '_blank')
    return '🔐 正在打开后台管理...'
  },
  '/blog': () => {
    window.open('/blog', '_blank')
    return '📝 正在打开博客列表...'
  },
  '/about': () => {
    return `👋 你好！我是一个独立游戏开发者
🎮 热爱游戏开发和3D美术
📍 坐标：广东珠海
💼 技能：Godot / Unity / Blender / UE5`
  },
  '/time': () => {
    return `🕐 当前时间: ${new Date().toLocaleString('zh-CN')}`
  },
  '/clear': () => {
    terminalOutput.value = []
    return undefined
  },
  '/matrix': () => {
    document.body.style.animation = 'matrix-flash 0.5s'
    setTimeout(() => document.body.style.animation = '', 500)
    return '🟢 Wake up, Neo...'
  },
  '/hi': () => {
    const greetings = ['你好！👋', '嗨！很高兴见到你 😊', 'Hello World! 🌍', '欢迎光临！✨']
    return greetings[Math.floor(Math.random() * greetings.length)]
  },
  '/luck': () => {
    const fortunes = [
      '🌟 大吉！今天适合写代码',
      '🍀 中吉！会有意外收获',
      '☀️ 小吉！保持好心情',
      '🌙 平！稳扎稳打',
      '💫 末吉！多喝热水',
    ]
    return fortunes[Math.floor(Math.random() * fortunes.length)]
  },
}

function executeCommand() {
  const cmd = terminalInput.value.trim().toLowerCase()
  if (!cmd) return
  
  // 记录输入
  terminalOutput.value.push({ text: cmd, type: 'input' })
  
  // 执行命令
  if (commands[cmd]) {
    const result = commands[cmd]()
    if (result) {
      result.split('\n').forEach(line => {
        terminalOutput.value.push({ text: line, type: 'output' })
      })
    }
  } else if (cmd === '800213ljk') {
    terminalOutput.value.push({ text: '🔓 密码正确！输入 /help 查看所有命令', type: 'success' })
  } else {
    terminalOutput.value.push({ text: `命令未找到: ${cmd}`, type: 'error' })
  }
  
  terminalInput.value = ''
  
  // 滚动到底部
  setTimeout(() => {
    if (terminalBody.value) {
      terminalBody.value.scrollTop = terminalBody.value.scrollHeight
    }
  }, 10)
}

// ========== 生命周期 ==========
onMounted(() => {
  typeWriter()
  updateTime()
  timeInterval = window.setInterval(updateTime, 1000)
})

onUnmounted(() => {
  clearInterval(timeInterval)
})
</script>

<template>
  <div class="bento-home">
    <!-- Bento Grid 布局 -->
    <div class="bento-grid">
      
      <!-- 1. Profile Hero Cell -->
      <div class="bento-card profile-hero col-span-1 md:col-span-2 row-span-2">
        <div class="noise-bg"></div>
        <div class="profile-content">
          <!-- 头像 -->
          <div class="avatar-wrapper">
            <div class="avatar-glow"></div>
            <div class="avatar">
              <img :src="avatarImg" alt="头像" class="avatar-img" />
            </div>
          </div>
          <!-- 文字 -->
          <div class="profile-text">
            <h1 class="greeting">你好</h1>
            <p class="typewriter">
              {{ typewriterText }}<span class="cursor">|</span>
            </p>
          </div>
        </div>
      </div>

      <!-- 2. Terminal Cell -->
      <div class="bento-card terminal-cell col-span-1 md:col-span-2 row-span-1">
        <div class="terminal-body" ref="terminalBody">
          <div class="terminal-input-line">
            <span class="prompt">❯ </span>
            <input 
              v-model="terminalInput" 
              @keydown.enter="executeCommand"
              type="text" 
              class="terminal-input"
              spellcheck="false"
            />
          </div>
          <div class="terminal-output">
            <div v-for="(line, idx) in terminalOutput" :key="idx" class="terminal-line" :class="line.type">
              <span v-if="line.type === 'input'" class="prompt">❯ </span>
              <span v-html="line.text"></span>
            </div>
          </div>
        </div>
      </div>

      <!-- 3. Tech Stack Marquee -->
      <div class="bento-card tech-marquee col-span-1 row-span-1">
        <h3 class="marquee-title">正在学习</h3>
        <div class="marquee-container">
          <div class="marquee-track">
            <span
              v-for="(tech, index) in marqueeItems"
              :key="index"
              class="tech-name"
            >{{ tech.name }}</span>
          </div>
        </div>
      </div>

      <!-- 4. Links Cell -->
      <div class="bento-card links-cell col-span-1 row-span-1">
        <h3 class="cell-title">Links</h3>
        <div class="links-grid">
          <a href="https://github.com/vanbanana" target="_blank" rel="noopener" class="link-btn github-btn">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
            </svg>
            <span>GitHub</span>
          </a>
          <button class="link-btn contact-btn" @click="showContactModal = true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
              <polyline points="22,6 12,13 2,6"/>
            </svg>
            <span>联系我</span>
          </button>
        </div>
      </div>

      <!-- 5. 3D Showcase -->
      <div class="bento-card showcase-cell col-span-1 md:col-span-4 row-span-2">
        <h3 class="showcase-title">Selected Works</h3>
        <PortfolioGrid v-if="projects.length > 0" :projects="projects" />
        <div v-else class="showcase-empty">
          <p class="text-slate-500">Loading projects...</p>
        </div>
      </div>

    </div>

    <!-- 联系我对话框 -->
    <ContactModal 
      :visible="showContactModal" 
      @close="showContactModal = false" 
    />
  </div>
</template>

<style scoped>
.bento-home {
  padding-bottom: 100px; /* 为底部 Dock 留空间 */
}

/* ========== Bento Grid ========== */
.bento-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}

@media (min-width: 768px) {
  .bento-grid {
    grid-template-columns: repeat(4, 1fr);
  }
}

/* ========== 通用卡片样式 ========== */
.bento-card {
  position: relative;
  background: rgba(255, 255, 255, 0.03);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 24px;
  overflow: hidden;
  transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

.bento-card:hover {
  transform: translateY(-4px) scale(1.01);
  border-color: rgba(255, 255, 255, 0.15);
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
}

/* Grid 占位 */
.col-span-1 { grid-column: span 1; }
.row-span-1 { grid-row: span 1; }
.row-span-2 { grid-row: span 2; }

@media (min-width: 768px) {
  .md\:col-span-2 { grid-column: span 2; }
  .md\:col-span-4 { grid-column: span 4; }
}

/* ========== 1. Profile Hero ========== */
.profile-hero {
  min-height: 320px;
  padding: 32px;
}

.noise-bg {
  position: absolute;
  inset: 0;
  opacity: 0.03;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E");
  pointer-events: none;
}

.profile-content {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 24px;
  height: 100%;
}

@media (min-width: 768px) {
  .profile-content {
    flex-direction: row;
    align-items: center;
  }
}

.avatar-wrapper {
  position: relative;
  flex-shrink: 0;
}

.avatar-glow {
  position: absolute;
  inset: -8px;
  background: radial-gradient(circle, rgba(59, 130, 246, 0.4) 0%, transparent 70%);
  border-radius: 50%;
  animation: breathe 3s ease-in-out infinite;
}

@keyframes breathe {
  0%, 100% { opacity: 0.4; transform: scale(1); }
  50% { opacity: 0.7; transform: scale(1.1); }
}

.avatar {
  width: 100px;
  height: 100px;
  background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px solid rgba(255, 255, 255, 0.1);
  position: relative;
  overflow: hidden;
}

.avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.profile-text {
  flex: 1;
}

.greeting {
  font-size: 1.75rem;
  font-weight: 700;
  color: white;
  margin-bottom: 12px;
}

.typewriter {
  font-size: 0.95rem;
  color: rgba(148, 163, 184, 0.9);
  line-height: 1.6;
}

.cursor {
  animation: blink 1s infinite;
  color: #3b82f6;
}

@keyframes blink {
  0%, 50% { opacity: 1; }
  51%, 100% { opacity: 0; }
}

/* ========== 2. Terminal Cell ========== */
.terminal-cell {
  min-height: 160px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.terminal-body {
  flex: 1;
  padding: 24px;
  overflow-y: auto;
  font-family: 'SF Mono', 'Fira Code', 'Consolas', monospace;
  font-size: 1rem;
  line-height: 1.8;
  display: flex;
  flex-direction: column;
}

.terminal-input-line {
  display: flex;
  align-items: center;
  margin-bottom: 12px;
}

.prompt {
  color: #3b82f6;
  margin-right: 8px;
  font-size: 1.1rem;
}

.terminal-input {
  flex: 1;
  background: transparent;
  border: none;
  outline: none;
  color: #4ade80;
  font-family: inherit;
  font-size: 1rem;
  caret-color: #4ade80;
}

.terminal-output {
  flex: 1;
  overflow-y: auto;
}

.terminal-line {
  margin-bottom: 6px;
  white-space: pre-wrap;
  word-break: break-all;
  font-size: 0.9rem;
}

.terminal-line.input {
  color: #4ade80;
}

.terminal-line.output {
  color: rgba(255, 255, 255, 0.7);
}

.terminal-line.error {
  color: #f87171;
}

.terminal-line.success {
  color: #34d399;
}

/* 滚动条样式 */
.terminal-body::-webkit-scrollbar {
  width: 4px;
}

.terminal-body::-webkit-scrollbar-track {
  background: transparent;
}

.terminal-body::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
}

/* Matrix 动画 */
@keyframes matrix-flash {
  0%, 100% { filter: none; }
  50% { filter: hue-rotate(90deg) brightness(1.2); }
}

/* ========== 3. Tech Marquee ========== */
.tech-marquee {
  min-height: 140px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.marquee-title {
  font-size: 1rem;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.8);
  letter-spacing: 0.02em;
  margin-bottom: 16px;
}

.marquee-container {
  flex: 1;
  display: flex;
  align-items: center;
}

.tech-marquee .marquee-container {
  width: 100%;
  overflow: hidden;
  mask-image: linear-gradient(90deg, transparent, black 15%, black 85%, transparent);
  -webkit-mask-image: linear-gradient(90deg, transparent, black 15%, black 85%, transparent);
}

.marquee-track {
  display: flex;
  gap: 48px;
  animation: marquee 20s linear infinite;
  width: max-content;
}

@keyframes marquee {
  0% { transform: translateX(0); }
  100% { transform: translateX(-50%); }
}

.tech-name {
  font-size: 1.5rem;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.7);
  white-space: nowrap;
  transition: color 0.3s ease;
}

.tech-name:hover {
  color: white;
}

.cell-title {
  font-size: 0.75rem;
  font-weight: 600;
  color: rgba(148, 163, 184, 0.6);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  margin-bottom: 16px;
}

/* ========== 4. Links Cell ========== */
.links-cell {
  min-height: 140px;
  padding: 20px;
}

.links-grid {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 8px;
}

.link-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  color: white;
  font-size: 0.9rem;
  font-weight: 500;
  text-decoration: none;
  transition: all 0.3s ease;
  cursor: pointer;
}

.link-btn:hover {
  transform: translateX(4px);
  border-color: rgba(255, 255, 255, 0.2);
}

.github-btn:hover {
  background: rgba(255, 255, 255, 0.1);
}

.contact-btn:hover {
  background: rgba(59, 130, 246, 0.2);
  border-color: rgba(59, 130, 246, 0.4);
}

/* ========== 5. Showcase Cell ========== */
.showcase-cell {
  min-height: 500px;
  padding: 24px 0;
}

.showcase-title {
  font-size: 0.85rem;
  font-weight: 600;
  color: rgba(148, 163, 184, 0.6);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  text-align: center;
  margin-bottom: 8px;
}

.showcase-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 300px;
}
</style>
