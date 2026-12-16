import { delay, http, HttpResponse } from 'msw'
import { env } from '@/lib/env'
import type {
  ImportContactsResultDto,
  SheetImportSummaryDto,
  UpdateSheetQuestionRequest,
} from '@/features/clients/importer/types'
import { canManage, findMockCampaign, getActiveImportCampaigns } from './campaigns.handlers'
import {
  campaignSheets,
  findSheet,
  sheetDetails,
  sheetHasPhone,
  sheetHasQuestion,
  updateQuestionConfig,
} from './sheets.store'

// محاكاة عقد الباك الفعلي لاستيراد العملاء:
//   GET  /api/sheets/{id}                          → أسئلة التبويب وإعداد كل سؤال
//   PUT  /api/sheets/{sheetId}/questions/{id}      → ربط السؤال (UpdateQuestionCommandValidator)
//   POST /api/contacts/import?campaignId={id}      → الاستيراد (حملة قيد التنفيذ فقط)
// ربط الملف ومزامنة التبويبات في campaigns.handlers.

const errorResponse = (status: number, message: string) =>
  HttpResponse.json({ status, message }, { status })

const forbidden = () => errorResponse(403, 'ليس لديك صلاحية')

// نفس رسائل UpdateQuestionCommandValidator
function validateQuestion(body: UpdateSheetQuestionRequest | null): string | null {
  if (!body?.type) return 'نوع السؤال غير صالح'
  if (body.type === 'Skip') {
    if (body.target) return 'الهدف غير مسموح به لهذا النوع من الأسئلة'
    if (body.fieldId) return 'معرف الحقل غير مسموح به لهذا النوع من الأسئلة'
    if (body.options?.length) return 'هذا النوع من الأسئلة لا يجب أن يحتوي على خيارات'
    return null
  }
  if (!body.target) return 'الهدف مطلوب'
  if (body.type === 'Text') {
    if (!body.fieldId) return 'معرف الحقل مطلوب للسؤال النصي'
    if (body.options?.length) return 'السؤال النصي لا يجب أن يحتوي على خيارات'
    return null
  }
  if (body.fieldId) return 'معرف الحقل غير مسموح به لهذا النوع من الأسئلة'
  const options = body.options ?? []
  if (options.length === 0) return 'يجب إضافة خيارات لهذا النوع من الأسئلة'
  const texts = options.map((option) => option.optionText.trim().toLowerCase())
  if (new Set(texts).size !== texts.length) return 'يوجد خيار مكرر في الطلب'
  if (texts.some((text) => !text)) return 'نص الخيار مطلوب'
  if (options.some((option) => !option.tagIds?.length)) {
    return 'يجب تحديد وسم (Tag) واحد على الأقل لكل خيار'
  }
  if (body.type === 'Boolean' && options.length > 2) {
    return 'السؤال المنطقي يجب أن يحتوي على خيارين على الأكثر وخيار على الأقل'
  }
  return null
}

export const importHandlers = [
  // GetSheetQuery: مدير التسويق أو مدير الإدارة فقط
  http.get(`${env.apiUrl}/sheets/:sheetId`, async ({ params, request }) => {
    await delay(250)
    if (!canManage(request)) return forbidden()
    const sheet = findSheet(String(params.sheetId))
    if (!sheet) return errorResponse(404, 'الشيت غير موجود')
    return HttpResponse.json(sheetDetails(sheet))
  }),

  http.put(`${env.apiUrl}/sheets/:sheetId/questions/:questionId`, async ({ params, request }) => {
    await delay(300)
    if (!canManage(request)) return forbidden()
    const sheet = findSheet(String(params.sheetId))
    const questionId = String(params.questionId)
    if (!sheet || !sheetHasQuestion(sheet, questionId)) {
      return errorResponse(404, 'السؤال غير موجود في هذا الشيت')
    }
    const body = (await request.json().catch(() => null)) as UpdateSheetQuestionRequest | null
    const problem = validateQuestion(body)
    if (problem) return errorResponse(400, problem)
    updateQuestionConfig(questionId, {
      type: body!.type,
      target: body!.target,
      fieldId: body!.fieldId,
      options: (body!.options ?? []).map((option) => ({
        id: crypto.randomUUID(),
        optionText: option.optionText.trim(),
        tagIds: option.tagIds,
      })),
    })
    return new HttpResponse(null, { status: 204 })
  }),

  // نفس ImportContactsCommandHandler: يدعم حملة محددة أو كل الحملات قيد التنفيذ (بدون campaignId)
  http.post(`${env.apiUrl}/contacts/import`, async ({ request }) => {
    await delay(900)
    const campaignId = new URL(request.url).searchParams.get('campaignId')

    const targets = campaignId
      ? [findMockCampaign(campaignId)].filter(Boolean)
      : getActiveImportCampaigns()

    if (campaignId) {
      const campaign = targets[0]
      if (!campaign || campaign.status !== 'InProgress') {
        return errorResponse(404, 'الحملة المطلوبة غير موجودة أو غير نشطة')
      }
    }

    const campaignErrors: ImportContactsResultDto['campaignErrors'] = []
    const sheetResults: SheetImportSummaryDto[] = []

    for (const campaign of targets) {
      if (!campaign) continue
      if (campaign.status !== 'InProgress') continue

      if (!campaign.spreadsheetId) {
        campaignErrors.push({
          campaignId: campaign.id,
          campaignTitle: campaign.title,
          errorMessage: 'لم يتم ربط الحملة بملف جدول بيانات (Google Sheet)',
        })
        continue
      }

      const sheets = campaignSheets(campaign.id)
      if (sheets.length === 0) {
        campaignErrors.push({
          campaignId: campaign.id,
          campaignTitle: campaign.title,
          errorMessage: 'لا توجد تبويبات مزامنة لهذه الحملة',
        })
        continue
      }

      sheets.forEach((sheet, index) => {
        if (!sheetHasPhone(sheet)) {
          sheetResults.push({
            sheetId: sheet.id,
            sheetName: sheet.name,
            isSuccess: false,
            sheetErrorMessage: 'لا يوجد عمود مربوط برقم الهاتف في هذا الشيت',
            totalRows: 0,
            importedCount: 0,
            importedWithWarningsCount: 0,
            duplicateCount: 0,
            failedCount: 0,
            warnings: [],
            rowErrors: [],
          })
          return
        }

        const rowErrors = [
          { rowNumber: 7 + index, identifier: '09••••12', errorMessage: 'رقم الهاتف غير صالح' },
          {
            rowNumber: 15 + index,
            identifier: 'سلمى ديب',
            errorMessage: 'رقم الهاتف مطلوب',
          },
        ]
        sheetResults.push({
          sheetId: sheet.id,
          sheetName: sheet.name,
          isSuccess: true,
          sheetErrorMessage: null,
          totalRows: 20 + index * 7,
          importedCount: 16 + index * 7,
          importedWithWarningsCount: 2,
          duplicateCount: 0,
          failedCount: rowErrors.length,
          warnings: [
            { studentId: `mock-student-${index}-1`, message: 'تعذر ربط المنصة المكتوبة في الصف.' },
            { studentId: `mock-student-${index}-2`, message: 'بعض الإجابات الاختيارية غير مكتملة.' },
          ],
          rowErrors,
        })
      })
    }

    const body: ImportContactsResultDto = {
      totalSheetsProcessed: sheetResults.length,
      totalRows: sheetResults.reduce((sum, sheet) => sum + sheet.totalRows, 0),
      importedCount: sheetResults.reduce((sum, sheet) => sum + sheet.importedCount, 0),
      importedWithWarningsCount: sheetResults.reduce((sum, sheet) => sum + sheet.importedWithWarningsCount, 0),
      duplicateCount: sheetResults.reduce((sum, sheet) => sum + sheet.duplicateCount, 0),
      failedCount: sheetResults.reduce((sum, sheet) => sum + sheet.failedCount, 0),
      campaignErrors,
      sheetResults,
    }
    return HttpResponse.json(body)
  }),
]
