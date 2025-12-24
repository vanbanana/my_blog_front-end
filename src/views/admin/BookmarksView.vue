<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'

const API_BASE = import.meta.env.VITE_API_URL || ''

interface Media { id: number; url: string; originalName: string }
interface Bookmark { id: number; name: string; link: string; description: string | null; order: number; icon?: Media | null; tagId: number | null }
interface Tag { id: number; name: string; order: number; categoryId: number; bookmarks: Bookmark[] }
interface Category { id: number; name: string; icon: string | null; order: number; tags: Tag[] }

const categories = ref<Category[]>([])
const allTags = ref<Tag[]>([])
const loading = ref(true)
const activeTab = ref<'categories' | 'tags' | 'bookmarks'>('bookmarks')
const showModal = ref(false)
const modalType = ref<'category' | 'tag' | 'bookmark'>('bookmark')
const editingId = ref<number | null>(null)
const mediaList = ref<Media[]>([])
const showMediaPicker = ref(false)

// 筛选
const filterCategoryId = ref<number | null>(null)
const filterTagId = ref<number | null>(null)

// 表单
const categoryForm = ref({ name: '', icon: '', order: 0 })
const tagForm = ref({ name: '', categoryId: 0, order: 0 })
const bookmarkForm = ref({ name: '', link: '', description: '', tagId: 0, iconId: null as number | null, order: 0 })
const iconPreview = ref<Media | null>(null)

onMounted(async () => {
  await loadData()
})

async function loadData() {
  loading.value = true
  try {
    const [catRes, tagRes] = await Promise.all([
      fetch(`${API_BASE}/api/bookmarks`, { credentials: 'include' }),
      fetch(`${API_BASE}/api/bookmark-tags`, { credentials: 'include' })
    ])
    if (catRes.ok) categories.value = (await catRes.json()).data || []
    if (tagRes.ok) allTags.value = (await tagRes.json()).data || []
  } catch (e) { console.error(e) }
  finally { loading.value = false }
}

// 筛选后的标签
const filteredTags = computed(() => {
  if (!filterCategoryId.value) return allTags.value
  return allTags.value.filter(t => t.categoryId === filterCategoryId.value)
})

// 筛选后的书签
const filteredBookmarks = computed(() => {
  const bookmarks: Bookmark[] = []
  categories.value.forEach(cat => {
    if (filterCategoryId.value && cat.id !== filterCategoryId.value) return
    cat.tags.forEach(tag => {
      if (filterTagId.value && tag.id !== filterTagId.value) return
      bookmarks.push(...tag.bookmarks)
    })
  })
  return bookmarks.sort((a, b) => a.order - b.order)
})

// 打开模态框
function openModal(type: 'category' | 'tag' | 'bookmark', item?: any) {
  modalType.value = type
  editingId.value = item?.id || null
  
  if (type === 'category') {
    categoryForm.value = item ? { name: item.name, icon: item.icon || '', order: item.order } : { name: '', icon: '', order: 0 }
  } else if (type === 'tag') {
    tagForm.value = item ? { name: item.name, categoryId: item.categoryId, order: item.order } : { name: '', categoryId: filterCategoryId.value || categories.value[0]?.id || 0, order: 0 }
  } else {
    bookmarkForm.value = item ? { name: item.name, link: item.link, description: item.description || '', tagId: item.tagId || 0, iconId: item.icon?.id || null, order: item.order } : { name: '', link: '', description: '', tagId: filterTagId.value || 0, iconId: null, order: 0 }
    iconPreview.value = item?.icon || null
  }
  showModal.value = true
}

function closeModal() {
  showModal.value = false
  editingId.value = null
}

// 保存
async function save() {
  const isEdit = !!editingId.value
  let url = '', body = {}
  
  if (modalType.value === 'category') {
    url = isEdit ? `${API_BASE}/api/bookmark-categories/${editingId.value}` : `${API_BASE}/api/bookmark-categories`
    body = categoryForm.value
  } else if (modalType.value === 'tag') {
    url = isEdit ? `${API_BASE}/api/bookmark-tags/${editingId.value}` : `${API_BASE}/api/bookmark-tags`
    body = tagForm.value
  } else {
    url = isEdit ? `${API_BASE}/api/bookmarks/${editingId.value}` : `${API_BASE}/api/bookmarks`
    body = bookmarkForm.value
  }
  
  try {
    const res = await fetch(url, {
      method: isEdit ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body)
    })
    if (res.ok) { await loadData(); closeModal() }
  } catch (e) { console.error(e) }
}

// 删除
async function deleteItem(type: 'category' | 'tag' | 'bookmark', id: number) {
  if (!confirm('确定删除？')) return
  const urls = { category: 'bookmark-categories', tag: 'bookmark-tags', bookmark: 'bookmarks' }
  try {
    await fetch(`${API_BASE}/api/${urls[type]}/${id}`, { method: 'DELETE', credentials: 'include' })
    await loadData()
  } catch (e) { console.error(e) }
}

// 媒体选择
async function loadMedia() {
  const res = await fetch(`${API_BASE}/api/media`, { credentials: 'include' })
  if (res.ok) mediaList.value = (await res.json()).data || []
}

function openMediaPicker() { loadMedia(); showMediaPicker.value = true }
function selectIcon(m: Media) { bookmarkForm.value.iconId = m.id; iconPreview.value = m; showMediaPicker.value = false }
function removeIcon() { bookmarkForm.value.iconId = null; iconPreview.value = null }

// 获取标签名
function getTagName(tagId: number | null) {
  if (!tagId) return '未分类'
  for (const cat of categories.value) {
    const tag = cat.tags.find(t => t.id === tagId)
    if (tag) return `${cat.name} / ${tag.name}`
  }
  return '未知'
}
</script>

<template>
  <div class="bookmarks-admin">
    <header class="page-header">
      <h1>资源导航管理</h1>
      <div class="header-actions">
        <button @click="openModal('category')" class="btn btn-secondary">+ 分类</button>
        <button @click="openModal('tag')" class="btn btn-secondary">+ 标签</button>
        <button @click="openModal('bookmark')" class="btn btn-primary">+ 书签</button>
      </div>
    </header>

    <!-- 标签页 -->
    <div class="tabs">
      <button :class="{ active: activeTab === 'bookmarks' }" @click="activeTab = 'bookmarks'">书签</button>
      <button :class="{ active: activeTab === 'categories' }" @click="activeTab = 'categories'">分类</button>
      <button :class="{ active: activeTab === 'tags' }" @click="activeTab = 'tags'">标签</button>
    </div>

    <!-- 筛选 -->
    <div v-if="activeTab === 'bookmarks'" class="filters">
      <select v-model="filterCategoryId" @change="filterTagId = null">
        <option :value="null">全部分类</option>
        <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
      </select>
      <select v-model="filterTagId">
        <option :value="null">全部标签</option>
        <option v-for="t in filteredTags" :key="t.id" :value="t.id">{{ t.name }}</option>
      </select>
    </div>

    <!-- 分类列表 -->
    <div v-if="activeTab === 'categories'" class="list">
      <div v-for="cat in categories" :key="cat.id" class="list-item">
        <span class="item-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
          </svg>
        </span>
        <span class="item-name">{{ cat.name }}</span>
        <span class="item-order">排序: {{ cat.order }}</span>
        <span class="item-count">{{ cat.tags.length }} 标签</span>
        <div class="item-actions">
          <button @click="openModal('category', cat)">编辑</button>
          <button class="danger" @click="deleteItem('category', cat.id)">删除</button>
        </div>
      </div>
    </div>

    <!-- 标签列表 -->
    <div v-if="activeTab === 'tags'" class="list">
      <div v-for="tag in allTags" :key="tag.id" class="list-item">
        <span class="item-name">{{ tag.name }}</span>
        <span class="item-cat">{{ categories.find(c => c.id === tag.categoryId)?.name }}</span>
        <span class="item-order">排序: {{ tag.order }}</span>
        <div class="item-actions">
          <button @click="openModal('tag', tag)">编辑</button>
          <button class="danger" @click="deleteItem('tag', tag.id)">删除</button>
        </div>
      </div>
    </div>

    <!-- 书签列表 -->
    <div v-if="activeTab === 'bookmarks'" class="list">
      <div v-if="loading" class="loading">加载中...</div>
      <div v-else-if="filteredBookmarks.length === 0" class="empty">暂无书签</div>
      <div v-else v-for="b in filteredBookmarks" :key="b.id" class="list-item">
        <div class="item-icon-img">
          <img v-if="b.icon" :src="`${API_BASE}${b.icon.url}`" />
          <span v-else>{{ b.name.charAt(0) }}</span>
        </div>
        <div class="item-info">
          <span class="item-name">{{ b.name }}</span>
          <span class="item-link">{{ b.link }}</span>
        </div>
        <span class="item-tag">{{ getTagName(b.tagId) }}</span>
        <span class="item-order">{{ b.order }}</span>
        <div class="item-actions">
          <button @click="openModal('bookmark', b)">编辑</button>
          <button class="danger" @click="deleteItem('bookmark', b.id)">删除</button>
        </div>
      </div>
    </div>

    <!-- 模态框 -->
    <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal">
        <div class="modal-header">
          <h2>{{ editingId ? '编辑' : '添加' }}{{ modalType === 'category' ? '分类' : modalType === 'tag' ? '标签' : '书签' }}</h2>
          <button @click="closeModal" class="close-btn">✕</button>
        </div>
        <form @submit.prevent="save" class="modal-form">
          <!-- 分类表单 -->
          <template v-if="modalType === 'category'">
            <div class="field"><label>名称</label><input v-model="categoryForm.name" required /></div>
            <div class="field"><label>图标名称 (可选)</label><input v-model="categoryForm.icon" placeholder="folder" /></div>
            <div class="field"><label>排序</label><input v-model.number="categoryForm.order" type="number" /></div>
          </template>
          <!-- 标签表单 -->
          <template v-else-if="modalType === 'tag'">
            <div class="field"><label>名称</label><input v-model="tagForm.name" required /></div>
            <div class="field">
              <label>所属分类</label>
              <select v-model="tagForm.categoryId" required>
                <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
              </select>
            </div>
            <div class="field"><label>排序</label><input v-model.number="tagForm.order" type="number" /></div>
          </template>
          <!-- 书签表单 -->
          <template v-else>
            <div class="field"><label>名称</label><input v-model="bookmarkForm.name" required /></div>
            <div class="field"><label>链接</label><input v-model="bookmarkForm.link" type="url" required /></div>
            <div class="field"><label>描述</label><textarea v-model="bookmarkForm.description" rows="2"></textarea></div>
            <div class="field">
              <label>标签</label>
              <select v-model="bookmarkForm.tagId">
                <option :value="0">未分类</option>
                <template v-for="c in categories" :key="c.id">
                  <option v-for="t in c.tags" :key="t.id" :value="t.id">{{ c.name }} / {{ t.name }}</option>
                </template>
              </select>
            </div>
            <div class="field"><label>排序</label><input v-model.number="bookmarkForm.order" type="number" /></div>
            <div class="field">
              <label>图标</label>
              <div class="icon-picker">
                <div v-if="iconPreview" class="icon-preview">
                  <img :src="`${API_BASE}${iconPreview.url}`" />
                  <button type="button" @click="removeIcon">✕</button>
                </div>
                <button v-else type="button" @click="openMediaPicker">选择图标</button>
              </div>
            </div>
          </template>
          <div class="modal-actions">
            <button type="button" @click="closeModal" class="btn btn-secondary">取消</button>
            <button type="submit" class="btn btn-primary">保存</button>
          </div>
        </form>
      </div>
    </div>

    <!-- 媒体选择器 -->
    <div v-if="showMediaPicker" class="modal-overlay" @click.self="showMediaPicker = false">
      <div class="media-modal">
        <div class="modal-header"><h2>选择图标</h2><button @click="showMediaPicker = false">✕</button></div>
        <div class="media-grid">
          <div v-for="m in mediaList" :key="m.id" class="media-item" @click="selectIcon(m)">
            <img :src="`${API_BASE}${m.url}`" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>


<style scoped>
.bookmarks-admin { max-width: 1200px; }

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.page-header h1 { font-size: 1.5rem; color: white; }

.header-actions { display: flex; gap: 8px; }

.btn {
  padding: 8px 16px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
}

.btn-primary { background: #3b82f6; color: white; }
.btn-secondary { background: rgba(255,255,255,0.1); color: white; }

.tabs {
  display: flex;
  gap: 4px;
  margin-bottom: 20px;
  background: rgba(255,255,255,0.05);
  padding: 4px;
  border-radius: 8px;
  width: fit-content;
}

.tabs button {
  padding: 8px 20px;
  background: transparent;
  border: none;
  border-radius: 6px;
  color: rgba(255,255,255,0.6);
  cursor: pointer;
}

.tabs button.active { background: rgba(255,255,255,0.1); color: white; }

.filters {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
}

.filters select {
  padding: 8px 12px;
  background: rgba(30, 41, 59, 0.5);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 8px;
  color: white;
}

.list { display: flex; flex-direction: column; gap: 8px; }

.list-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  background: rgba(30, 41, 59, 0.5);
  border: 1px solid rgba(255,255,255,0.06);
  border-radius: 10px;
}

.item-icon { 
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  background: rgba(255,255,255,0.05);
  border-radius: 8px;
  color: rgba(255,255,255,0.6);
}
.item-icon-img {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  background: rgba(255,255,255,0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}
.item-icon-img img { width: 100%; height: 100%; object-fit: cover; }
.item-icon-img span { color: rgba(255,255,255,0.4); font-weight: 600; }

.item-info { flex: 1; min-width: 0; }
.item-name { color: white; font-weight: 500; display: block; }
.item-link { font-size: 12px; color: rgba(255,255,255,0.4); display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.item-cat, .item-tag { font-size: 12px; color: #60a5fa; background: rgba(59,130,246,0.1); padding: 4px 8px; border-radius: 4px; }
.item-order { font-size: 12px; color: rgba(255,255,255,0.4); }
.item-count { font-size: 12px; color: rgba(255,255,255,0.4); }

.item-actions { display: flex; gap: 8px; margin-left: auto; }
.item-actions button {
  padding: 6px 12px;
  background: rgba(255,255,255,0.1);
  border: none;
  border-radius: 6px;
  color: white;
  cursor: pointer;
  font-size: 12px;
}
.item-actions button.danger { background: rgba(239,68,68,0.2); color: #f87171; }

.loading, .empty { text-align: center; padding: 60px; color: rgba(255,255,255,0.4); }

/* Modal */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal, .media-modal {
  background: #1e293b;
  border-radius: 16px;
  width: 100%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
}

.media-modal { max-width: 700px; }

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid rgba(255,255,255,0.1);
}

.modal-header h2 { color: white; font-size: 1.1rem; }
.close-btn { background: none; border: none; color: rgba(255,255,255,0.5); font-size: 1.2rem; cursor: pointer; }

.modal-form { padding: 20px; }

.field { margin-bottom: 16px; }
.field label { display: block; margin-bottom: 6px; font-size: 13px; color: rgba(255,255,255,0.7); }
.field input, .field textarea, .field select {
  width: 100%;
  padding: 10px 12px;
  background: white;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  color: #1f2937;
  font-size: 14px;
}

.field input:focus, .field textarea:focus, .field select:focus {
  outline: none;
  border-color: #3b82f6;
}

.icon-picker { display: flex; align-items: center; gap: 12px; }
.icon-preview {
  position: relative;
  width: 60px;
  height: 60px;
  border-radius: 10px;
  overflow: hidden;
}
.icon-preview img { width: 100%; height: 100%; object-fit: cover; }
.icon-preview button {
  position: absolute;
  top: 2px;
  right: 2px;
  width: 18px;
  height: 18px;
  background: rgba(0,0,0,0.6);
  border: none;
  border-radius: 50%;
  color: white;
  font-size: 10px;
  cursor: pointer;
}

.icon-picker > button {
  padding: 8px 16px;
  background: rgba(255,255,255,0.1);
  border: 1px dashed rgba(255,255,255,0.3);
  border-radius: 8px;
  color: rgba(255,255,255,0.7);
  cursor: pointer;
}

.modal-actions { display: flex; gap: 12px; justify-content: flex-end; margin-top: 24px; }

.media-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
  gap: 10px;
  padding: 20px;
}

.media-item {
  aspect-ratio: 1;
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
  border: 2px solid transparent;
}

.media-item:hover { border-color: #3b82f6; }
.media-item img { width: 100%; height: 100%; object-fit: cover; }
</style>
