import type { LookupItem } from '@/features/lookups'

// عقد استيراد العملاء كما ينفّذه الباك فعلياً (الاستيراد من Google Sheets المربوط بالحملة):
// 1) PATCH /campaigns/{id}/spreadsheet { url }  → ربط ملف Google Sheets بالحملة (حملة معتمدة فقط)
// 2) POST  /campaigns/{id}/sheets/sync          → قراءة تبويبات الملف وأسئلتها (الصف الأول)
// 3) GET   /sheets/{id}                          → أسئلة التبويب وطريقة التعامل مع كل سؤال
//    PUT   /sheets/{sheetId}/questions/{id}      → ربط السؤال: نوعه، الجهة، الحقل أو الخيارات والوسوم
// 4) POST  /contacts/import?campaignId={id}      → استيراد الصفوف الجديدة (حملة قيد التنفيذ فقط)

/** QuestionType في الباك (JsonStringEnumConverter: يُرسل ويُستقبل بالاسم) */
export const QUESTION_TYPES = ['Text', 'Choice', 'MultipleChoice', 'Boolean', 'Skip'] as const
export type QuestionType = (typeof QUESTION_TYPES)[number]

/** QuestionTarget: على من تُحفظ الإجابة. None = عام (ليس جهة اتصال ولا طالب) */
export const QUESTION_TARGETS = ['Contact', 'Student', 'None'] as const
export type QuestionTarget = (typeof QUESTION_TARGETS)[number]

// ---------- GET /sheets/{id} ----------

export interface SheetOptionTagDto {
  id: string
  name: string | null
}

export interface SheetQuestionOptionDto {
  id: string
  optionText: string | null
  tags: SheetOptionTagDto[] | null
}

/** الحقول الاختيارية تغيب من الرد إذا لم يُربط السؤال بعد (JsonIgnore WhenWritingNull) */
export interface SheetQuestionDto {
  id: string
  text: string | null
  type?: QuestionType | null
  target?: QuestionTarget | null
  fieldId?: string | null
  fieldDisplayName?: string | null
  options?: SheetQuestionOptionDto[] | null
}

export interface SheetDetailsDto {
  id: string
  name: string | null
  questions: SheetQuestionDto[] | null
}

export interface QuestionOption {
  id: string
  text: string
  tags: LookupItem[]
}

/** طريقة التعامل مع السؤال بعد ربطه */
export interface QuestionConfig {
  type: QuestionType
  target: QuestionTarget | null
  fieldId: string
  fieldName: string
  options: QuestionOption[]
}

export interface SheetQuestion {
  id: string
  text: string
  /** null: السؤال لم يُربط بعد، ويتجاهله الاستيراد */
  config: QuestionConfig | null
}

export interface SheetDetails {
  id: string
  name: string
  questions: SheetQuestion[]
}

// ---------- PUT /sheets/{sheetId}/questions/{questionId} ----------

export interface QuestionOptionRequest {
  optionText: string
  tagIds: string[]
}

/**
 * UpdateQuestionRequest. قواعد الباك (UpdateQuestionCommandValidator):
 * - Skip: بلا جهة ولا حقل ولا خيارات
 * - غير Skip: الجهة مطلوبة
 * - Text: الحقل مطلوب وبلا خيارات
 * - Choice/MultipleChoice/Boolean: بلا حقل، وخيارات فريدة لكل منها وسم واحد على الأقل (Boolean: خيار أو خياران)
 */
export interface UpdateSheetQuestionRequest {
  type: QuestionType
  target: QuestionTarget | null
  fieldId: string | null
  options: QuestionOptionRequest[] | null
}

// ---------- POST /contacts/import ----------

export interface CampaignErrorDto {
  campaignId: string
  campaignTitle: string | null
  errorMessage: string | null
}

export interface ImportRowErrorDto {
  rowNumber: number
  identifier: string | null
  errorMessage: string
}

export interface ImportWarningDto {
  studentId: string
  message: string
}

/** عقد POST /api/contacts/import كما يرجعه Backend حالياً. */
export interface SheetImportSummaryDto {
  sheetId: string
  sheetName: string | null
  isSuccess: boolean
  sheetErrorMessage: string | null
  totalRows: number
  importedCount: number
  importedWithWarningsCount: number
  duplicateCount: number
  failedCount: number
  warnings: ImportWarningDto[] | null
  rowErrors: ImportRowErrorDto[] | null
}

export interface ImportContactsResultDto {
  totalSheetsProcessed: number
  totalRows: number
  importedCount: number
  importedWithWarningsCount: number
  duplicateCount: number
  failedCount: number
  campaignErrors: CampaignErrorDto[] | null
  sheetResults: SheetImportSummaryDto[] | null
}

export interface ImportRowError {
  rowNumber: number
  identifier: string
  message: string
}

export interface ImportRowWarning {
  studentId: string
  message: string
}

export interface SheetImportSummary {
  sheetId: string
  sheetName: string
  isSuccess: boolean
  errorMessage: string
  totalRows: number
  importedCount: number
  importedWithWarningsCount: number
  duplicateCount: number
  failedCount: number
  warnings: ImportRowWarning[]
  rowErrors: ImportRowError[]
}

export interface ImportResult {
  sheetsProcessed: number
  totalRows: number
  importedCount: number
  importedWithWarningsCount: number
  duplicateCount: number
  failedCount: number
  campaignErrors: Array<{ campaignId: string; campaignTitle: string; message: string }>
  sheets: SheetImportSummary[]
}
