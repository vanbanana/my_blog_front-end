<script setup lang="ts">
/**
 * QuizView - 测验视图组件
 * 实现逐题显示、选项渲染、答案选择和正误反馈
 */
import { ref, computed } from 'vue'
import gsap from 'gsap'
import type { Quiz, QuizQuestion, QuizResult } from '@/types/learn'

const props = defineProps<{
  quiz: Quiz
  isGeneratingFlashcards?: boolean
}>()

const emit = defineEmits<{
  (e: 'complete', result: QuizResult): void
  (e: 'start-flashcards'): void
}>()

const currentIndex = ref(0)
const selectedAnswer = ref<number | null>(null)
const showResult = ref(false)
const answers = ref<{ questionId: number; selected: number; correct: boolean }[]>([])
const isQuizComplete = ref(false)
const questionRef = ref<HTMLElement | null>(null)

const currentQuestion = computed(() => props.quiz.questions[currentIndex.value])
const totalQuestions = computed(() => props.quiz.questions.length)
const progress = computed(() => ((currentIndex.value + 1) / totalQuestions.value) * 100)

const correctCount = computed(() => answers.value.filter(a => a.correct).length)
const wrongQuestions = computed(() => {
  return answers.value
    .filter(a => !a.correct)
    .map(a => props.quiz.questions.find(q => q.id === a.questionId)!)
    .filter(Boolean)
})

function selectAnswer(index: number) {
  if (showResult.value || !currentQuestion.value) return
  
  selectedAnswer.value = index
  showResult.value = true
  
  const question = currentQuestion.value
  const isCorrect = index === question.correctIndex
  
  answers.value.push({
    questionId: question.id,
    selected: index,
    correct: isCorrect
  })
  
  // 动画反馈
  if (questionRef.value) {
    if (isCorrect) {
      gsap.fromTo(questionRef.value, 
        { scale: 1 },
        { scale: 1.02, duration: 0.15, yoyo: true, repeat: 1, ease: 'power2.out' }
      )
    } else {
      gsap.to(questionRef.value, {
        keyframes: [
          { x: -8, duration: 0.07 },
          { x: 8, duration: 0.07 },
          { x: -6, duration: 0.07 },
          { x: 6, duration: 0.07 },
          { x: -4, duration: 0.07 },
          { x: 4, duration: 0.07 },
          { x: 0, duration: 0.07 }
        ],
        ease: 'power2.out'
      })
    }
  }
}

function nextQuestion() {
  if (currentIndex.value < totalQuestions.value - 1) {
    // 动画过渡到下一题
    if (questionRef.value) {
      gsap.to(questionRef.value, {
        opacity: 0,
        x: -20,
        duration: 0.2,
        onComplete: () => {
          currentIndex.value++
          selectedAnswer.value = null
          showResult.value = false
          gsap.fromTo(questionRef.value,
            { opacity: 0, x: 20 },
            { opacity: 1, x: 0, duration: 0.3 }
          )
        }
      })
    } else {
      currentIndex.value++
      selectedAnswer.value = null
      showResult.value = false
    }
  } else {
    // 测验完成
    isQuizComplete.value = true
    emit('complete', {
      totalQuestions: totalQuestions.value,
      correctCount: correctCount.value,
      wrongQuestions: wrongQuestions.value
    })
  }
}

function getOptionClass(index: number) {
  if (!showResult.value) {
    return selectedAnswer.value === index ? 'selected' : ''
  }
  
  const question = currentQuestion.value
  if (!question) return ''
  
  if (index === question.correctIndex) {
    return 'correct'
  }
  
  if (selectedAnswer.value === index && index !== question.correctIndex) {
    return 'wrong'
  }
  
  return ''
}
</script>

<template>
  <div class="quiz-view glass-card">
    <!-- 测验进行中 -->
    <template v-if="!isQuizComplete && currentQuestion">
      <div class="quiz-header">
        <h2 class="quiz-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M9 11l3 3L22 4"/>
            <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/>
          </svg>
          知识测验
        </h2>
        <div class="quiz-progress">
          <span class="progress-text">{{ currentIndex + 1 }} / {{ totalQuestions }}</span>
          <div class="progress-bar">
            <div class="progress-fill" :style="{ width: `${progress}%` }"></div>
          </div>
        </div>
      </div>
      
      <div ref="questionRef" class="question-container">
        <p class="question-text">{{ currentQuestion?.question }}</p>
        
        <div class="options-list">
          <button
            v-for="(option, index) in currentQuestion?.options"
            :key="index"
            class="option-btn"
            :class="getOptionClass(index)"
            :disabled="showResult"
            @click="selectAnswer(index)"
          >
            <span class="option-letter">{{ ['A', 'B', 'C', 'D'][index] }}</span>
            <span class="option-text">{{ option }}</span>
            <span v-if="showResult && currentQuestion && index === currentQuestion.correctIndex" class="option-icon">✓</span>
            <span v-else-if="showResult && currentQuestion && selectedAnswer === index && index !== currentQuestion.correctIndex" class="option-icon">✗</span>
          </button>
        </div>
        
        <!-- 答案解释 -->
        <div v-if="showResult && currentQuestion" class="explanation">
          <p class="explanation-label">解释：</p>
          <p class="explanation-text">{{ currentQuestion?.explanation }}</p>
        </div>
      </div>
      
      <div v-if="showResult" class="quiz-actions">
        <button class="btn-primary" @click="nextQuestion">
          {{ currentIndex < totalQuestions - 1 ? '下一题' : '查看结果' }}
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="5" y1="12" x2="19" y2="12"/>
            <polyline points="12 5 19 12 12 19"/>
          </svg>
        </button>
      </div>
    </template>
    
    <!-- 测验完成 -->
    <template v-else>
      <div class="quiz-result">
        <div class="result-icon">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
            <polyline points="22 4 12 14.01 9 11.01"/>
          </svg>
        </div>
        <h2 class="result-title">测验完成！</h2>
        <div class="result-score">
          <span class="score-number">{{ correctCount }}</span>
          <span class="score-divider">/</span>
          <span class="score-total">{{ totalQuestions }}</span>
        </div>
        <p class="result-text">
          {{ correctCount === totalQuestions ? '太棒了！全部正确！' : 
             correctCount >= totalQuestions / 2 ? '做得不错，继续加油！' : 
             '别灰心，复习一下再来！' }}
        </p>
        
        <button 
          class="btn-primary" 
          :disabled="isGeneratingFlashcards"
          @click="emit('start-flashcards')"
        >
          {{ isGeneratingFlashcards ? '生成闪卡中...' : '复习与记忆' }}
          <span v-if="isGeneratingFlashcards" class="btn-spinner"></span>
          <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="2" y="3" width="20" height="14" rx="2" ry="2"/>
            <line x1="8" y1="21" x2="16" y2="21"/>
            <line x1="12" y1="17" x2="12" y2="21"/>
          </svg>
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.quiz-view {
  padding: 1.5rem;
}

.quiz-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--glass-border);
}

.quiz-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--text-primary);
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.quiz-title svg {
  color: var(--accent);
}

.quiz-progress {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.progress-text {
  font-size: 0.9rem;
  color: var(--text-secondary);
  font-weight: 500;
}

.progress-bar {
  width: 100px;
  height: 6px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: var(--accent);
  border-radius: 3px;
  transition: width 0.3s ease;
}

.question-container {
  margin-bottom: 1rem;
}

.question-text {
  font-size: 1.1rem;
  font-weight: 500;
  color: var(--text-primary);
  margin-bottom: 1.25rem;
  line-height: 1.6;
}

.options-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.option-btn {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 1rem;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--glass-border);
  border-radius: 0.75rem;
  color: var(--text-primary);
  text-align: left;
  cursor: pointer;
  transition: all 0.2s ease;
}

.option-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.2);
}

.option-btn.selected {
  border-color: var(--accent);
  background: rgba(59, 130, 246, 0.1);
}

.option-btn.correct {
  border-color: #22c55e;
  background: rgba(34, 197, 94, 0.15);
}

.option-btn.wrong {
  border-color: #ef4444;
  background: rgba(239, 68, 68, 0.15);
}

.option-btn:disabled {
  cursor: default;
}

.option-letter {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 0.375rem;
  font-weight: 600;
  font-size: 0.9rem;
  flex-shrink: 0;
}

.option-text {
  flex: 1;
}

.option-icon {
  font-size: 1.25rem;
  flex-shrink: 0;
}

.explanation {
  margin-top: 1.25rem;
  padding: 1rem;
  background: rgba(59, 130, 246, 0.1);
  border: 1px solid rgba(59, 130, 246, 0.2);
  border-radius: 0.75rem;
}

.explanation-label {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--accent);
  margin-bottom: 0.25rem;
}

.explanation-text {
  color: var(--text-secondary);
  line-height: 1.6;
}

.quiz-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid var(--glass-border);
}

.quiz-actions button {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

/* 测验结果样式 */
.quiz-result {
  text-align: center;
  padding: 2rem 1rem;
}

.result-icon {
  width: 80px;
  height: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 1rem;
  background: rgba(34, 197, 94, 0.1);
  border-radius: 50%;
  color: #4ade80;
}

.result-title {
  font-size: 1.5rem;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 1rem;
}

.result-score {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 0.25rem;
  margin-bottom: 0.75rem;
}

.score-number {
  font-size: 3rem;
  font-weight: 700;
  color: var(--accent);
}

.score-divider {
  font-size: 2rem;
  color: var(--text-secondary);
}

.score-total {
  font-size: 2rem;
  color: var(--text-secondary);
}

.result-text {
  color: var(--text-secondary);
  margin-bottom: 1.5rem;
}

.btn-spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>
