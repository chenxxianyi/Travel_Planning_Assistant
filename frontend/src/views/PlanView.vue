<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import {
  Banknote,
  CalendarDays,
  Copy,
  Download,
  Image,
  Pencil,
  PlaneTakeoff,
  Plus,
  Sparkles,
  Trash2,
  Share2,
} from 'lucide-vue-next'
import DayPlanCard from '../components/DayPlanCard.vue'
import SectionTitle from '../components/SectionTitle.vue'
import { useTravelStore } from '../stores/travel'
import { useUiStore } from '../stores/ui'
import type { ActivityDraftInput, BudgetTemplateKey } from '../types/travel'
import { downloadPlanShareCardPng, downloadPlanShareCardSvg, sharePlanText } from '../utils/exportPlan'

const travelStore = useTravelStore()
const uiStore = useUiStore()

const {
  activeDraftId,
  appError,
  budgetSummary,
  currentPlan,
  dayPlans,
  drafts,
  expandedDayId,
  formErrors,
  generating,
  planForm,
  saving,
  totalBudget,
} = storeToRefs(travelStore)

const editorDayId = ref(0)
const draggingIndex = ref<number | null>(null)
const newActivity = reactive<ActivityDraftInput>({
  time: '',
  name: '',
  location: '',
})

const budgetTemplates: Array<{ key: BudgetTemplateKey; label: string }> = [
  { key: 'budget', label: '省钱模式' },
  { key: 'balanced', label: '均衡模式' },
  { key: 'comfort', label: '舒适模式' },
]

const selectedEditorDay = computed(() => dayPlans.value.find((item) => item.id === editorDayId.value) ?? null)

watch(
  dayPlans,
  (plans) => {
    if (!plans.some((item) => item.id === editorDayId.value)) {
      editorDayId.value = plans[0]?.id ?? 0
    }
  },
  { immediate: true, deep: true },
)

const updateStringField = (key: 'destination' | 'startDate' | 'pace', value: string) => {
  travelStore.setPlanField(key, value)
}

const updateNumberField = (key: 'days' | 'budget', value: number) => {
  travelStore.setPlanField(key, Number.isNaN(value) ? 0 : value)
}

const toggleDay = (dayId: number) => {
  travelStore.setExpandedDay(dayId)
}

const selectEditorDay = (dayId: number) => {
  editorDayId.value = dayId
  travelStore.setExpandedDay(dayId)
}

const switchDraft = async (draftId: string) => {
  await travelStore.switchDraft(draftId)
}

const createDraft = async () => {
  await travelStore.createDraft()
}

const duplicateDraft = async (draftId: string) => {
  await travelStore.duplicateDraft(draftId)
}

const renameDraft = async (draftId: string, currentName: string) => {
  const nextName = window.prompt('请输入新草稿名称', currentName)
  if (nextName === null) {
    return
  }
  await travelStore.renameDraft(draftId, nextName)
}

const deleteDraft = async (draftId: string) => {
  const confirmed = window.confirm('确认删除这个草稿吗？')
  if (!confirmed) {
    return
  }
  await travelStore.deleteDraft(draftId)
}

const generatePlan = async () => {
  await travelStore.generatePlanFromForm()
}

const savePlan = async () => {
  await travelStore.saveCurrentPlan()
}

const addActivity = async () => {
  if (!selectedEditorDay.value) {
    return
  }

  const added = await travelStore.addActivity(selectedEditorDay.value.id, newActivity)
  if (added) {
    newActivity.time = ''
    newActivity.name = ''
    newActivity.location = ''
  }
}

const updateActivityField = async (
  dayId: number,
  activityId: number,
  field: keyof ActivityDraftInput,
  value: string,
) => {
  await travelStore.updateActivity(dayId, activityId, { [field]: value })
}

const removeActivity = async (dayId: number, activityId: number) => {
  await travelStore.removeActivity(dayId, activityId)
}

const onActivityDragStart = (index: number, event: DragEvent) => {
  draggingIndex.value = index
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', String(index))
  }
}

const onActivityDrop = async (index: number) => {
  if (!selectedEditorDay.value || draggingIndex.value === null) {
    return
  }
  const from = draggingIndex.value
  draggingIndex.value = null
  await travelStore.reorderActivities(selectedEditorDay.value.id, from, index)
}

const onActivityDragEnd = () => {
  draggingIndex.value = null
}

const updateBudgetItem = async (index: number, value: string) => {
  await travelStore.updateBudgetItemValue(index, Number(value))
}

const applyBudgetTemplate = async (key: BudgetTemplateKey) => {
  await travelStore.applyBudgetTemplate(key)
}

const exportShareCardSvg = () => {
  downloadPlanShareCardSvg(currentPlan.value, totalBudget.value)
  uiStore.notify('success', '矢量图已下载。')
}

const exportShareCardPng = async () => {
  try {
    await downloadPlanShareCardPng(currentPlan.value, totalBudget.value)
    uiStore.notify('success', '位图已下载。')
  } catch {
    uiStore.notify('error', '图片导出失败。')
  }
}

const sharePlan = async () => {
  try {
    const shared = await sharePlanText(currentPlan.value, totalBudget.value)
    if (!shared) {
      uiStore.notify('info', '当前设备不支持系统分享。')
      return
    }
    uiStore.notify('success', '行程分享成功。')
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      uiStore.notify('info', '已取消分享。')
      return
    }
    uiStore.notify('error', '分享失败。')
  }
}
</script>

<template>
  <div class="space-y-6 px-5 pb-6 pt-5">
    <header class="rounded-[2rem] bg-slate-900 px-5 pb-5 pt-6 text-white">
      <p class="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300">
        <PlaneTakeoff class="h-3.5 w-3.5" />
        当前草稿
      </p>
      <h1 class="mt-2 text-2xl font-extrabold">{{ currentPlan.destination }}</h1>
      <p class="mt-2 text-sm text-slate-300">节奏：{{ currentPlan.pace }} ｜ {{ currentPlan.startDate }} 至 {{ currentPlan.endDate }}</p>
      <div class="mt-4 grid grid-cols-2 gap-2">
        <div class="rounded-2xl bg-white/10 px-3 py-3">
          <p class="text-[11px] font-semibold text-slate-300">天数</p>
          <p class="mt-1 text-lg font-bold">{{ dayPlans.length || 0 }}</p>
        </div>
        <div class="rounded-2xl bg-white/10 px-3 py-3">
          <p class="text-[11px] font-semibold text-slate-300">总预算</p>
          <p class="mt-1 text-lg font-bold">¥{{ totalBudget }}</p>
        </div>
      </div>
    </header>

    <section class="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
      <SectionTitle title="草稿工作区" subtitle="切换、新建、复制、重命名或删除草稿" />
      <div class="space-y-2">
        <article
          v-for="draft in drafts"
          :key="draft.id"
          class="rounded-2xl border p-3 transition"
          :class="
            activeDraftId === draft.id
              ? 'border-emerald-300 bg-emerald-50/60'
              : 'border-slate-200 bg-white hover:border-slate-300'
          "
        >
          <button type="button" class="w-full text-left" @click="switchDraft(draft.id)">
            <p class="text-sm font-bold text-slate-900">{{ draft.destination }}</p>
            <p class="mt-1 text-xs font-medium text-slate-500">{{ draft.startDate }} 至 {{ draft.endDate }} · {{ draft.dayPlans.length }} 天</p>
          </button>
          <div class="mt-2 flex items-center gap-1">
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600"
              @click.stop="duplicateDraft(draft.id)"
            >
              <Copy class="h-3 w-3" />
              复制
            </button>
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600"
              @click.stop="renameDraft(draft.id, draft.destination)"
            >
              <Pencil class="h-3 w-3" />
              重命名
            </button>
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700"
              @click.stop="deleteDraft(draft.id)"
            >
              <Trash2 class="h-3 w-3" />
              删除
            </button>
          </div>
        </article>
      </div>
      <button
        type="button"
        class="mt-3 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
        @click="createDraft"
      >
        <Plus class="h-3.5 w-3.5" />
        新建草稿
      </button>
    </section>

    <section class="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
      <SectionTitle title="行程生成器" subtitle="按你的约束重新生成草稿" />
      <div class="space-y-3">
        <label class="block">
          <span class="text-xs font-semibold text-slate-600">目的地</span>
          <input
            :value="planForm.destination"
            type="text"
            class="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-400"
            placeholder="例如：京都"
            @input="updateStringField('destination', ($event.target as HTMLInputElement).value)"
          />
          <p v-if="formErrors.destination" class="mt-1 text-xs font-semibold text-rose-600">{{ formErrors.destination }}</p>
        </label>

        <div class="grid grid-cols-2 gap-3">
          <label class="block">
            <span class="text-xs font-semibold text-slate-600">出发日期</span>
            <input
              :value="planForm.startDate"
              type="date"
              class="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-400"
              @input="updateStringField('startDate', ($event.target as HTMLInputElement).value)"
            />
            <p v-if="formErrors.startDate" class="mt-1 text-xs font-semibold text-rose-600">{{ formErrors.startDate }}</p>
          </label>
          <label class="block">
            <span class="text-xs font-semibold text-slate-600">天数（1-14）</span>
            <input
              :value="planForm.days"
              type="number"
              min="1"
              max="14"
              class="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-400"
              @input="updateNumberField('days', Number(($event.target as HTMLInputElement).value))"
            />
            <p v-if="formErrors.days" class="mt-1 text-xs font-semibold text-rose-600">{{ formErrors.days }}</p>
          </label>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <label class="block">
            <span class="text-xs font-semibold text-slate-600">预算</span>
            <input
              :value="planForm.budget"
              type="number"
              min="500"
              step="100"
              class="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-400"
              @input="updateNumberField('budget', Number(($event.target as HTMLInputElement).value))"
            />
            <p v-if="formErrors.budget" class="mt-1 text-xs font-semibold text-rose-600">{{ formErrors.budget }}</p>
          </label>
          <label class="block">
            <span class="text-xs font-semibold text-slate-600">节奏</span>
            <select
              :value="planForm.pace"
              class="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-400"
              @change="updateStringField('pace', ($event.target as HTMLSelectElement).value)"
            >
              <option value="悠闲">悠闲</option>
              <option value="均衡">均衡</option>
              <option value="紧凑">紧凑</option>
            </select>
            <p v-if="formErrors.pace" class="mt-1 text-xs font-semibold text-rose-600">{{ formErrors.pace }}</p>
          </label>
        </div>
      </div>
      <div class="mt-4 flex gap-2">
        <button
          type="button"
          class="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
          :disabled="generating"
          @click="generatePlan"
        >
          <Sparkles class="h-4 w-4" />
          {{ generating ? '生成中...' : '生成草稿' }}
        </button>
        <button
          type="button"
          class="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          :disabled="saving"
          @click="savePlan"
        >
          <CalendarDays class="h-4 w-4" />
          {{ saving ? '保存中...' : '保存草稿' }}
        </button>
      </div>
      <p v-if="appError" class="mt-2 text-xs font-semibold text-rose-600">{{ appError }}</p>
    </section>

    <section>
      <SectionTitle title="每日安排" subtitle="点击卡片展开具体活动" />
      <div v-if="generating" class="space-y-3">
        <div
          v-for="index in 2"
          :key="`skeleton-${index}`"
          class="animate-pulse rounded-3xl border border-slate-200 bg-white p-4"
        >
          <div class="h-4 w-1/3 rounded bg-slate-200"></div>
          <div class="mt-3 h-3 w-4/5 rounded bg-slate-100"></div>
          <div class="mt-2 h-3 w-2/3 rounded bg-slate-100"></div>
        </div>
      </div>
      <div v-else class="space-y-3">
        <DayPlanCard
          v-for="item in dayPlans"
          :key="item.id"
          :day-plan="item"
          :expanded="expandedDayId === item.id"
          @toggle="toggleDay"
        />
      </div>
    </section>

    <section class="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
      <SectionTitle title="活动编辑器" subtitle="支持拖拽排序、编辑与删除" />
      <div class="mb-3 flex flex-wrap gap-2">
        <button
          v-for="item in dayPlans"
          :key="`editor-${item.id}`"
          type="button"
          class="rounded-full border px-3 py-1 text-xs font-semibold transition"
          :class="
            editorDayId === item.id
              ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
          "
          @click="selectEditorDay(item.id)"
        >
          第 {{ item.day }} 天
        </button>
      </div>

      <div v-if="selectedEditorDay" class="space-y-3">
        <article
          v-for="(activity, index) in selectedEditorDay.activities"
          :key="`edit-${selectedEditorDay.id}-${activity.id}`"
          draggable="true"
          class="rounded-2xl border border-slate-200 bg-slate-50 p-3"
          :class="draggingIndex === index ? 'opacity-60' : ''"
          @dragstart="onActivityDragStart(index, $event)"
          @dragover.prevent
          @drop.prevent="onActivityDrop(index)"
          @dragend="onActivityDragEnd"
        >
          <div class="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">可拖拽调整顺序</div>
          <div class="grid grid-cols-3 gap-2">
            <input
              :value="activity.time"
              type="text"
              class="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium"
              @blur="
                updateActivityField(
                  selectedEditorDay.id,
                  activity.id,
                  'time',
                  ($event.target as HTMLInputElement).value,
                )
              "
            />
            <input
              :value="activity.name"
              type="text"
              class="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium"
              @blur="
                updateActivityField(
                  selectedEditorDay.id,
                  activity.id,
                  'name',
                  ($event.target as HTMLInputElement).value,
                )
              "
            />
            <input
              :value="activity.location"
              type="text"
              class="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium"
              @blur="
                updateActivityField(
                  selectedEditorDay.id,
                  activity.id,
                  'location',
                  ($event.target as HTMLInputElement).value,
                )
              "
            />
          </div>
          <div class="mt-2 flex justify-end">
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700"
              @click="removeActivity(selectedEditorDay.id, activity.id)"
            >
              <Trash2 class="h-3.5 w-3.5" />
              删除
            </button>
          </div>
        </article>

        <article class="rounded-2xl border border-dashed border-slate-300 bg-white p-3">
          <div class="grid grid-cols-3 gap-2">
            <input
              v-model="newActivity.time"
              type="text"
              placeholder="时间"
              class="rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-medium"
            />
            <input
              v-model="newActivity.name"
              type="text"
              placeholder="活动"
              class="rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-medium"
            />
            <input
              v-model="newActivity.location"
              type="text"
              placeholder="地点"
              class="rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-medium"
            />
          </div>
          <button
            type="button"
            class="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
            @click="addActivity"
          >
            <Plus class="h-3.5 w-3.5" />
            添加活动
          </button>
        </article>
      </div>
    </section>

    <section>
      <SectionTitle title="预算明细" subtitle="支持模板套用和逐项编辑" />
      <div class="mb-2 flex flex-wrap gap-2">
        <button
          v-for="template in budgetTemplates"
          :key="template.key"
          type="button"
          class="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700"
          @click="applyBudgetTemplate(template.key)"
        >
          {{ template.label }}
        </button>
      </div>
      <div class="space-y-2 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
        <div
          v-for="(item, index) in budgetSummary"
          :key="item.name"
          class="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-3 py-2.5"
        >
          <p class="inline-flex items-center gap-1 text-sm font-semibold text-slate-700">
            <Banknote class="h-3.5 w-3.5 text-emerald-600" />
            {{ item.name }}
          </p>
          <label class="inline-flex items-center gap-1 text-sm font-bold text-slate-900">
            ¥
            <input
              :value="item.value"
              type="number"
              min="0"
              step="10"
              class="w-24 rounded-lg border border-slate-200 bg-white px-2 py-1 text-right text-sm font-bold text-slate-900"
              @blur="updateBudgetItem(index, ($event.target as HTMLInputElement).value)"
            />
          </label>
        </div>
      </div>
    </section>

    <section class="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
      <SectionTitle title="导出与分享" subtitle="支持导出两种图片格式和系统分享" />
      <div class="grid grid-cols-3 gap-2">
        <button
          type="button"
          class="inline-flex items-center justify-center gap-1 rounded-2xl border border-slate-200 bg-white px-2 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          @click="exportShareCardSvg"
        >
          <Download class="h-4 w-4" />
          矢量图
        </button>
        <button
          type="button"
          class="inline-flex items-center justify-center gap-1 rounded-2xl border border-slate-200 bg-white px-2 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          @click="exportShareCardPng"
        >
          <Image class="h-4 w-4" />
          位图
        </button>
        <button
          type="button"
          class="inline-flex items-center justify-center gap-1 rounded-2xl bg-emerald-600 px-2 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
          @click="sharePlan"
        >
          <Share2 class="h-4 w-4" />
          分享
        </button>
      </div>
    </section>
  </div>
</template>
