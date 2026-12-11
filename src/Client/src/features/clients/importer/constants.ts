import type {
  QuestionConfig,
  QuestionType,
  SheetImportSummary,
  UpdateSheetQuestionRequest,
} from './types'

// نفس شروط UpdateSpreadsheetCommandValidator في الباك:
// رابط https على docs.google.com يحتوي /spreadsheets/d/{id} بطول 20 حرفاً على الأقل
const SPREADSHEET_PATH = /^\/spreadsheets\/(u\/\d+\/)?d\/[a-zA-Z0-9_-]{20,}(\/|$)/

export function isGoogleSheetUrl(value: string): boolean {
  try {
    const url = new URL(value.trim())
    return (
      url.protocol === 'https:' &&
      url.hostname.toLowerCase() === 'docs.google.com' &&
      SPREADSHEET_PATH.test(url.pathname)
    )
  } catch {
    return false
  }
}

export const spreadsheetUrl = (spreadsheetId: string) =>
  `https://docs.google.com/spreadsheets/d/${encodeURIComponent(spreadsheetId)}`

/** الأنواع التي تُحوَّل إجابتها إلى وسوم عبر الخيارات */
export const OPTION_TYPES: readonly QuestionType[] = ['Choice', 'MultipleChoice', 'Boolean']

export const MAX_OPTION_TEXT = 300

export interface OptionDraft {
  key: string
  text: string
  tagIds: string[]
}

/** حالة محرر السؤال قبل الحفظ */
export interface QuestionDraft {
  type: QuestionType
  target: string
  fieldId: string
  options: OptionDraft[]
}

let optionSeq = 0
export const newOptionDraft = (text = '', tagIds: string[] = []): OptionDraft => ({
  key: `option-${++optionSeq}`,
  text,
  tagIds,
})

export function draftFromConfig(config: QuestionConfig | null): QuestionDraft {
  if (!config) return { type: 'Text', target: '', fieldId: '', options: [] }
  return {
    type: config.type,
    target: config.target ?? '',
    fieldId: config.fieldId,
    options: config.options.map((option) =>
      newOptionDraft(
        option.text,
        option.tags.map((tag) => tag.id),
      ),
    ),
  }
}

export type DraftError =
  | 'targetRequired'
  | 'fieldRequired'
  | 'optionsRequired'
  | 'optionText'
  | 'optionTags'
  | 'optionDuplicate'
  | 'booleanOptions'

// نفس قواعد UpdateQuestionCommandValidator حتى لا نرسل طلباً سيرفضه الباك
export function validateDraft(draft: QuestionDraft): DraftError | null {
  if (draft.type === 'Skip') return null
  if (!draft.target) return 'targetRequired'
  if (draft.type === 'Text') return draft.fieldId ? null : 'fieldRequired'

  if (draft.options.length === 0) return 'optionsRequired'
  if (draft.type === 'Boolean' && draft.options.length > 2) return 'booleanOptions'
  const texts = draft.options.map((option) => option.text.trim())
  if (texts.some((text) => !text || text.length > MAX_OPTION_TEXT)) return 'optionText'
  if (draft.options.some((option) => option.tagIds.length === 0)) return 'optionTags'
  const normalized = texts.map((text) => text.toLocaleLowerCase())
  if (new Set(normalized).size !== normalized.length) return 'optionDuplicate'
  return null
}

export function toUpdateRequest(draft: QuestionDraft): UpdateSheetQuestionRequest {
  if (draft.type === 'Skip') {
    return { type: 'Skip', target: null, fieldId: null, options: null }
  }
  const target = draft.target as UpdateSheetQuestionRequest['target']
  if (draft.type === 'Text') {
    return { type: 'Text', target, fieldId: draft.fieldId, options: null }
  }
  return {
    type: draft.type,
    target,
    fieldId: null,
    options: draft.options.map((option) => ({
      optionText: option.text.trim(),
      tagIds: [...new Set(option.tagIds)],
    })),
  }
}

// ملف CSV بترميز UTF-8 مع BOM حتى تظهر العربية بشكل صحيح في Excel
export function downloadCsv(filename: string, rows: Array<Array<string | number>>) {
  const escape = (value: string | number) => {
    const text = String(value ?? '')
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }
  const content = rows.map((row) => row.map(escape).join(',')).join('\r\n')
  const blob = new Blob([`﻿${content}`], { type: 'text/csv;charset=utf-8;' })
  const href = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = href
  link.download = filename
  link.click()
  URL.revokeObjectURL(href)
}

// الصفوف المرفوضة من كل التبويبات في ملف واحد لمراجعتها وتصحيحها
export function downloadErrorRows(
  sheets: SheetImportSummary[],
  headers: [string, string, string, string],
) {
  downloadCsv('الصفوف-الخاطئة.csv', [
    headers,
    ...sheets.flatMap((sheet) =>
      sheet.rowErrors.map((error) => [
        sheet.sheetName,
        error.rowNumber,
        error.identifier,
        error.message,
      ]),
    ),
  ])
}
