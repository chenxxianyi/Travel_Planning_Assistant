import { defineStore } from 'pinia'
import { travelApi } from '../api/travelApi'
import type {
  ActivityDraftInput,
  BudgetItem,
  BudgetTemplateKey,
  DayActivity,
  DayPlan,
  Destination,
  ItineraryPlan,
  PlanFormErrors,
  PlanFormInput,
  TripHistoryItem,
} from '../types/travel'
import { validatePlanForm } from '../utils/validators'
import { useUiStore } from './ui'

type TravelState = {
  initialized: boolean
  bootstrapping: boolean
  generating: boolean
  saving: boolean
  appError: string
  destinations: Destination[]
  quickFilters: string[]
  exploreQuery: string
  drafts: ItineraryPlan[]
  activeDraftId: string
  currentPlan: ItineraryPlan
  expandedDayId: number
  planForm: PlanFormInput
  formErrors: PlanFormErrors
  profileTags: string[]
  tripHistory: TripHistoryItem[]
}

type ActionOptions = {
  notify?: boolean
}

const BUDGET_TEMPLATE_RATIOS: Record<BudgetTemplateKey, number[]> = {
  budget: [0.2, 0.3, 0.3, 0.2],
  balanced: [0.25, 0.4, 0.2, 0.15],
  comfort: [0.2, 0.5, 0.18, 0.12],
}

const initialPlanForm: PlanFormInput = {
  destination: '京都',
  startDate: '2026-04-06',
  days: 5,
  budget: 1500,
  pace: '悠闲',
}

const getFallbackPlan = (): ItineraryPlan => ({
  id: 'draft-fallback',
  destination: initialPlanForm.destination,
  startDate: initialPlanForm.startDate,
  endDate: '2026-04-10',
  pace: initialPlanForm.pace,
  dayPlans: [],
  budgetSummary: [],
})

const clonePlan = (plan: ItineraryPlan): ItineraryPlan => JSON.parse(JSON.stringify(plan)) as ItineraryPlan

const normalizeActivity = (value: ActivityDraftInput): ActivityDraftInput => ({
  time: value.time.trim(),
  name: value.name.trim(),
  location: value.location.trim(),
})

const getNextActivityId = (activities: DayActivity[]) =>
  activities.reduce((max, item) => Math.max(max, item.id), 0) + 1

const cloneActivities = (activities: DayActivity[]): DayActivity[] => activities.map((item) => ({ ...item }))

const buildDraftId = () => `draft-${Date.now()}-${Math.floor(Math.random() * 1000)}`

const preserveAndMigrateDayPlans = (current: ItineraryPlan, generated: ItineraryPlan) => {
  const isSameDestination =
    current.destination.trim().toLowerCase() === generated.destination.trim().toLowerCase()

  if (!isSameDestination) {
    return { mergedPlan: generated, migratedCount: 0 }
  }

  const mergedDayPlans = generated.dayPlans.map((day, index) => {
    const currentDay = current.dayPlans[index]
    if (!currentDay) {
      return day
    }

    return {
      ...day,
      title: currentDay.title || day.title,
      activities: cloneActivities(currentDay.activities),
    }
  })

  let migratedCount = 0
  if (current.dayPlans.length > generated.dayPlans.length && mergedDayPlans.length > 0) {
    const overflow = current.dayPlans.slice(generated.dayPlans.length)
    const targetDay = mergedDayPlans[mergedDayPlans.length - 1]

    overflow.forEach((day) => {
      day.activities.forEach((activity) => {
        targetDay.activities.push({
          ...activity,
          id: getNextActivityId(targetDay.activities),
          name: `${activity.name}（由第 ${day.day} 天迁移）`,
        })
        migratedCount += 1
      })
    })
  }

  return {
    mergedPlan: {
      ...generated,
      dayPlans: mergedDayPlans,
    },
    migratedCount,
  }
}

const buildPlanFormFromPlan = (plan: ItineraryPlan): PlanFormInput => ({
  destination: plan.destination,
  startDate: plan.startDate,
  days: Math.max(1, plan.dayPlans.length || 1),
  budget: plan.budgetSummary.reduce((sum, item) => sum + item.value, 0) || initialPlanForm.budget,
  pace: plan.pace || initialPlanForm.pace,
})

export const useTravelStore = defineStore('travel', {
  state: (): TravelState => ({
    initialized: false,
    bootstrapping: false,
    generating: false,
    saving: false,
    appError: '',
    destinations: [],
    quickFilters: [],
    exploreQuery: '',
    drafts: [],
    activeDraftId: '',
    currentPlan: getFallbackPlan(),
    expandedDayId: 0,
    planForm: { ...initialPlanForm },
    formErrors: {},
    profileTags: [],
    tripHistory: [],
  }),

  getters: {
    filteredDestinations(state): Destination[] {
      const keyword = state.exploreQuery.trim().toLowerCase()
      if (!keyword) {
        return state.destinations
      }

      return state.destinations.filter((item) => {
        const inName = item.name.toLowerCase().includes(keyword)
        const inRegion = item.region.toLowerCase().includes(keyword)
        const inTags = item.tags.some((tag) => tag.toLowerCase().includes(keyword))
        return inName || inRegion || inTags
      })
    },

    dayPlans(state): DayPlan[] {
      return state.currentPlan.dayPlans
    },

    budgetSummary(state): BudgetItem[] {
      return state.currentPlan.budgetSummary
    },

    totalBudget(state): number {
      return state.currentPlan.budgetSummary.reduce((sum, item) => sum + item.value, 0)
    },
  },

  actions: {
    updateDraftsWithCurrentPlan() {
      if (!this.activeDraftId) {
        return
      }

      const nextDrafts = this.drafts.map((draft) =>
        draft.id === this.activeDraftId ? clonePlan(this.currentPlan) : draft,
      )
      this.drafts = nextDrafts
    },

    async persistDrafts() {
      this.updateDraftsWithCurrentPlan()
      if (!this.activeDraftId) {
        return
      }
      await travelApi.persistDraftBundle(this.drafts, this.activeDraftId)
    },

    applyCurrentPlanById(draftId: string) {
      const draft = this.drafts.find((item) => item.id === draftId)
      if (!draft) {
        return false
      }

      this.activeDraftId = draftId
      this.currentPlan = clonePlan(draft)
      this.expandedDayId = this.currentPlan.dayPlans[0]?.id ?? 0
      this.planForm = buildPlanFormFromPlan(this.currentPlan)
      return true
    },

    async initializeAppData() {
      if (this.initialized || this.bootstrapping) {
        return
      }

      const uiStore = useUiStore()
      this.bootstrapping = true
      this.appError = ''

      try {
        const [destinations, quickFilters, draftBundle, profile] = await Promise.all([
          travelApi.fetchDestinations(),
          travelApi.fetchQuickFilters(),
          travelApi.fetchDraftBundle(),
          travelApi.fetchProfile(),
        ])

        this.destinations = destinations
        this.quickFilters = quickFilters
        this.drafts = draftBundle.drafts
        this.activeDraftId = draftBundle.activeDraftId
        if (!this.applyCurrentPlanById(this.activeDraftId) && this.drafts[0]) {
          this.applyCurrentPlanById(this.drafts[0].id)
        }
        this.profileTags = profile.tags
        this.tripHistory = profile.history
        this.initialized = true
      } catch (error) {
        this.appError = error instanceof Error ? error.message : '初始化应用数据失败。'
        uiStore.notify('error', this.appError)
      } finally {
        this.bootstrapping = false
      }
    },

    async switchDraft(draftId: string) {
      const uiStore = useUiStore()
      if (draftId === this.activeDraftId) {
        return true
      }

      await this.persistDrafts()
      const switched = this.applyCurrentPlanById(draftId)
      if (!switched) {
        uiStore.notify('error', '未找到该草稿。')
        return false
      }

      await this.persistDrafts()
      uiStore.notify('info', '已切换草稿。')
      return true
    },

    async createDraft() {
      const uiStore = useUiStore()
      await this.persistDrafts()

      const nextDraft: ItineraryPlan = {
        ...clonePlan(this.currentPlan),
        id: buildDraftId(),
        destination: '新建行程草稿',
      }

      this.drafts = [nextDraft, ...this.drafts]
      this.activeDraftId = nextDraft.id
      this.currentPlan = clonePlan(nextDraft)
      this.expandedDayId = this.currentPlan.dayPlans[0]?.id ?? 0
      this.planForm = buildPlanFormFromPlan(this.currentPlan)
      await this.persistDrafts()
      uiStore.notify('success', '已创建新草稿。')
      return true
    },

    async duplicateDraft(draftId: string) {
      const uiStore = useUiStore()
      const source = this.drafts.find((item) => item.id === draftId)
      if (!source) {
        uiStore.notify('error', '未找到该草稿。')
        return false
      }

      const duplicated: ItineraryPlan = {
        ...clonePlan(source),
        id: buildDraftId(),
        destination: `${source.destination}（副本）`,
      }

      this.drafts = [duplicated, ...this.drafts]
      this.activeDraftId = duplicated.id
      this.currentPlan = clonePlan(duplicated)
      this.expandedDayId = this.currentPlan.dayPlans[0]?.id ?? 0
      this.planForm = buildPlanFormFromPlan(this.currentPlan)
      await this.persistDrafts()
      uiStore.notify('success', '草稿复制成功。')
      return true
    },

    async renameDraft(draftId: string, name: string) {
      const uiStore = useUiStore()
      const nextName = name.trim()
      if (!nextName) {
        uiStore.notify('error', '草稿名称不能为空。')
        return false
      }

      const target = this.drafts.find((item) => item.id === draftId)
      if (!target) {
        uiStore.notify('error', '未找到该草稿。')
        return false
      }

      target.destination = nextName
      if (this.activeDraftId === draftId) {
        this.currentPlan.destination = nextName
        this.planForm.destination = nextName
      }

      await this.persistDrafts()
      uiStore.notify('success', '草稿重命名成功。')
      return true
    },

    async deleteDraft(draftId: string) {
      const uiStore = useUiStore()
      if (!this.drafts.some((item) => item.id === draftId)) {
        uiStore.notify('error', '未找到该草稿。')
        return false
      }

      let remaining = this.drafts.filter((item) => item.id !== draftId)
      if (remaining.length === 0) {
        remaining = [
          {
            ...getFallbackPlan(),
            id: buildDraftId(),
          },
        ]
      }

      this.drafts = remaining
      const nextActive = remaining.some((item) => item.id === this.activeDraftId)
        ? this.activeDraftId
        : remaining[0].id
      this.activeDraftId = nextActive
      this.applyCurrentPlanById(nextActive)
      await this.persistDrafts()
      uiStore.notify('info', '草稿已删除。')
      return true
    },

    setExploreQuery(query: string) {
      this.exploreQuery = query
    },

    setPlanField<K extends keyof PlanFormInput>(key: K, value: PlanFormInput[K]) {
      this.planForm[key] = value
      if (this.formErrors[key]) {
        delete this.formErrors[key]
      }
    },

    setExpandedDay(dayId: number) {
      this.expandedDayId = this.expandedDayId === dayId ? 0 : dayId
    },

    async generatePlanFromForm(options: ActionOptions = {}) {
      const uiStore = useUiStore()
      const notify = options.notify ?? true
      const validation = validatePlanForm(this.planForm)
      this.formErrors = validation

      if (Object.keys(validation).length > 0) {
        if (notify) {
          uiStore.notify('error', '请先修正表单错误。')
        }
        return false
      }

      this.generating = true
      this.appError = ''

      try {
        const generatedPlan = await travelApi.generatePlan(this.planForm)
        const { mergedPlan, migratedCount } = preserveAndMigrateDayPlans(this.currentPlan, generatedPlan)
        mergedPlan.id = this.activeDraftId || mergedPlan.id
        this.currentPlan = mergedPlan
        this.expandedDayId = mergedPlan.dayPlans[0]?.id ?? 0
        await this.persistDrafts()
        if (notify) {
          if (migratedCount > 0) {
            uiStore.notify('info', `有 ${migratedCount} 个活动已迁移到最后一天。`)
          }
          uiStore.notify('success', '行程草稿生成成功。')
        }
        return true
      } catch (error) {
        this.appError = error instanceof Error ? error.message : '生成行程失败。'
        if (notify) {
          uiStore.notify('error', this.appError)
        }
        return false
      } finally {
        this.generating = false
      }
    },

    async saveCurrentPlan(options: ActionOptions = {}) {
      const uiStore = useUiStore()
      const notify = options.notify ?? true
      this.saving = true
      this.appError = ''

      try {
        await this.persistDrafts()
        this.tripHistory = await travelApi.savePlan(this.currentPlan, this.tripHistory)
        if (notify) {
          uiStore.notify('success', '草稿已保存到历史记录。')
        }
        return true
      } catch (error) {
        this.appError = error instanceof Error ? error.message : '保存草稿失败。'
        if (notify) {
          uiStore.notify('error', this.appError)
        }
        return false
      } finally {
        this.saving = false
      }
    },

    async addDestinationToDraft(destinationId: number) {
      const uiStore = useUiStore()
      const destination = this.destinations.find((item) => item.id === destinationId)
      if (!destination) {
        uiStore.notify('error', '未找到目的地。')
        return false
      }

      this.setPlanField('destination', destination.name)
      this.setPlanField('days', destination.days)

      const generated = await this.generatePlanFromForm({ notify: false })
      if (!generated) {
        uiStore.notify('error', '加入草稿失败。')
        return false
      }

      uiStore.notify('success', `已将“${destination.name}”加入草稿。`)
      return true
    },

    async addActivity(dayId: number, input: ActivityDraftInput) {
      const uiStore = useUiStore()
      const normalized = normalizeActivity(input)
      if (!normalized.time || !normalized.name || !normalized.location) {
        uiStore.notify('error', '请完整填写时间、活动和地点。')
        return false
      }

      const day = this.currentPlan.dayPlans.find((item) => item.id === dayId)
      if (!day) {
        uiStore.notify('error', '未找到当天行程。')
        return false
      }

      day.activities.push({
        id: getNextActivityId(day.activities),
        ...normalized,
      })

      await this.persistDrafts()
      uiStore.notify('success', '活动已添加。')
      return true
    },

    async updateActivity(dayId: number, activityId: number, patch: Partial<ActivityDraftInput>) {
      const day = this.currentPlan.dayPlans.find((item) => item.id === dayId)
      if (!day) {
        return false
      }

      const activity = day.activities.find((item) => item.id === activityId)
      if (!activity) {
        return false
      }

      const merged = normalizeActivity({
        time: patch.time ?? activity.time,
        name: patch.name ?? activity.name,
        location: patch.location ?? activity.location,
      })

      activity.time = merged.time
      activity.name = merged.name
      activity.location = merged.location
      await this.persistDrafts()
      return true
    },

    async reorderActivities(dayId: number, fromIndex: number, toIndex: number) {
      const uiStore = useUiStore()
      const day = this.currentPlan.dayPlans.find((item) => item.id === dayId)
      if (!day) {
        return false
      }

      if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) {
        return true
      }
      if (fromIndex >= day.activities.length || toIndex >= day.activities.length) {
        return false
      }

      const [moved] = day.activities.splice(fromIndex, 1)
      day.activities.splice(toIndex, 0, moved)
      await this.persistDrafts()
      uiStore.notify('info', '活动顺序已更新。')
      return true
    },

    async removeActivity(dayId: number, activityId: number) {
      const uiStore = useUiStore()
      const day = this.currentPlan.dayPlans.find((item) => item.id === dayId)
      if (!day) {
        uiStore.notify('error', '未找到当天行程。')
        return false
      }

      day.activities = day.activities.filter((item) => item.id !== activityId)
      await this.persistDrafts()
      uiStore.notify('info', '活动已删除。')
      return true
    },

    async updateBudgetItemValue(index: number, value: number) {
      const item = this.currentPlan.budgetSummary[index]
      if (!item) {
        return false
      }

      item.value = Math.max(0, Math.round(Number.isFinite(value) ? value : 0))
      this.planForm.budget = this.totalBudget
      await this.persistDrafts()
      return true
    },

    async applyBudgetTemplate(template: BudgetTemplateKey) {
      const uiStore = useUiStore()
      const ratios = BUDGET_TEMPLATE_RATIOS[template]
      if (!ratios || this.currentPlan.budgetSummary.length === 0) {
        return false
      }

      const baseBudget = Math.max(500, Math.round(this.planForm.budget || this.totalBudget || 1000))
      const nextValues = this.currentPlan.budgetSummary.map((_, index) =>
        Math.round(baseBudget * (ratios[index] ?? ratios[ratios.length - 1])),
      )
      const sum = nextValues.reduce((acc, value) => acc + value, 0)
      const diff = baseBudget - sum
      if (nextValues.length > 0) {
        nextValues[nextValues.length - 1] += diff
      }

      this.currentPlan.budgetSummary = this.currentPlan.budgetSummary.map((item, index) => ({
        ...item,
        value: Math.max(0, nextValues[index] ?? item.value),
      }))

      this.planForm.budget = this.totalBudget
      await this.persistDrafts()
      uiStore.notify('success', '预算模板已应用。')
      return true
    },
  },
})
