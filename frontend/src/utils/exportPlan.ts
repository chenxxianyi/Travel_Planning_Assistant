import type { ItineraryPlan } from '../types/travel'

const CARD_WIDTH = 1080
const CARD_HEIGHT = 1920

const escapeXml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')

const sanitizeFileBase = (name: string) =>
  name.replace(/[\\/:*?"<>|]/g, '-').trim() || '行程卡片'

const triggerDownload = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

const buildShareCardSvg = (plan: ItineraryPlan, totalBudget: number): string => {
  const highlights = plan.dayPlans.slice(0, 5).map((item) => `第 ${item.day} 天：${item.title}`)
  const lines = [
    `目的地：${plan.destination}`,
    `日期：${plan.startDate} - ${plan.endDate}`,
    `节奏：${plan.pace}`,
    `天数：${plan.dayPlans.length} 天`,
    `预算：¥${totalBudget}`,
    ...highlights,
  ]

  const textNodes = lines
    .map((line, index) => {
      const y = 170 + index * 52
      return `<text x="64" y="${y}" font-size="32" fill="#0f172a" font-family="Manrope, Arial, sans-serif">${escapeXml(line)}</text>`
    })
    .join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${CARD_HEIGHT}" viewBox="0 0 ${CARD_WIDTH} ${CARD_HEIGHT}">
  <defs>
    <linearGradient id="bg" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0%" stop-color="#d1fae5"/>
      <stop offset="55%" stop-color="#e0f2fe"/>
      <stop offset="100%" stop-color="#f8fafc"/>
    </linearGradient>
  </defs>
  <rect width="${CARD_WIDTH}" height="${CARD_HEIGHT}" fill="url(#bg)"/>
  <rect x="44" y="44" width="992" height="1832" rx="42" fill="white" stroke="#cbd5e1" stroke-width="2"/>
  <text x="64" y="102" font-size="36" font-weight="700" fill="#059669" font-family="Manrope, Arial, sans-serif">旅行行程分享卡</text>
  ${textNodes}
  <text x="64" y="1840" font-size="24" fill="#64748b" font-family="Manrope, Arial, sans-serif">由旅行规划助手生成</text>
</svg>`
}

export const downloadPlanShareCardSvg = (plan: ItineraryPlan, totalBudget: number): string => {
  const svg = buildShareCardSvg(plan, totalBudget)
  const filename = `${sanitizeFileBase(plan.destination)}-分享卡.svg`
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
  triggerDownload(blob, filename)
  return filename
}

export const downloadPlanShareCardPng = async (plan: ItineraryPlan, totalBudget: number): Promise<string> => {
  const svg = buildShareCardSvg(plan, totalBudget)
  const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
  const svgUrl = URL.createObjectURL(svgBlob)

  const filename = `${sanitizeFileBase(plan.destination)}-分享卡.png`
  const image = new Image()
  image.decoding = 'sync'

  const loaded = new Promise<void>((resolve, reject) => {
    image.onload = () => resolve()
    image.onerror = () => reject(new Error('位图渲染失败。'))
  })

  image.src = svgUrl
  await loaded

  const canvas = document.createElement('canvas')
  canvas.width = CARD_WIDTH
  canvas.height = CARD_HEIGHT
  const context = canvas.getContext('2d')
  if (!context) {
    URL.revokeObjectURL(svgUrl)
    throw new Error('当前环境不支持画布能力。')
  }

  context.drawImage(image, 0, 0)
  URL.revokeObjectURL(svgUrl)

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (value) => {
        if (value) {
          resolve(value)
          return
        }
        reject(new Error('位图导出失败。'))
      },
      'image/png',
      1,
    )
  })

  triggerDownload(blob, filename)
  return filename
}

export const sharePlanText = async (plan: ItineraryPlan, totalBudget: number): Promise<boolean> => {
  if (!navigator.share) {
    return false
  }

  const summary = [
    `目的地：${plan.destination}`,
    `日期：${plan.startDate} - ${plan.endDate}`,
    `节奏：${plan.pace}`,
    `天数：${plan.dayPlans.length}`,
    `预算：¥${totalBudget}`,
  ].join('\n')

  await navigator.share({
    title: `${plan.destination} 行程`,
    text: summary,
  })
  return true
}
