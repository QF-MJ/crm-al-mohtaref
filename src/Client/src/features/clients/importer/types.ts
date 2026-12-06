// عقد استيراد العملاء كما يتوقعه الباك:
// 1) inspect  → يقرأ الملف/الرابط ويعيد الأعمدة والاقتراح التلقائي للمطابقة.
// 2) review   → يفحص الصفوف بعد المطابقة (تكرار/أخطاء/جاهز) دون إضافة شيء.
// 3) import   → ينفّذ الاستيراد ويعيد الملخص النهائي.

export type ImportSource = 'file' | 'sheet'

/** حقول النظام التي يمكن ربط أعمدة الملف بها */
export type ImportFieldKey = 'fullName' | 'phone' | 'interest' | 'students' | 'notes'

/** عمود قادم من الملف أو من Google Sheets */
export interface ImportColumn {
  id: string
  label: string
  sample: string
}

export interface ImportFileMeta {
  name: string
  size: number
}

export interface ImportSheetMeta {
  url: string
  title?: string
}

export interface ImportInspectResult {
  /** رمز الجلسة التي يعيدها الباك بعد قراءة المصدر، يُستخدم في review/import */
  token: string
  source: ImportSource
  totalRows: number
  columns: ImportColumn[]
  /** مطابقة أولية يقترحها الباك: حقل النظام → معرّف العمود */
  suggestedMapping: Partial<Record<ImportFieldKey, string>>
  file?: ImportFileMeta
  sheet?: ImportSheetMeta
}

/** قيمة كل حقل = معرّف العمود، أو '' للتجاهل */
export type ImportMapping = Record<ImportFieldKey, string>

export interface ImportDuplicateRow {
  row: number
  name: string
  reason: string
}

export interface ImportErrorRow {
  row: number
  issue: string
}

export interface ImportReviewResult {
  totalRows: number
  readyCount: number
  duplicateCount: number
  errorCount: number
  duplicates: ImportDuplicateRow[]
  errors: ImportErrorRow[]
}

export interface ImportResult {
  importedCount: number
  duplicateCount: number
  errorCount: number
  errors: ImportErrorRow[]
}

export type InspectInput =
  | { source: 'file'; file: File; campaignId?: string }
  | { source: 'sheet'; sheetUrl: string; campaignId?: string }

export interface ReviewImportInput {
  token: string
  mapping: ImportMapping
  campaignId?: string
}

export type ImportCustomersInput = ReviewImportInput
