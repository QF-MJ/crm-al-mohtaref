import { api } from '@/api/client'
import type {
  ImportContactsResultDto,
  ImportResult,
  QuestionConfig,
  SheetDetails,
  SheetDetailsDto,
  SheetQuestionDto,
  UpdateSheetQuestionRequest,
} from '../types'

// PATCH /api/campaigns/{id}/spreadsheet { url } → 204
// مدير التسويق أو مدير الإدارة؛ الحملة يجب أن تكون معتمدة (Approved)،
// و409 إذا كانت تبويبات الملف قد زُومنت مسبقاً (لا يمكن تغيير الرابط بعدها)
export function linkSpreadsheet(campaignId: string, url: string) {
  return api
    .patch<void>(`/campaigns/${encodeURIComponent(campaignId)}/spreadsheet`, { url })
    .then(() => undefined)
}

// POST /api/campaigns/{id}/sheets/sync → 204
// يضيف التبويبات الجديدة فقط مع أسئلتها؛ السؤال الذي سبق ربطه يحتفظ بإعداده
export function syncSheets(campaignId: string) {
  return api
    .post<void>(`/campaigns/${encodeURIComponent(campaignId)}/sheets/sync`)
    .then(() => undefined)
}

// GET /api/sheets/{id} → SheetDetailsDto
export function getSheet(sheetId: string, signal?: AbortSignal) {
  return api
    .get<SheetDetailsDto>(`/sheets/${encodeURIComponent(sheetId)}`, { signal })
    .then((response) => toSheetDetails(response.data))
}

// PUT /api/sheets/{sheetId}/questions/{questionId} (UpdateQuestionRequest) → 204
export function updateSheetQuestion(
  sheetId: string,
  questionId: string,
  body: UpdateSheetQuestionRequest,
) {
  return api
    .put<void>(
      `/sheets/${encodeURIComponent(sheetId)}/questions/${encodeURIComponent(questionId)}`,
      body,
    )
    .then(() => undefined)
}

// POST /api/contacts/import?campaignId={id} → ImportContactsResultDto
// مدير الإدارة أو مدير المبيعات. بدون campaignId يستورد كل الحملات قيد التنفيذ التي لديها ملف مربوط.
export function importContacts(campaignId?: string) {
  return api
    .post<ImportContactsResultDto>('/contacts/import', null, {
      params: campaignId ? { campaignId } : undefined,
    })
    .then((response) => toImportResult(response.data))
}

function toQuestionConfig(dto: SheetQuestionDto): QuestionConfig | null {
  if (!dto?.type) return null
  return {
    type: dto.type,
    target: dto.target ?? null,
    fieldId: dto.fieldId ? String(dto.fieldId) : '',
    fieldName: dto.fieldDisplayName?.trim() ?? '',
    options: Array.isArray(dto.options)
      ? dto.options.map((option) => ({
          id: String(option?.id ?? ''),
          text: option?.optionText?.trim() ?? '',
          tags: Array.isArray(option?.tags)
            ? option.tags
                .filter((tag) => tag?.id)
                .map((tag) => ({ id: String(tag.id), name: tag.name?.trim() ?? '' }))
            : [],
        }))
      : [],
  }
}

function toSheetDetails(dto: SheetDetailsDto): SheetDetails {
  return {
    id: String(dto?.id ?? ''),
    name: dto?.name?.trim() ?? '',
    questions: Array.isArray(dto?.questions)
      ? dto.questions
          .filter((question) => question?.id)
          .map((question) => ({
            id: String(question.id),
            text: question.text?.trim() ?? '',
            config: toQuestionConfig(question),
          }))
      : [],
  }
}

function toImportResult(dto: ImportContactsResultDto): ImportResult {
  const sheets = Array.isArray(dto?.sheetResults) ? dto.sheetResults : []
  return {
    sheetsProcessed: Number(dto?.totalSheetsProcessed) || sheets.length,
    totalRows: Number(dto?.totalRows) || 0,
    importedCount: (Number(dto?.importedCount) || 0) + (Number(dto?.importedWithWarningsCount) || 0),
    importedWithWarningsCount: Number(dto?.importedWithWarningsCount) || 0,
    duplicateCount: Number(dto?.duplicateCount) || 0,
    failedCount: Number(dto?.failedCount) || 0,
    campaignErrors: Array.isArray(dto?.campaignErrors)
      ? dto.campaignErrors.map((error) => ({
          campaignId: String(error?.campaignId ?? ''),
          campaignTitle: error?.campaignTitle?.trim() ?? '',
          message: error?.errorMessage?.trim() ?? '',
        }))
      : [],
    sheets: sheets.map((sheet) => ({
      sheetId: String(sheet?.sheetId ?? ''),
      sheetName: sheet?.sheetName?.trim() ?? '',
      isSuccess: Boolean(sheet?.isSuccess),
      errorMessage: sheet?.sheetErrorMessage?.trim() ?? '',
      totalRows: Number(sheet?.totalRows) || 0,
      importedCount: (Number(sheet?.importedCount) || 0) + (Number(sheet?.importedWithWarningsCount) || 0),
      importedWithWarningsCount: Number(sheet?.importedWithWarningsCount) || 0,
      duplicateCount: Number(sheet?.duplicateCount) || 0,
      failedCount: Number(sheet?.failedCount) || 0,
      warnings: Array.isArray(sheet?.warnings)
        ? sheet.warnings.map((warning) => ({
            studentId: String(warning?.studentId ?? ''),
            message: warning?.message?.trim() ?? '',
          }))
        : [],
      rowErrors: Array.isArray(sheet?.rowErrors)
        ? sheet.rowErrors.map((error) => ({
            rowNumber: Number(error?.rowNumber) || 0,
            identifier: error?.identifier?.trim() ?? '',
            message: error?.errorMessage?.trim() ?? '',
          }))
        : [],
    })),
  }
}
