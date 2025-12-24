<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { api } from '../utils/http'
import PortfolioGrid from '../components/PortfolioGrid.vue'
import PortfolioStack from '../components/PortfolioStack.vue'

// 新后端项目类型
interface Project {
  id: number
  title: string
  description: string | null
  content: string | null
  demoUrl: string | null
  repoUrl: string | null
  tags: string[] | null
  cover?: {
    id: number
    url: string
  } | null
}

const projects = ref<Project[]>([])
const loading = ref(true)

// 视图模式: 'grid' | 'stack'
const viewMode = ref<'grid' | 'stack'>('stack')

onMounted(async () => {
  try {
    // 使用新后端 API
    const res = await api.get<Project[]>('/projects')
    projects.value = res.data
  } catch (error) {
    console.error('Failed to fetch projects:', error)
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="portfolio-page">
    <div class="page-header">
      <h1 class="page-title">作品集</h1>
      <p class="page-desc">我的项目和实验作品</p>
      
      <!-- 视图切换按钮 -->
      <div class="view-toggle">
        <button 
          class="toggle-btn" 
          :class="{ active: viewMode === 'stack' }"
          @click="viewMode = 'stack'"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <rect x="4" y="4" width="16" height="4" rx="1" transform="rotate(-15 12 6)"/>
            <rect x="4" y="10" width="16" height="4" rx="1" transform="rotate(-10 12 12)"/>
            <rect x="4" y="16" width="16" height="4" rx="1" transform="rotate(-5 12 18)"/>
          </svg>
          <span>卡牌堆叠</span>
        </button>
        <button 
          class="toggle-btn" 
          :class="{ active: viewMode === 'grid' }"
          @click="viewMode = 'grid'"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <rect x="3" y="3" width="7" height="7" rx="1"/>
            <rect x="14" y="3" width="7" height="7" rx="1"/>
            <rect x="3" y="14" width="7" height="7" rx="1"/>
            <rect x="14" y="14" width="7" height="7" rx="1"/>
          </svg>
          <span>网格视图</span>
        </button>
      </div>
    </div>

    <!-- 加载状态 -->
    <div v-if="loading" class="loading-state">
      <div class="spinner"></div>
    </div>

    <!-- 空状态 -->
    <div v-else-if="projects.length === 0" class="empty-state">
      <p>暂无作品，请在后台添加内容</p>
    </div>

    <!-- 堆叠卡牌视图 -->
    <PortfolioStack v-else-if="viewMode === 'stack'" :projects="projects" />
    
    <!-- 3D 卡片网格 -->
    <PortfolioGrid v-else :projects="projects" />
  </div>
</template>

<style scoped>
.portfolio-page {
  min-height: 80vh;
  padding-bottom: 60px;
}

.page-header {
  text-align: center;
  margin-bottom: 40px;
}

.page-title {
  font-size: 2.5rem;
  font-weight: 700;
  color: #fafafa;
  margin-bottom: 12px;
}

.page-desc {
  font-size: 1rem;
  color: #71717a;
  margin-bottom: 24px;
}

/* 视图切换按钮 */
.view-toggle {
  display: flex;
  justify-content: center;
  gap: 8px;
}

.toggle-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 18px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  color: #a1a1aa;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
}

.toggle-btn:hover {
  background: rgba(255, 255, 255, 0.08);
  color: white;
}

.toggle-btn.active {
  background: rgba(59, 130, 246, 0.15);
  border-color: rgba(59, 130, 246, 0.4);
  color: #60a5fa;
}

.loading-state {
  display: flex;
  justify-content: center;
  padding: 80px 0;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(63, 63, 70, 0.5);
  border-top-color: #3b82f6;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.empty-state {
  text-align: center;
  padding: 80px 20px;
  color: #71717a;
}
</style>
