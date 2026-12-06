import { delay, http, HttpResponse } from 'msw'
import { env } from '@/lib/env'
import type {
  ImportColumn,
  ImportDuplicateRow,
  ImportErrorRow,
  ImportInspectResult,
  ImportMapping,
  ImportResult,
  ImportReviewResult,
  ImportSource,
} from '@/features/clients/importer/types'

// محاكاة عقد استيراد العملاء (IN-02) حتى ينفّذه الباك:
//   POST /api/contacts/import/inspect  → أعمدة المصدر + مطابقة أولية
//   POST /api/contacts/import/review   → فحص الصفوف (تكرار/أخطاء/جاهز)
//   POST /api/contacts/import          → تنفيذ الاستيراد + الملخص

const columns: ImportColumn[] = [
  { id: 'col-name', label: 'الاسم', sample: 'رنا الحمصي' },
  { id: 'col-phone', label: 'رقم الموبايل', sample: '09•• ••• •••' },
  { id: 'col-interest', label: 'الاهتمام', sample: 'برمجة' },
  { id: 'col-notes', label: 'ملاحظات', sample: 'يفضّل مساءً' },
  { id: 'col-date', label: 'تاريخ التسجيل', sample: '12/10/2026' },
]

const duplicates: ImportDuplicateRow[] = [
  { row: 9, name: 'سلمى ديب', reason: 'الهاتف موجود لدى عميل مسجّل' },
  { row: 31, name: 'يوسف عيسى', reason: 'الهاتف موجود لدى عميل مسجّل' },
  { row: 44, name: 'ليان حداد', reason: 'الهاتف موجود لدى عميل مسجّل' },
  { row: 52, name: 'عمر الخطيب', reason: 'الهاتف موجود لدى عميل مسجّل' },
  { row: 67, name: 'نور النجار', reason: 'الهاتف موجود لدى عميل مسجّل' },
  { row: 81, name: 'كريم الحمصي', reason: 'الهاتف موجود لدى عميل مسجّل' },
  { row: 103, name: 'مايا عيسى', reason: 'الهاتف موجود لدى عميل مسجّل' },
  { row: 118, name: 'زياد ديب', reason: 'الهاتف موجود لدى عميل مسجّل' },
]

const errors: ImportErrorRow[] = [
  { row: 17, issue: 'رقم الهاتف غير صالح' },
  { row: 53, issue: 'المادة المهتم بها فارغة' },
  { row: 78, issue: 'رقم الهاتف غير صالح' },
  { row: 96, issue: 'المادة المهتم بها فارغة' },
]

interface MockImportSession {
  source: ImportSource
  totalRows: number
  fileName?: string
  sheetUrl?: string
}

const sessions = new Map<string, MockImportSession>()
let sessionSeq = 0

const errorResponse = (status: number, message: string) =>
  HttpResponse.json({ status, message }, { status })

function readMapping(value: unknown): ImportMapping | undefined {
  if (!value || typeof value !== 'object') return undefined
  const mapping = value as Record<string, unknown>
  return {
    fullName: String(mapping.fullName ?? ''),
    phone: String(mapping.phone ?? ''),
    interest: String(mapping.interest ?? ''),
    students: String(mapping.students ?? ''),
    notes: String(mapping.notes ?? ''),
  }
}

export const importHandlers = [
  http.post(`${env.apiUrl}/contacts/import/inspect`, async ({ request }) => {
    await delay(500)
    const contentType = request.headers.get('content-type') ?? ''
    let source: ImportSource = 'sheet'
    let fileName: string | undefined
    let sheetUrl: string | undefined

    if (contentType.includes('multipart/form-data')) {
      const form = await request.formData()
      const file = form.get('file')
      if (!file || typeof file === 'string' || !('name' in file)) {
        return errorResponse(400, 'لم يتم إرسال ملف صالح')
      }
      source = 'file'
      fileName = file.name
    } else {
      const body = (await request.json()) as { sheetUrl?: string }
      sheetUrl = String(body?.sheetUrl ?? '').trim()
      if (!sheetUrl.includes('docs.google.com/spreadsheets')) {
        return errorResponse(400, 'رابط Google Sheets غير صالح')
      }
    }

    const token = `mock-import-${++sessionSeq}`
    sessions.set(token, { source, totalRows: 124, fileName, sheetUrl })

    const body: ImportInspectResult = {
      token,
      source,
      totalRows: 124,
      columns,
      suggestedMapping: {
        fullName: 'col-name',
        phone: 'col-phone',
        interest: 'col-interest',
        notes: 'col-notes',
      },
      file: fileName ? { name: fileName, size: 248_320 } : undefined,
      sheet: sheetUrl ? { url: sheetUrl, title: 'عملاء حملة البرمجة للأطفال' } : undefined,
    }
    return HttpResponse.json(body)
  }),

  http.post(`${env.apiUrl}/contacts/import/review`, async ({ request }) => {
    await delay(600)
    const payload = (await request.json()) as { token?: string; mapping?: unknown }
    const session = payload?.token ? sessions.get(payload.token) : undefined
    if (!session) {
      return errorResponse(404, 'انتهت صلاحية جلسة الاستيراد. أعد رفع الملف.')
    }

    const mapping = readMapping(payload.mapping)
    if (!mapping?.phone || !mapping.interest) {
      return errorResponse(400, 'طابِق رقم الهاتف والمادة المهتم بها قبل المراجعة')
    }

    const body: ImportReviewResult = {
      totalRows: session.totalRows,
      readyCount: session.totalRows - duplicates.length - errors.length,
      duplicateCount: duplicates.length,
      errorCount: errors.length,
      duplicates,
      errors,
    }
    return HttpResponse.json(body)
  }),

  http.post(`${env.apiUrl}/contacts/import`, async ({ request }) => {
    await delay(900)
    const payload = (await request.json()) as { token?: string; mapping?: unknown }
    const session = payload?.token ? sessions.get(payload.token) : undefined
    if (!session) {
      return errorResponse(404, 'انتهت صلاحية جلسة الاستيراد. أعد رفع الملف.')
    }

    const mapping = readMapping(payload.mapping)
    if (!mapping?.phone || !mapping.interest) {
      return errorResponse(400, 'طابِق رقم الهاتف والمادة المهتم بها قبل الاستيراد')
    }

    const body: ImportResult = {
      importedCount: session.totalRows - duplicates.length - errors.length,
      duplicateCount: duplicates.length,
      errorCount: errors.length,
      errors,
    }
    return HttpResponse.json(body)
  }),
]
