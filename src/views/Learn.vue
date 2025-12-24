<script setup lang="ts">
/**
 * AI 学习助手页面
 * 集成 ChatInterface 组件，提供完整的学习流程
 */
import ChatInterface from '@/components/learn/ChatInterface.vue'
</script>

<template>
  <div class="learn-page">
    <ChatInterface />
  </div>
</template>

<style scoped>
.learn-page {
  min-height: calc(100vh - 200px);
  display: flex;
  flex-direction: column;
}
</style>
