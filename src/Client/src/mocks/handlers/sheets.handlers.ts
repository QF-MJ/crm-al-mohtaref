import { http, HttpResponse, delay } from 'msw'
import { env } from '@/lib/env'
import type { SheetDetails, SheetQuestion, UpdateQuestionRequest } from '@/features/sheets'

// محاكاة مطابقة للباك الفعلي (SheetsController و TagsController و UpdateQuestionCommand*):
// - GET /sheets/{id} يعيد الأسئلة مع إعدادها (النوع، الهدف، الحقل، الخيارات ووسومها)
// - PUT /sheets/{sheetId}/questions/{questionId} بنفس قواعد UpdateQuestionCommandValidator،
//   و 404 إذا لم يوجد إعداد مطابق (حقل لا يتبع الهدف)، و 409 لتغيير إعداد سؤال مشترك مع شيتات أخرى
// - POST /tags ينشئ وسماً، و 409 برسالة فارغة إذا كان الاسم موجوداً (مثل CreateTagCommandHandler)
// - كل الطلبات لمدير التسويق أو مدير الإدارة فقط

const guid = (suffix: number) => `00000000-0000-0000-0000-${String(suffix).padStart(12, '0')}`

export const tags = [
  { id: guid(501), name: 'مهتم بالبرمجة' },
  { id: guid(502), name: 'مهتم باللغة الإنجليزية' },
  { id: guid(503), name: 'العمر 6-9 سنوات' },
  { id: guid(504), name: 'العمر 10-14 سنة' },
  { id: guid(505), name: 'يتوفر جهاز' },
  { id: guid(506), name: 'لا يتوفر جهاز' },
  { id: guid(507), name: 'يرغب بالبدء فوراً' },
  { id: guid(508), name: 'عميل ساخن' },
  // Enough tags to fill more than one page
  ...Array.from({ length: 18 }, (_, index) => ({
    id: guid(520 + index),
    name: `وسم تجريبي ${String(index + 1).padStart(2, '0')}`,
  })),
]

// Same as FieldSeedRules in the backend; the lookup sends each field with its target.
const FIELDS = [
  { id: guid(801), name: 'اسم ولي الأمر', target: 'Contact' },
  { id: guid(802), name: 'رقم الهاتف', target: 'Contact' },
  { id: guid(803), name: 'اسم الطفل', target: 'Student' },
  { id: guid(804), name: 'حالة العميل', target: 'Student' },
  { id: guid(805), name: 'المنصة', target: 'None' },
] as const

export const fields = FIELDS.map(({ id, name, target }) => ({ id, name, target }))

/** أسماء التبويبات التي "يجدها" الـ mock في أي ملف غوغل شيت عند المزامنة */
export const MOCK_SPREADSHEET_TABS = ['Programming_Leads', 'Form Responses 2']

interface MockQuestion extends SheetQuestion {
  /** مستخدم في شيتات أخرى: تغيير إعداده يرجع 409 */
  shared?: boolean
}

interface MockSheet {
  id: string
  name: string
  campaignId: string
  questions: MockQuestion[]
}

const sheets = new Map<string, MockSheet>()

// معرّف ثابت من (الحملة + اسم التبويب) حتى يبقى الرابط صالحاً بعد إعادة تحميل الصفحة
function stableId(seed: string) {
  let hash = 0x811c9dc5
  for (const char of seed) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193) >>> 0
  return `00000000-0000-0000-5eed-${hash.toString(16).padStart(12, '0').slice(-12)}`
}

const tagRef = (...ids: string[]) =>
  ids.map((id) => ({ id, name: tags.find((tag) => tag.id === id)?.name ?? '' }))

function sampleQuestions(sheetId: string): MockQuestion[] {
  const q = (index: number) => stableId(`${sheetId}:q${index}`)
  const o = (index: number, option: number) => stableId(`${sheetId}:q${index}:o${option}`)
  return [
    {
      id: q(1),
      text: 'اسم ولي الأمر؟',
      type: 'Text',
      target: 'Contact',
      fieldId: FIELDS[0].id,
      fieldDisplayName: FIELDS[0].name,
    },
    {
      id: q(2),
      text: 'رقم الهاتف؟',
      type: 'Text',
      target: 'Contact',
      fieldId: FIELDS[1].id,
      fieldDisplayName: FIELDS[1].name,
    },
    {
      id: q(3),
      text: 'اسم الطفل؟',
      type: 'Text',
      target: 'Student',
      fieldId: FIELDS[2].id,
      fieldDisplayName: FIELDS[2].name,
    },
    {
      id: q(4),
      text: 'كم عمر الطفل؟',
      type: 'Choice',
      target: 'Student',
      options: [
        { id: o(4, 1), optionText: '6-9 سنوات', tags: tagRef(guid(503)) },
        { id: o(4, 2), optionText: '10-14 سنة', tags: tagRef(guid(504)) },
      ],
    },
    {
      id: q(5),
      text: 'هل يتوفر جهاز للطفل؟',
      type: 'Boolean',
      target: 'Student',
      options: [
        { id: o(5, 1), optionText: 'نعم', tags: tagRef(guid(505)) },
        { id: o(5, 2), optionText: 'لا', tags: tagRef(guid(506)) },
      ],
    },
    { id: q(6), text: 'ما الذي يهمك أكثر؟' },
    { id: q(7), text: 'platform', type: 'Skip' },
    { id: q(8), text: 'ملاحظات إضافية', shared: true },
  ]
}

/** ينشئ الشيت إن لم يكن موجوداً (يستدعيه campaigns.handlers عند المزامنة وعند التحميل) */
export function ensureSheet(campaignId: string, name: string) {
  const id = stableId(`${campaignId}:${name}`)
  if (!sheets.has(id)) sheets.set(id, { id, name, campaignId, questions: sampleQuestions(id) })
  return { id, name }
}

const json = (status: number, message: string) => HttpResponse.json({ status, message }, { status })

const SHEET_ROLES = ['التسويق', 'الإدارة']

function canManageSheets(request: Request) {
  if (!request.headers.get('Authorization')) return false
  try {
    const session = JSON.parse(localStorage.getItem('crm-session') ?? 'null')
    const permissions: { departmentName: string; roleName: string }[] =
      session?.state?.user?.permissions ?? []
    return permissions.some(
      (pair) => pair.roleName === 'مدير' && SHEET_ROLES.includes(pair.departmentName),
    )
  } catch {
    return false
  }
}

// UpdateQuestionCommandValidator + QuestionOptionCommandValidator (نفس الرسائل)
function validateQuestion(body: UpdateQuestionRequest | null): string | null {
  const types = ['Text', 'Choice', 'MultipleChoice', 'Boolean', 'Skip']
  if (!body || !types.includes(body.type)) return 'نوع السؤال غير صالح'
  const options = body.options ?? []
  if (body.type === 'Skip') {
    if (body.target) return 'الهدف غير مسموح به لهذا النوع من الأسئلة'
    if (body.fieldId) return 'معرف الحقل غير مسموح به لهذا النوع من الأسئلة'
    if (options.length) return 'هذا النوع من الأسئلة لا يجب أن يحتوي على خيارات'
    return null
  }
  if (!body.target) return 'الهدف مطلوب'
  if (body.type === 'Text') {
    if (!body.fieldId) return 'معرف الحقل مطلوب للسؤال النصي'
    if (options.length) return 'السؤال النصي لا يجب أن يحتوي على خيارات'
    return null
  }
  if (body.fieldId) return 'معرف الحقل غير مسموح به لهذا النوع من الأسئلة'
  if (!options.length) return 'يجب إضافة خيارات لهذا النوع من الأسئلة'
  const texts = options.map((option) => (option?.optionText ?? '').trim().toLowerCase())
  if (new Set(texts).size !== texts.length) return 'يوجد خيار مكرر في الطلب'
  for (const option of options) {
    if (!option.optionText?.trim()) return 'نص الخيار مطلوب'
    if (option.optionText.length > 300) return 'نص الخيار يجب ألا يتجاوز 300 حرف'
    if (!option.tagIds?.length) return 'يجب تحديد وسم (Tag) واحد على الأقل لكل خيار'
    if (new Set(option.tagIds).size !== option.tagIds.length) {
      return 'لا يمكن تكرار نفس الوسم للخيار الواحد'
    }
  }
  if (body.type === 'Boolean' && options.length > 2) {
    return 'السؤال المنطقي يجب أن يحتوي على خيارين على الأكثر وخيار على الأقل'
  }
  return null
}

// QuestionConfigurationSeedRules: Text حسب هدف الحقل، والأنواع الأخرى للطالب أو ولي الأمر، و Skip بلا هدف
function hasConfiguration(body: UpdateQuestionRequest) {
  if (body.type === 'Skip') return true
  if (body.type === 'Text') {
    return FIELDS.some((field) => field.id === body.fieldId && field.target === body.target)
  }
  return body.target === 'Student' || body.target === 'Contact'
}

export const sheetsHandlers = [
  http.get(`${env.apiUrl}/sheets/:sheetId`, async ({ params, request }) => {
    await delay(200)
    if (!canManageSheets(request)) return json(403, 'ليس لديك صلاحية')
    const sheet = sheets.get(String(params.sheetId))
    if (!sheet) return json(404, 'الشيت غير موجود')
    const body: SheetDetails = {
      id: sheet.id,
      name: sheet.name,
      // shared داخلي للمحاكاة فقط ولا يرسله الباك
      questions: sheet.questions.map(({ shared: _shared, ...question }) => question),
    }
    return HttpResponse.json(body)
  }),

  http.put(`${env.apiUrl}/sheets/:sheetId/questions/:questionId`, async ({ params, request }) => {
    await delay(300)
    if (!canManageSheets(request)) return json(403, 'ليس لديك صلاحية')
    const sheet = sheets.get(String(params.sheetId))
    const question = sheet?.questions.find((item) => item.id === params.questionId)
    if (!sheet || !question) {
      return json(404, `السؤال ${params.questionId} غير مرتبط بالشيت ${params.sheetId}`)
    }
    const body = (await request.json().catch(() => null)) as UpdateQuestionRequest | null
    const problem = validateQuestion(body)
    if (problem) return json(400, problem)
    if (!hasConfiguration(body!)) {
      return json(404, `لا توجد إعدادات مطابقة للسؤال ${question.id}`)
    }
    const configChanged =
      question.type !== body!.type ||
      (question.target ?? null) !== body!.target ||
      (question.fieldId ?? null) !== body!.fieldId
    if (question.shared && configChanged) {
      return json(409, `لا يمكن تغيير إعدادات سؤال مرتبط ب sheets أخرى: ${question.id}`)
    }
    const field = FIELDS.find((item) => item.id === body!.fieldId)
    Object.assign(question, {
      type: body!.type,
      target: body!.target ?? undefined,
      fieldId: field?.id,
      fieldDisplayName: field?.name,
      options: body!.options?.map((option, index) => ({
        id: stableId(`${question.id}:${option.optionText.trim()}:${index}`),
        optionText: option.optionText.trim(),
        tags: tagRef(...option.tagIds),
      })),
    })
    return new HttpResponse(null, { status: 204 })
  }),

  http.post(`${env.apiUrl}/tags`, async ({ request }) => {
    await delay(200)
    if (!canManageSheets(request)) return json(403, 'ليس لديك صلاحية')
    const body = (await request.json().catch(() => null)) as { name?: string } | null
    const name = body?.name?.trim() ?? ''
    if (!name) return json(400, 'اسم الوسم مطلوب')
    if (name.length > 100) return json(400, 'يجب ألا يتجاوز اسم الوسم 100 حرف')
    if (tags.some((tag) => tag.name === name)) return json(409, '')
    const tag = { id: stableId(`tag:${name}`), name }
    tags.push(tag)
    return HttpResponse.json(tag.id, { status: 201 })
  }),
]
