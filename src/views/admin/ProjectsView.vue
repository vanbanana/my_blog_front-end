<script setup lang="ts">
import { ref, onMounted } from 'vue'

const API_BASE = import.meta.env.VITE_API_URL || ''

interface Media {
  id: number
  url: string
  originalName: string
}

interface Project {
  id: number
  title: string
  description: string | null
  demoUrl: string | null
  repoUrl: string | null
  tags: string | null
  cover?: Media | null
}

const projects = ref<Project[]>([])
const loading = ref(true)
const showModal = ref(false)
const showMediaPicker = ref(false)
const editingId = ref<number | null>(null)
const mediaList = ref<Media[]>([])

const form = ref({
  title: '',
  description: '',
  demoUrl: '',
  repoUrl: '',
  tags: '',
  coverId: null as number | null
})

const coverPreview = ref<Media | null>(null)

onMounted(async () => {
  await loadProjects()
})

async function loadProjects() {
  try {
    const res = await fetch(`${API_BASE}/api/projects`, { credentials: 'include' })
    if (res.ok) {
      const data = await res.json()
      projects.value = data.data || []
    }
  } catch (error) {
    console.error('Failed to load projects:', error)
  } finally {
    loading.value = false
  }
}

async function loadMediaList() {
  try {
    const res = await fetch(`${API_BASE}/api/media`, { credentials: 'include' })
    if (res.ok) {
      const data = await res.json()
      mediaList.value = data.data || []
    }
  } catch (error) {
    console.error('Failed to load media:', error)
  }
}

function openMediaPicker() {
  loadMediaList()
  showMediaPicker.value = true
}

function selectCover(media: Media) {
  form.value.coverId = media.id
  coverPreview.value = media
  showMediaPicker.value = false
}

function removeCover() {
  form.value.coverId = null
  coverPreview.value = null
}

function openModal(project?: Project) {
  if (project) {
    editingId.value = project.id
    form.value = {
      title: project.title,
      description: project.description || '',
      demoUrl: project.demoUrl || '',
      repoUrl: project.repoUrl || '',
      tags: project.tags || '',
      coverId: project.cover?.id || null
    }
    coverPreview.value = project.cover || null
  } else {
    editingId.value = null
    form.value = { title: '', description: '', demoUrl: '', repoUrl: '', tags: '', coverId: null }
    coverPreview.value = null
  }
  showModal.value = true
}

function closeModal() {
  showModal.value = false
  editingId.value = null
  coverPreview.value = null
}

async function saveProject() {
  const url = editingId.value 
    ? `${API_BASE}/api/projects/${editingId.value}`
    : `${API_BASE}/api/projects`
  
  try {
    const res = await fetch(url, {
      method: editingId.value ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(form.value)
    })
    
    if (res.ok) {
      await loadProjects()
      closeModal()
    }
  } catch (error) {
    console.error('Failed to save:', error)
  }
}

async function deleteProject(id: number) {
  if (!confirm('确定要删除这个项目吗？')) return
  
  try {
    const res = await fetch(`${API_BASE}/api/projects/${id}`, {
      method: 'DELETE',
      credentials: 'include'
    })
    if (res.ok) {
      projects.value = projects.value.filter(p => p.id !== id)
    }
  } catch (error) {
    console.error('Failed to delete:', error)
  }
}

function parseTags(tags: string | null): string[] {
  if (!tags) return []
  try {
    return JSON.parse(tags)
  } catch {
    return tags.split(',').map(t => t.trim()).filter(Boolean)
  }
}
</script>

<template>
  <div class="projects-view">
    <header class="page-header">
      <div class="header-left">
        <h1>项目管理</h1>
        <span class="count">共 {{ projects.length }} 个</span>
      </div>
      <button @click="openModal()" class="btn btn-primary">
        <span>🚀</span> 添加项目
      </button>
    </header>

    <!-- Projects Grid -->
    <div class="projects-grid">
      <div v-if="loading" class="loading">加载中...</div>
      <div v-else-if="projects.length === 0" class="empty">
        <span class="empty-icon">🎨</span>
        <p>暂无项目</p>
        <button @click="openModal()" class="btn btn-primary">添加第一个项目</button>
      </div>
      <div v-else v-for="project in projects" :key="project.id" class="project-card">
        <div class="card-cover">
          <img v-if="project.cover?.url" :src="`${API_BASE}${project.cover.url}`" :alt="project.title" />
          <div v-else class="cover-placeholder">
            <span>🎨</span>
          </div>
        </div>
        <div class="card-content">
          <h3 class="project-title">{{ project.title }}</h3>
          <p class="project-desc">{{ project.description || '暂无描述' }}</p>
          <div class="tags" v-if="parseTags(project.tags).length">
            <span v-for="tag in parseTags(project.tags)" :key="tag" class="tag">{{ tag }}</span>
          </div>
          <div class="links">
            <a v-if="project.demoUrl" :href="project.demoUrl" target="_blank" class="link demo">
              🔗 Demo
            </a>
            <a v-if="project.repoUrl" :href="project.repoUrl" target="_blank" class="link repo">
              📦 Repo
            </a>
          </div>
          <div class="card-actions">
            <button @click="openModal(project)" class="action-btn edit">编辑</button>
            <button @click="deleteProject(project.id)" class="action-btn delete">删除</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal -->
    <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal">
        <div class="modal-header">
          <h2>{{ editingId ? '编辑项目' : '添加项目' }}</h2>
          <button @click="closeModal" class="close-btn">✕</button>
        </div>
        <form @submit.prevent="saveProject" class="modal-form">
          <div class="field">
            <label>项目名称 *</label>
            <input v-model="form.title" type="text" required placeholder="项目名称" />
          </div>
          <div class="field">
            <label>描述</label>
            <textarea v-model="form.description" placeholder="项目描述..." rows="3"></textarea>
          </div>
          <div class="field">
            <label>Demo 链接</label>
            <input v-model="form.demoUrl" type="url" placeholder="https://..." />
          </div>
          <div class="field">
            <label>仓库链接</label>
            <input v-model="form.repoUrl" type="url" placeholder="https://github.com/..." />
          </div>
          <div class="field">
            <label>标签</label>
            <input v-model="form.tags" type="text" placeholder='["Vue", "TypeScript"] 或 Vue, TypeScript' />
          </div>
          <div class="field">
            <label>封面图</label>
            <div class="cover-picker">
              <div v-if="coverPreview" class="cover-preview-box">
                <img :src="`${API_BASE}${coverPreview.url}`" :alt="coverPreview.originalName" />
                <button type="button" @click="removeCover" class="cover-remove">✕</button>
              </div>
              <button v-else type="button" @click="openMediaPicker" class="cover-select-btn">
                🖼️ 选择封面图
              </button>
              <button v-if="coverPreview" type="button" @click="openMediaPicker" class="cover-change-btn">
                更换
              </button>
            </div>
          </div>
          <div class="modal-actions">
            <button type="button" @click="closeModal" class="btn btn-secondary">取消</button>
            <button type="submit" class="btn btn-primary">保存</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Media Picker Modal -->
    <div v-if="showMediaPicker" class="modal-overlay media-picker-overlay" @click.self="showMediaPicker = false">
      <div class="media-picker-modal">
        <div class="modal-header">
          <h2>选择封面图</h2>
          <button @click="showMediaPicker = false" class="close-btn">✕</button>
        </div>
        <div class="media-grid">
          <div 
            v-for="media in mediaList" 
            :key="media.id" 
            class="media-item"
            @click="selectCover(media)"
          >
            <img :src="`${API_BASE}${media.url}`" :alt="media.originalName" />
          </div>
          <div v-if="mediaList.length === 0" class="empty-media">
            暂无图片，请先在媒体库上传
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.projects-view {
  max-width: 1200px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.header-left {
  display: flex;
  align-items: baseline;
  gap: 12px;
}

.page-header h1 {
  font-size: 1.5rem;
  color: white;
}

.count {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.4);
}

.btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;
}

.btn-primary {
  background: linear-gradient(135deg, #3b82f6, #2563eb);
  color: white;
}

.btn-secondary {
  background: rgba(255, 255, 255, 0.1);
  color: white;
}

/* Grid */
.projects-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 24px;
}

.project-card {
  background: rgba(30, 41, 59, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 16px;
  overflow: hidden;
  transition: all 0.2s;
}

.project-card:hover {
  border-color: rgba(59, 130, 246, 0.3);
  transform: translateY(-4px);
}

.card-cover {
  height: 160px;
  background: rgba(0, 0, 0, 0.2);
}

.card-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cover-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 3rem;
  background: linear-gradient(135deg, rgba(59, 130, 246, 0.2), rgba(139, 92, 246, 0.2));
}

.card-content {
  padding: 20px;
}

.project-title {
  font-size: 1.1rem;
  color: white;
  margin-bottom: 8px;
}

.project-desc {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.5);
  margin-bottom: 12px;
  line-height: 1.5;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
}

.tag {
  padding: 4px 10px;
  background: rgba(139, 92, 246, 0.2);
  color: #a78bfa;
  border-radius: 4px;
  font-size: 12px;
}

.links {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
}

.link {
  font-size: 13px;
  text-decoration: none;
  transition: all 0.2s;
}

.link.demo { color: #34d399; }
.link.repo { color: #60a5fa; }

.link:hover {
  filter: brightness(1.2);
}

.card-actions {
  display: flex;
  gap: 8px;
}

.action-btn {
  flex: 1;
  padding: 8px;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
}

.action-btn.edit {
  background: rgba(59, 130, 246, 0.2);
  color: #60a5fa;
}

.action-btn.delete {
  background: rgba(239, 68, 68, 0.2);
  color: #f87171;
}

/* Modal */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal {
  background: #1e293b;
  border-radius: 16px;
  width: 100%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.modal-header h2 {
  color: white;
  font-size: 1.2rem;
}

.close-btn {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.5);
  font-size: 1.2rem;
  cursor: pointer;
}

.modal-form {
  padding: 24px;
}

.field {
  margin-bottom: 20px;
}

.field label {
  display: block;
  margin-bottom: 8px;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.7);
}

.field input, .field textarea {
  width: 100%;
  padding: 12px;
  background: #ffffff;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  color: #1f2937;
  font-size: 14px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}

.field input::placeholder, .field textarea::placeholder {
  color: #9ca3af;
}

.field input:focus, .field textarea:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.modal-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

.loading, .empty {
  grid-column: 1 / -1;
  text-align: center;
  padding: 80px 20px;
  color: rgba(255, 255, 255, 0.4);
}

.empty-icon {
  font-size: 3rem;
  display: block;
  margin-bottom: 16px;
}

/* Cover Picker */
.cover-picker {
  display: flex;
  align-items: center;
  gap: 12px;
}

.cover-preview-box {
  position: relative;
  width: 160px;
  height: 100px;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.cover-preview-box img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cover-remove {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 24px;
  height: 24px;
  background: rgba(0,0,0,0.6);
  color: white;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  font-size: 12px;
}

.cover-select-btn,
.cover-change-btn {
  padding: 8px 16px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px dashed rgba(255, 255, 255, 0.3);
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.7);
}

.cover-select-btn:hover,
.cover-change-btn:hover {
  background: rgba(255, 255, 255, 0.15);
}

/* Media Picker Modal */
.media-picker-overlay {
  z-index: 1100;
}

.media-picker-modal {
  background: #1e293b;
  border-radius: 16px;
  width: 90%;
  max-width: 700px;
  max-height: 80vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.media-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
  gap: 12px;
  padding: 20px;
  overflow-y: auto;
}

.media-item {
  aspect-ratio: 1;
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
  border: 2px solid transparent;
  transition: all 0.2s;
}

.media-item:hover {
  border-color: #3b82f6;
}

.media-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.empty-media {
  grid-column: 1 / -1;
  text-align: center;
  padding: 40px;
  color: rgba(255, 255, 255, 0.4);
}
</style>
