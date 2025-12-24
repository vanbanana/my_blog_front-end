<script setup lang="ts">
import { ref, onMounted } from 'vue'

const API_BASE = import.meta.env.VITE_API_URL || ''

interface Media {
  id: number
  filename: string
  originalName: string
  mimeType: string
  size: number
  url: string
  width: number | null
  height: number | null
  createdAt: string
}

const mediaList = ref<Media[]>([])
const loading = ref(true)
const uploading = ref(false)
const selectedMedia = ref<Media | null>(null)

onMounted(async () => {
  await loadMedia()
})

async function loadMedia() {
  try {
    const res = await fetch(`${API_BASE}/api/media`, { credentials: 'include' })
    if (res.ok) {
      const data = await res.json()
      mediaList.value = data.data || []
    }
  } catch (error) {
    console.error('Failed to load media:', error)
  } finally {
    loading.value = false
  }
}

async function uploadFile(event: Event) {
  const input = event.target as HTMLInputElement
  if (!input.files?.length) return

  uploading.value = true
  const formData = new FormData()
  
  for (const file of input.files) {
    formData.append('file', file)
  }

  try {
    const res = await fetch(`${API_BASE}/api/upload`, {
      method: 'POST',
      credentials: 'include',
      body: formData
    })
    
    if (res.ok) {
      await loadMedia()
    }
  } catch (error) {
    console.error('Upload failed:', error)
  } finally {
    uploading.value = false
    input.value = ''
  }
}

async function deleteMedia(id: number) {
  if (!confirm('确定要删除这个文件吗？')) return
  
  try {
    const res = await fetch(`${API_BASE}/api/media/${id}`, {
      method: 'DELETE',
      credentials: 'include'
    })
    if (res.ok) {
      mediaList.value = mediaList.value.filter(m => m.id !== id)
      if (selectedMedia.value?.id === id) {
        selectedMedia.value = null
      }
    }
  } catch (error) {
    console.error('Failed to delete:', error)
  }
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('zh-CN')
}

function copyUrl(url: string) {
  const fullUrl = `${API_BASE}${url}`
  navigator.clipboard.writeText(fullUrl)
  alert('链接已复制到剪贴板')
}

function isImage(mimeType: string): boolean {
  return mimeType.startsWith('image/')
}
</script>

<template>
  <div class="media-view">
    <header class="page-header">
      <div class="header-left">
        <h1>媒体库</h1>
        <span class="count">共 {{ mediaList.length }} 个文件</span>
      </div>
      <label class="btn btn-primary upload-btn">
        <span>📤</span> 上传文件
        <input type="file" multiple accept="image/*" @change="uploadFile" hidden />
      </label>
    </header>

    <!-- Upload Progress -->
    <div v-if="uploading" class="upload-progress">
      <div class="progress-bar"></div>
      <span>上传中...</span>
    </div>

    <!-- Media Grid -->
    <div class="media-container">
      <div class="media-grid">
        <div v-if="loading" class="loading">加载中...</div>
        <div v-else-if="mediaList.length === 0" class="empty">
          <span class="empty-icon">🖼️</span>
          <p>暂无媒体文件</p>
          <label class="btn btn-primary">
            上传第一个文件
            <input type="file" multiple accept="image/*" @change="uploadFile" hidden />
          </label>
        </div>
        <div 
          v-else 
          v-for="media in mediaList" 
          :key="media.id" 
          class="media-card"
          :class="{ selected: selectedMedia?.id === media.id }"
          @click="selectedMedia = media"
        >
          <div class="media-preview">
            <img v-if="isImage(media.mimeType)" :src="`${API_BASE}${media.url}`" :alt="media.originalName" />
            <div v-else class="file-icon">📄</div>
          </div>
          <div class="media-info">
            <span class="media-name">{{ media.originalName }}</span>
            <span class="media-size">{{ formatSize(media.size) }}</span>
          </div>
        </div>
      </div>

      <!-- Detail Panel -->
      <aside v-if="selectedMedia" class="detail-panel">
        <div class="panel-header">
          <h3>文件详情</h3>
          <button @click="selectedMedia = null" class="close-btn">✕</button>
        </div>
        <div class="panel-preview">
          <img v-if="isImage(selectedMedia.mimeType)" :src="`${API_BASE}${selectedMedia.url}`" :alt="selectedMedia.originalName" />
        </div>
        <div class="panel-info">
          <div class="info-row">
            <span class="label">文件名</span>
            <span class="value">{{ selectedMedia.originalName }}</span>
          </div>
          <div class="info-row">
            <span class="label">大小</span>
            <span class="value">{{ formatSize(selectedMedia.size) }}</span>
          </div>
          <div class="info-row" v-if="selectedMedia.width && selectedMedia.height">
            <span class="label">尺寸</span>
            <span class="value">{{ selectedMedia.width }} × {{ selectedMedia.height }}</span>
          </div>
          <div class="info-row">
            <span class="label">类型</span>
            <span class="value">{{ selectedMedia.mimeType }}</span>
          </div>
          <div class="info-row">
            <span class="label">上传时间</span>
            <span class="value">{{ formatDate(selectedMedia.createdAt) }}</span>
          </div>
        </div>
        <div class="panel-actions">
          <button @click="copyUrl(selectedMedia.url)" class="btn btn-secondary">
            📋 复制链接
          </button>
          <button @click="deleteMedia(selectedMedia.id)" class="btn btn-danger">
            🗑️ 删除
          </button>
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.media-view {
  max-width: 1400px;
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
  flex: 1;
}

.btn-danger {
  background: rgba(239, 68, 68, 0.2);
  color: #f87171;
  flex: 1;
}

.upload-btn {
  cursor: pointer;
}

/* Upload Progress */
.upload-progress {
  background: rgba(59, 130, 246, 0.1);
  border: 1px solid rgba(59, 130, 246, 0.3);
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 24px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.progress-bar {
  width: 24px;
  height: 24px;
  border: 3px solid rgba(59, 130, 246, 0.2);
  border-top-color: #3b82f6;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Container */
.media-container {
  display: flex;
  gap: 24px;
}

/* Grid */
.media-grid {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 16px;
  align-content: start;
}

.media-card {
  background: rgba(30, 41, 59, 0.5);
  border: 2px solid rgba(255, 255, 255, 0.06);
  border-radius: 12px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.2s;
}

.media-card:hover {
  border-color: rgba(59, 130, 246, 0.3);
}

.media-card.selected {
  border-color: #3b82f6;
}

.media-preview {
  height: 120px;
  background: rgba(0, 0, 0, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
}

.media-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.file-icon {
  font-size: 2.5rem;
}

.media-info {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.media-name {
  font-size: 13px;
  color: white;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.media-size {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.4);
}

/* Detail Panel */
.detail-panel {
  width: 320px;
  background: rgba(30, 41, 59, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 12px;
  flex-shrink: 0;
  height: fit-content;
  position: sticky;
  top: 24px;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.panel-header h3 {
  color: white;
  font-size: 1rem;
}

.close-btn {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.5);
  cursor: pointer;
  font-size: 1rem;
}

.panel-preview {
  padding: 20px;
  background: rgba(0, 0, 0, 0.2);
}

.panel-preview img {
  width: 100%;
  border-radius: 8px;
}

.panel-info {
  padding: 20px;
}

.info-row {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.info-row:last-child {
  border-bottom: none;
}

.info-row .label {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.5);
}

.info-row .value {
  font-size: 13px;
  color: white;
  text-align: right;
  max-width: 60%;
  overflow: hidden;
  text-overflow: ellipsis;
}

.panel-actions {
  padding: 0 20px 20px;
  display: flex;
  gap: 12px;
}

/* Empty & Loading */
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

.empty p {
  margin-bottom: 20px;
}
</style>
