import { api } from '@/api/client'
import type {
  ImportCustomersInput,
  ImportInspectResult,
  ImportResult,
  ImportReviewResult,
  InspectInput,
  ReviewImportInput,
} from '../types'

// قراءة مصدر البيانات (ملف أو رابط Google Sheets) وإرجاع الأعمدة
export async function inspectImport(
  input: InspectInput,
  signal?: AbortSignal,
): Promise<ImportInspectResult> {
  if (input.source === 'file') {
    const form = new FormData()
    form.append('file', input.file)
    if (input.campaignId) form.append('campaignId', input.campaignId)
    // لا نضبط Content-Type يدوياً: المتصفح يضيف boundary الصحيح
    const { data } = await api.post<ImportInspectResult>('/contacts/import/inspect', form, {
      signal,
      // نمنع axios من تحويل FormData إلى JSON بسبب الـheader الافتراضي application/json
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return data
  }

  const { data } = await api.post<ImportInspectResult>(
    '/contacts/import/inspect',
    { sheetUrl: input.sheetUrl, campaignId: input.campaignId },
    { signal },
  )
  return data
}

// فحص الصفوف بعد المطابقة دون إضافة أي بيانات
export async function reviewImport(input: ReviewImportInput): Promise<ImportReviewResult> {
  const { data } = await api.post<ImportReviewResult>('/contacts/import/review', input)
  return data
}

// تنفيذ الاستيراد
export async function importCustomers(input: ImportCustomersInput): Promise<ImportResult> {
  const { data } = await api.post<ImportResult>('/contacts/import', input)
  return data
}
