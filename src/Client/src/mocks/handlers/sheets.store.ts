import type {
  QuestionTarget,
  QuestionType,
  SheetDetailsDto,
} from '@/features/clients/importer/types'

// بيانات تبويبات Google Sheets وأسئلتها في وضع الـ mock، مشتركة بين
// campaigns.handlers (الربط والمزامنة) و import.handlers (الأسئلة والاستيراد).
// تعيش في ذاكرة الصفحة فقط، فتُعاد المزامنة بعد إعادة التحميل.

const guid = (suffix: number) => `00000000-0000-0000-0000-${String(suffix).padStart(12, '0')}`

// نفس حقول FieldSeedRules في الباك
export const MOCK_FIELDS = [
  { id: guid(801), name: 'اسم ولي الأمر' },
  { id: guid(802), name: 'رقم الهاتف' },
  { id: guid(803), name: 'اسم الطفل' },
  { id: guid(804), name: 'حالة العميل' },
]
export const PHONE_FIELD_ID = guid(802)

// نفس معرّفات الوسوم في lookups (users.handlers)
const TAG_NAMES: Record<string, string> = {
  [guid(501)]: 'مهتم بالبرمجة',
  [guid(502)]: 'مهتم باللغة الإنجليزية',
  [guid(503)]: 'العمر 6-9 سنوات',
  [guid(504)]: 'العمر 10-14 سنة',
  [guid(505)]: 'يتوفر جهاز',
  [guid(506)]: 'لا يتوفر جهاز',
  [guid(507)]: 'يرغب بالبدء فوراً',
  [guid(508)]: 'عميل ساخن',
}

interface MockQuestionConfig {
  type: QuestionType
  target: QuestionTarget | null
  fieldId: string | null
  options: Array<{ id: string; optionText: string; tagIds: string[] }>
}

interface MockQuestion {
  id: string
  text: string
  config: MockQuestionConfig | null
}

interface MockSheet {
  id: string
  name: string
  campaignId: string
  questionIds: string[]
}

// السؤال يُطابق بنصه مثل GetMatchedQuestionsWithOptionSetAsync: نفس النص = نفس السؤال وإعداده
const questions = new Map<string, MockQuestion>()
const sheets: MockSheet[] = []

function questionFor(text: string, config: MockQuestionConfig | null = null) {
  const existing = [...questions.values()].find(
    (question) => question.text.toLowerCase() === text.toLowerCase(),
  )
  if (existing) return existing
  const question: MockQuestion = { id: crypto.randomUUID(), text, config }
  questions.set(question.id, question)
  return question
}

// رقم الهاتف مربوط مسبقاً كما يفعل seed الباك للأسئلة المعروفة
const SHEET_TEMPLATES: Array<{ name: string; questions: string[] }> = [
  {
    name: 'ردود فيسبوك',
    questions: ['الاسم الكامل', 'رقم الهاتف', 'اسم الطفل', 'عمر الطفل', 'هل يتوفر جهاز كمبيوتر؟'],
  },
  {
    name: 'ردود إنستغرام',
    questions: ['الاسم الكامل', 'رقم الهاتف', 'ما المادة التي تهتم بها؟', 'تاريخ التسجيل'],
  },
]

questionFor('رقم الهاتف', {
  type: 'Text',
  target: 'Contact',
  fieldId: PHONE_FIELD_ID,
  options: [],
})

export function campaignSheets(campaignId: string) {
  return sheets.filter((sheet) => sheet.campaignId === campaignId)
}

/** مثل SyncSheetsCommandHandler: يضيف التبويبات الجديدة فقط */
export function syncCampaignSheets(campaignId: string) {
  const existing = new Set(campaignSheets(campaignId).map((sheet) => sheet.name))
  for (const template of SHEET_TEMPLATES) {
    if (existing.has(template.name)) continue
    sheets.push({
      id: crypto.randomUUID(),
      name: template.name,
      campaignId,
      questionIds: template.questions.map((text) => questionFor(text).id),
    })
  }
}

export const findSheet = (sheetId: string) => sheets.find((sheet) => sheet.id === sheetId)

export function sheetDetails(sheet: MockSheet): SheetDetailsDto {
  return {
    id: sheet.id,
    name: sheet.name,
    questions: sheet.questionIds.map((id) => {
      const question = questions.get(id)!
      const config = question.config
      if (!config) return { id: question.id, text: question.text }
      return {
        id: question.id,
        text: question.text,
        type: config.type,
        target: config.target,
        fieldId: config.fieldId,
        fieldDisplayName: MOCK_FIELDS.find((field) => field.id === config.fieldId)?.name ?? null,
        options: config.options.length
          ? config.options.map((option) => ({
              id: option.id,
              optionText: option.optionText,
              tags: option.tagIds.map((tagId) => ({ id: tagId, name: TAG_NAMES[tagId] ?? '' })),
            }))
          : null,
      }
    }),
  }
}

export function updateQuestionConfig(questionId: string, config: MockQuestionConfig) {
  const question = questions.get(questionId)
  if (!question) return false
  question.config = config
  return true
}

export const sheetHasQuestion = (sheet: MockSheet, questionId: string) =>
  sheet.questionIds.includes(questionId)

export const sheetHasPhone = (sheet: MockSheet) =>
  sheet.questionIds.some((id) => questions.get(id)?.config?.fieldId === PHONE_FIELD_ID)
