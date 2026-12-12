import { http, HttpResponse, delay } from 'msw'
import { env } from '@/lib/env'
import { ensureSheet, MOCK_SPREADSHEET_TABS } from './sheets.handlers'
import {
  CAMPAIGN_STATUSES,
  type CampaignDetailsDto,
  type CampaignListItemDto,
  type CampaignStatus,
  type CampaignsPageDto,
  type CreateCampaignRequest,
  type UpdateCampaignRequest,
} from '@/features/campaigns'
import { campaignSheets, syncCampaignSheets } from './sheets.store'

// محاكاة مطابقة للباك الفعلي (CampaignsController في فرع get-campaign):
// - GET /campaigns يعيد { items, page: { pageNumber, hasNextPage } } مثل CampaignRepository.GetAllAsync
// - الحالة تُعاد بالاسم العربي، والفلترة بجزء من العنوان واسم المسار الكامل وقيمة الـ enum
// - POST /campaigns ينشئ حملة بحالة New ويعيد معرّفها
// - PATCH /campaigns/{id}/status لمدير الإدارة فقط، وهو الطريقة الوحيدة لتغيير الحالة
// - PUT /campaigns/{id} بلا حالة، ويُرفض (409) إلا إذا كانت الحملة New أو NeedsModification
// - PATCH /campaigns/{id}/spreadsheet { url }: "معتمدة" فقط، ثم "قيد التنفيذ" (UpdateSpreadsheetCommandHandler)
//   الرابط الذي يحتوي "not-shared" يحاكي ملفاً غير مشارك مع حساب الخدمة (403 من غوغل)
// - POST /campaigns/{id}/sheets/sync يضيف التبويبات الجديدة فقط (MOCK_SPREADSHEET_TABS)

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

// نفس معرّفات وأسماء المسارات في lookups (users.handlers)
const TRACKS = [
  { id: guid(301), name: 'البرمجة للأطفال' },
  { id: guid(302), name: 'اللغة الإنجليزية للأطفال' },
]

interface MockCampaign {
  id: string
  title: string
  description: string
  budget: number
  trackId: string
  status: CampaignStatus
  platformIds: string[]
  spreadsheetId?: string | null
  /** أسماء التبويبات بعد المزامنة (الشيتات نفسها في sheets.handlers) */
  sheetNames?: string[]
}

// 26 حملة لتجربة الانتقال للصفحة الثانية، بنفس نمط عناوين الباك "المسار_السنة_الشهر_اليوم"
const campaigns: MockCampaign[] = Array.from({ length: 26 }, (_, index) => {
  const track = TRACKS[index % TRACKS.length]
  const month = String((index % 12) + 1).padStart(2, '0')
  return {
    id: guid(900 + index),
    title: `${index % 2 === 0 ? 'برمجة' : 'انجليزي'}_2026_${month}_${String(index + 1).padStart(2, '0')}`,
    description: `بيانات تجريبية ${index + 1}`,
    budget: Math.round((500 + index * 173.37) * 100) / 100,
    trackId: track.id,
    status: CAMPAIGN_STATUSES[index % CAMPAIGN_STATUSES.length],
    platformIds: index % 3 === 0 ? [platforms[0].id] : platforms.map((platform) => platform.id),
  }
})

// التعديلات (الحالة وPUT) تُحفظ في localStorage حتى تبقى بعد إعادة تحميل الصفحة،
// كما يفعل الباك الحقيقي (بيانات الـ mock نفسها تعيش في ذاكرة الصفحة فقط)
const EDITS_STORAGE_KEY = 'crm-mock-campaign-edits'

function readSavedEdits(): Record<string, Partial<MockCampaign>> {
  try {
    return JSON.parse(localStorage.getItem(EDITS_STORAGE_KEY) ?? '{}')
  } catch {
    return {}
  }
}

// الحملات المنشأة في وضع الـ mock تُحفظ أيضاً، وتُضاف أول القائمة
const CREATED_STORAGE_KEY = 'crm-mock-campaigns-created'

function readCreated(): MockCampaign[] {
  try {
    const saved = JSON.parse(localStorage.getItem(CREATED_STORAGE_KEY) ?? '[]')
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

function saveCreated(campaign: MockCampaign) {
  localStorage.setItem(CREATED_STORAGE_KEY, JSON.stringify([campaign, ...readCreated()]))
}

campaigns.unshift(...readCreated())

for (const [id, edits] of Object.entries(readSavedEdits())) {
  const campaign = campaigns.find((item) => item.id === id)
  if (campaign) Object.assign(campaign, edits)
}

// حملة "قيد التنفيذ" جاهزة بملف وشيت، حتى تُجرّب صفحة الشيت مباشرة في وضع الـ mock
const demo = campaigns.find((item) => item.id === guid(902))
if (demo && demo.spreadsheetId === undefined) {
  demo.spreadsheetId = '1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789_demo'
  demo.sheetNames = ['Programming_Leads']
}

// الشيتات تعيش في الذاكرة: نعيد إنشاءها (بنفس المعرّفات) لكل حملة تمت مزامنتها
for (const campaign of campaigns) {
  for (const name of campaign.sheetNames ?? []) ensureSheet(campaign.id, name)
}

function saveEdits(campaign: MockCampaign) {
  const { id, ...edits } = campaign
  localStorage.setItem(EDITS_STORAGE_KEY, JSON.stringify({ ...readSavedEdits(), [id]: edits }))
}

const trackName = (trackId: string) => TRACKS.find((track) => track.id === trackId)?.name ?? null

export const findMockCampaign = (campaignId: unknown) =>
  campaigns.find((item) => item.id === campaignId)

// GET /lookups?include=Campaigns يعيد كل الحملات (LookupRepository.GetCampaignsAsync)
export const campaignLookupItems = () =>
  campaigns.map((campaign) => ({ id: campaign.id, name: campaign.title }))

// نفس شروط UpdateSpreadsheetCommandValidator
const SPREADSHEET_URL = /^https:\/\/docs\.google\.com\/spreadsheets\/(?:u\/\d+\/)?d\/([a-zA-Z0-9_-]{20,})(?:\/|$|\?|#)/i

const toListItem = (campaign: MockCampaign): CampaignListItemDto => ({
  id: campaign.id,
  title: campaign.title,
  budget: campaign.budget,
  trackName: trackName(campaign.trackId),
  campaignStatus: ARABIC_STATUS[campaign.status],
})

const invalid = (message: string) => HttpResponse.json({ status: 400, message }, { status: 400 })

const titleConflict = () =>
  HttpResponse.json({ status: 409, message: 'عنوان الحملة مستخدم مسبقاً' }, { status: 409 })

// القواعد المشتركة بين الإنشاء والتعديل في الباك
function validateCampaignBody(body: CreateCampaignRequest | null) {
  if (!body?.title?.trim()) return invalid('عنوان الحملة مطلوب')
  if ((body.description ?? '').length > 2000) return invalid('يجب ألا يتجاوز الوصف 2000 حرف')
  if (!trackName(body.trackId)) return invalid('المسار مطلوب')
  if (typeof body.budget !== 'number' || body.budget < 0) {
    return invalid('يجب أن تكون الميزانية صفراً أو أكثر')
  }
  if (!body.platformIds?.length) return invalid('يجب اختيار منصة واحدة على الأقل')
  return null
}

const forbidden = () =>
  HttpResponse.json({ status: 403, message: 'ليس لديك صلاحية' }, { status: 403 })

const notFound = () =>
  HttpResponse.json({ status: 404, message: 'الحملة غير موجودة' }, { status: 404 })

// الصلاحيات: نقرأ أزواج (قسم:دور) من التوكن الوهمي المحفوظ في الجلسة
function isManagerOf(request: Request, departments: readonly string[]) {
  const token = request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '') ?? ''
  try {
    const session = JSON.parse(localStorage.getItem('crm-session') ?? 'null')
    const permissions: { departmentName: string; roleName: string }[] =
      session?.state?.user?.permissions ?? []
    if (!token) return false
    return permissions.some(
      (pair) => pair.roleName === 'مدير' && departments.includes(pair.departmentName),
    )
  } catch {
    return false
  }
}

// الإنشاء والتعديل: مدير التسويق أو مدير الإدارة
const canManage = (request: Request) => isManagerOf(request, ['التسويق', 'الإدارة'])
// تغيير الحالة: مدير الإدارة فقط (UpdateCampaignStatusCommand)
const canChangeStatus = (request: Request) => isManagerOf(request, ['الإدارة'])

const editLocked = () =>
  HttpResponse.json(
    { status: 409, message: 'لا يمكن تعديل الحملة في حالتها الحالية' },
    { status: 409 },
  )

export const campaignsHandlers = [
  http.get(`${env.apiUrl}/campaigns`, async ({ request }) => {
    await delay(200)
    const params = new URL(request.url).searchParams
    const pageNumber = Math.max(1, Number(params.get('pageNumber')) || 1)
    const title = params.get('title')
    const track = params.get('trackName')
    const status = params.get('campaignStatus')

    // نفس سلوك الباك: جزء من العنوان (Contains)، واسم المسار كاملاً
    const filtered = campaigns.filter(
      (campaign) =>
        (!title || campaign.title.includes(title)) &&
        (!track || trackName(campaign.trackId) === track) &&
        (!status || campaign.status === status),
    )

    const start = (pageNumber - 1) * PAGE_SIZE
    const body: CampaignsPageDto = {
      items: filtered.slice(start, start + PAGE_SIZE).map(toListItem),
      page: { pageNumber, hasNextPage: filtered.length > start + PAGE_SIZE },
    }
    return HttpResponse.json(body)
  }),

  // نفس قواعد CreateCampaignCommandValidator و CreateCampaignCommandHandler
  http.post(`${env.apiUrl}/campaigns`, async ({ request }) => {
    await delay(300)
    if (!canManage(request)) return forbidden()
    const body = (await request.json().catch(() => null)) as CreateCampaignRequest | null
    const problem = validateCampaignBody(body)
    if (problem) return problem
    if (campaigns.some((item) => item.title === body!.title.trim())) return titleConflict()
    const campaign: MockCampaign = {
      id: crypto.randomUUID(),
      title: body!.title.trim(),
      description: body!.description ?? '',
      budget: body!.budget,
      trackId: body!.trackId,
      status: 'New',
      platformIds: [...new Set(body!.platformIds)],
    }
    campaigns.unshift(campaign)
    saveCreated(campaign)
    return HttpResponse.json(campaign.id, { status: 201 })
  }),

  http.get(`${env.apiUrl}/campaigns/:campaignId`, async ({ params }) => {
    await delay(150)
    const campaign = campaigns.find((item) => item.id === params.campaignId)
    if (!campaign) return notFound()
    const { trackName: _trackName, ...listItem } = toListItem(campaign)
    const body: CampaignDetailsDto = {
      ...listItem,
      description: campaign.description,
      spreadsheetId: campaign.spreadsheetId ?? null,
      sheets: (campaign.sheetNames ?? []).map((name) => ensureSheet(campaign.id, name)),
      track: { id: campaign.trackId, name: trackName(campaign.trackId) ?? '' },
      createdByUserFullName: 'أمجد عاشور',
      platforms: platforms.filter((platform) => campaign.platformIds.includes(platform.id)),
      spreadsheetId: campaign.spreadsheetId ?? null,
      // الباك يعيد null بدل قائمة فارغة قبل المزامنة
      sheets: campaignSheets(campaign.id).length
        ? campaignSheets(campaign.id).map(({ id, name }) => ({ id, name }))
        : null,
    }
    return HttpResponse.json(body)
  }),

  // نفس قواعد UpdateSpreadsheetCommandValidator و UpdateSpreadsheetCommandHandler
  http.patch(`${env.apiUrl}/campaigns/:campaignId/spreadsheet`, async ({ params, request }) => {
    await delay(400)
    if (!canManage(request)) return forbidden()
    const campaign = findMockCampaign(params.campaignId)
    if (!campaign) return notFound()
    const body = (await request.json().catch(() => null)) as { url?: string } | null
    const match = SPREADSHEET_URL.exec(body?.url?.trim() ?? '')
    if (!match) return invalid('رابط غوغل شيت يجب أن يحتوي على معرّف شيت (Spreadsheet ID) صالح')
    if (campaign.status !== 'Approved') {
      return invalid('لا يمكن تحديث رابط الحملة لأن الحملة لم تتم الموافقة عليها بعد')
    }
    if (campaignSheets(campaign.id).length > 0) {
      return HttpResponse.json(
        { status: 409, message: 'لا يمكن تعديل الرابط لأن الحملة مرتبطة بملفات غوغل شيت بالفعل' },
        { status: 409 },
      )
    }
    campaign.spreadsheetId = match[1]
    saveEdits(campaign)
    return new HttpResponse(null, { status: 204 })
  }),

  // نفس SyncSheetsCommandHandler: يضيف التبويبات الجديدة وأسئلتها فقط
  http.post(`${env.apiUrl}/campaigns/:campaignId/sheets/sync`, async ({ params, request }) => {
    await delay(700)
    if (!canManage(request)) return forbidden()
    const campaign = findMockCampaign(params.campaignId)
    if (!campaign) return notFound()
    if (!campaign.spreadsheetId) return invalid('معرّف ملف Google Sheets غير مرتبط بهذه الحملة')
    syncCampaignSheets(campaign.id)
    return new HttpResponse(null, { status: 204 })
  }),

  http.patch(`${env.apiUrl}/campaigns/:campaignId/status`, async ({ params, request }) => {
    await delay(250)
    if (!canChangeStatus(request)) return forbidden()
    const campaign = campaigns.find((item) => item.id === params.campaignId)
    if (!campaign) return notFound()
    const body = (await request.json().catch(() => null)) as { status?: string } | null
    if (!body?.status || !CAMPAIGN_STATUSES.includes(body.status as CampaignStatus)) {
      return HttpResponse.json({ status: 400, message: 'حالة الحملة غير صالحة' }, { status: 400 })
    }
    campaign.status = body.status as CampaignStatus
    saveEdits(campaign)
    return new HttpResponse(null, { status: 204 })
  }),

  // نفس قواعد UpdateCampaignCommandValidator و UpdateCampaignCommandHandler
  http.put(`${env.apiUrl}/campaigns/:campaignId`, async ({ params, request }) => {
    await delay(300)
    if (!canManage(request)) return forbidden()
    const campaign = campaigns.find((item) => item.id === params.campaignId)
    if (!campaign) return notFound()
    const body = (await request.json().catch(() => null)) as UpdateCampaignRequest | null
    const problem = validateCampaignBody(body)
    if (problem) return problem
    if (campaign.status !== 'New' && campaign.status !== 'NeedsModification') return editLocked()
    if (campaigns.some((item) => item.id !== campaign.id && item.title === body!.title.trim())) {
      return titleConflict()
    }
    Object.assign(campaign, {
      title: body!.title.trim(),
      description: body!.description ?? '',
      trackId: body!.trackId,
      budget: body!.budget,
      platformIds: [...new Set(body!.platformIds)],
    })
    saveEdits(campaign)
    return new HttpResponse(null, { status: 204 })
  }),

  http.patch(`${env.apiUrl}/campaigns/:campaignId/spreadsheet`, async ({ params, request }) => {
    await delay(400)
    if (!canManage(request)) return forbidden()
    const campaign = campaigns.find((item) => item.id === params.campaignId)
    if (!campaign) return notFound()
    const body = (await request.json().catch(() => null)) as { url?: string } | null
    const url = body?.url?.trim() ?? ''
    // UpdateSpreadsheetCommandValidator
    if (!url) return invalid('رابط غوغل شيت مطلوب')
    const match =
      /^https:\/\/docs\.google\.com\/spreadsheets\/(?:u\/\d+\/)?d\/([a-zA-Z0-9_-]{20,})(?:\/|$|\?|#)/i.exec(
        url,
      )
    if (!/^https:\/\/docs\.google\.com\//i.test(url)) {
      return invalid('رابط غوغل شيت يجب أن يكون رابط https://docs.google.com صالح')
    }
    if (!match) return invalid('رابط غوغل شيت يجب أن يحتوي على معرّف شيت (Spreadsheet ID) صالح')
    // UpdateSpreadsheetCommandHandler
    if (campaign.status !== 'Approved') {
      return invalid('لا يمكن تحديث رابط الحملة لأن الحملة لم تتم الموافقة عليها بعد')
    }
    if (campaign.sheetNames?.length) {
      return HttpResponse.json(
        { status: 409, message: 'لا يمكن تعديل الرابط لأن الحملة مرتبطة بملفات غوغل شيت بالفعل' },
        { status: 409 },
      )
    }
    if (url.includes('not-shared')) {
      return HttpResponse.json(
        {
          status: 403,
          message:
            'لا توجد صلاحية للوصول إلى الملف. تأكد من مشاركته مع بريد حساب الخدمة (Service Account)',
        },
        { status: 403 },
      )
    }
    campaign.spreadsheetId = match[1]
    campaign.status = 'InProgress'
    saveEdits(campaign)
    return new HttpResponse(null, { status: 204 })
  }),

  http.post(`${env.apiUrl}/campaigns/:campaignId/sheets/sync`, async ({ params, request }) => {
    await delay(700)
    if (!canManage(request)) return forbidden()
    const campaign = campaigns.find((item) => item.id === params.campaignId)
    if (!campaign) return notFound()
    if (!campaign.spreadsheetId) return invalid('معرّف ملف Google Sheets غير مرتبط بهذه الحملة')
    // SyncSheetsCommandHandler: التبويبات الموجودة لا تتكرر
    const existing = new Set(campaign.sheetNames ?? [])
    const added = MOCK_SPREADSHEET_TABS.filter((name) => !existing.has(name))
    if (added.length) {
      campaign.sheetNames = [...existing, ...added]
      for (const name of added) ensureSheet(campaign.id, name)
      saveEdits(campaign)
    }
    return new HttpResponse(null, { status: 204 })
  }),
]
