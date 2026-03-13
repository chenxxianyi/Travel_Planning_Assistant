import type { PlanFormErrors, PlanFormInput } from '../types/travel'

export const validatePlanForm = (input: PlanFormInput): PlanFormErrors => {
  const errors: PlanFormErrors = {}

  if (!input.destination.trim()) {
    errors.destination = '请输入目的地。'
  }

  if (!input.startDate) {
    errors.startDate = '请选择出发日期。'
  }

  if (!Number.isFinite(input.days) || input.days < 1 || input.days > 14) {
    errors.days = '行程天数需在 1 到 14 天之间。'
  }

  if (!Number.isFinite(input.budget) || input.budget < 500) {
    errors.budget = '预算至少为 500。'
  }

  if (!input.pace.trim()) {
    errors.pace = '请选择行程节奏。'
  }

  return errors
}
