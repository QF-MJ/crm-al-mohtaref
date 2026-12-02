import { http, HttpResponse, delay } from 'msw'
import { env } from '@/lib/env'
import {
  CAMPAIGN_STATUSES,
  type CampaignDetailsDto,
  type CampaignListItemDto,
  type CampaignStatus,
} from '@/features/campaigns'

// محاكاة مطابقة للباك الفعلي (CampaignsController في فرع get-campaign):
// - GET /campaigns يعيد مصفوفة عادية، ويجلب PageSize + 1 صفاً مثل CampaignRepository.GetAll
// - الحالة تُعاد بالاسم العربي، والفلترة بالعنوان الكامل واسم المسار وقيمة الـ enum
// - PATCH /campaigns/{id}/status لمدير التسويق أو مدير الإدارة فقط

const guid = (suffix: number) => `00000000-0000-0000-0000-${String(suffix).padStart(12, '0')}`
const PAGE_SIZE = 20

// لم تعد الواجهة تطلبها من lookups (الباك لا يدعمها)، تبقى لـ users.handlers فقط
export const campaignStatuses = CAMPAIGN_STATUSES.map((status, index) => ({
  id: guid(601 + index),
  name: status,
}))
export const platforms = [
  { id: guid(701), name: 'Facebook' },
  { id: guid(702), name: 'Instagram' },
]

// نفس النصوص في CampaignStatusExtensions.ToArabicName بالباك
const ARABIC_STATUS: Record<CampaignStatus, string> = {
  New: 'جديدة',
  Approved: 'معتمدة',
  InProgress: 'قيد التنفيذ',
  Completed: 'مكتملة',
  NeedsModification: 'تحتاج إلى تعديل',
  Cancelled: 'ملغاة',
  Rejected: 'مرفوضة',
}

// نفس أسماء المسارات في lookups (users.handlers)
const TRACKS = ['البرمجة للأطفال', 'اللغة الإنجليزية للأطفال']

interface MockCampaign {
  id: string
  title: string
  description: string
  url: string
  budget: number
  trackName: string
  status: CampaignStatus
  platformsNames: string[]
}

// 26 حملة لتجربة الانتقال للصفحة الثانية، بنفس نمط عناوين الباك "المسار_السنة_الشهر_اليوم"
const campaigns: MockCampaign[] = Array.from({ length: 26 }, (_, index) => {
  const track = TRACKS[index % TRACKS.length]
  const month = String((index % 12) + 1).padStart(2, '0')
  return {
    id: guid(900 + index),
    title: `${index % 2 === 0 ? 'برمجة' : 'انجليزي'}_2026_${month}_${String(index + 1).padStart(2, '0')}`,
    description: `بيانات تجريبية ${index + 1}`,
    url: `https://example.com/campaign-${index + 1}`,
    budget: Math.round((500 + index * 173.37) * 100) / 100,
    trackName: track,
    status: CAMPAIGN_STATUSES[index % CAMPAIGN_STATUSES.length],
    platformsNames: index % 3 === 0 ? ['Facebook'] : ['Facebook', 'Instagram'],
  }
})

// تغييرات الحالة تُحفظ في localStorage حتى تبقى بعد إعادة تحميل الصفحة،
// كما يفعل الباك الحقيقي (بيانات الـ mock نفسها تعيش في ذاكرة الصفحة فقط)
const STATUS_STORAGE_KEY = 'crm-mock-campaign-statuses'

function readSavedStatuses(): Record<string, CampaignStatus> {
  try {
    return JSON.parse(localStorage.getItem(STATUS_STORAGE_KEY) ?? '{}')
  } catch {
    return {}
  }
}

for (const [id, status] of Object.entries(readSavedStatuses())) {
  const campaign = campaigns.find((item) => item.id === id)
  if (campaign && CAMPAIGN_STATUSES.includes(status)) campaign.status = status
}

function saveStatus(id: string, status: CampaignStatus) {
  localStorage.setItem(STATUS_STORAGE_KEY, JSON.stringify({ ...readSavedStatuses(), [id]: status }))
}

const toListItem = (campaign: MockCampaign): CampaignListItemDto => ({
  id: campaign.id,
  title: campaign.title,
  budget: campaign.budget,
  trackName: campaign.trackName,
  campaignStatus: ARABIC_STATUS[campaign.status],
})

const notFound = () =>
  HttpResponse.json({ status: 404, message: 'الحملة غير موجودة' }, { status: 404 })

// صلاحية الإدارة: نقرأ أزواج (قسم:دور) من التوكن الوهمي المحفوظ في الجلسة
function canManage(request: Request) {
  const token = request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '') ?? ''
  try {
    const session = JSON.parse(localStorage.getItem('crm-session') ?? 'null')
    const permissions: { departmentName: string; roleName: string }[] =
      session?.state?.user?.permissions ?? []
    if (!token) return false
    return permissions.some(
      (pair) =>
        pair.roleName === 'مدير' &&
        (pair.departmentName === 'التسويق' || pair.departmentName === 'الإدارة'),
    )
  } catch {
    return false
  }
}

export const campaignsHandlers = [
  http.get(`${env.apiUrl}/campaigns`, async ({ request }) => {
    await delay(200)
    const params = new URL(request.url).searchParams
    const pageNumber = Math.max(1, Number(params.get('pageNumber')) || 1)
    const title = params.get('title')
    const trackName = params.get('trackName')
    const status = params.get('campaignStatus')

    // نفس سلوك الباك: مطابقة تامة للعنوان واسم المسار
    const filtered = campaigns.filter(
      (campaign) =>
        (!title || campaign.title === title) &&
        (!trackName || campaign.trackName === trackName) &&
        (!status || campaign.status === status),
    )

    const start = (pageNumber - 1) * PAGE_SIZE
    return HttpResponse.json(filtered.slice(start, start + PAGE_SIZE + 1).map(toListItem))
  }),

  http.get(`${env.apiUrl}/campaigns/:campaignId`, async ({ params }) => {
    await delay(150)
    const campaign = campaigns.find((item) => item.id === params.campaignId)
    if (!campaign) return notFound()
    const body: CampaignDetailsDto = {
      ...toListItem(campaign),
      description: campaign.description,
      url: campaign.url,
      createdByUserFullName: 'أمجد عاشور',
      platformsNames: campaign.platformsNames,
    }
    return HttpResponse.json(body)
  }),

  http.patch(`${env.apiUrl}/campaigns/:campaignId/status`, async ({ params, request }) => {
    await delay(250)
    if (!canManage(request)) {
      return HttpResponse.json({ status: 403, message: 'ليس لديك صلاحية' }, { status: 403 })
    }
    const campaign = campaigns.find((item) => item.id === params.campaignId)
    if (!campaign) return notFound()
    const body = (await request.json().catch(() => null)) as { status?: string } | null
    if (!body?.status || !CAMPAIGN_STATUSES.includes(body.status as CampaignStatus)) {
      return HttpResponse.json({ status: 400, message: 'حالة الحملة غير صالحة' }, { status: 400 })
    }
    campaign.status = body.status as CampaignStatus
    saveStatus(campaign.id, campaign.status)
    return new HttpResponse(null, { status: 204 })
  }),
]
