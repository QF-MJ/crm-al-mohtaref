import { api } from '@/api/client'
import type { SheetDetails, UpdateQuestionRequest } from '../types'

// كل هذه الطلبات لمدير التسويق أو مدير الإدارة فقط (AuthorizePermisions على الأوامر).

// GET /api/sheets/{id} → SheetDetailsDto (اسم الشيت وأسئلته مع إعدادها وخياراتها ووسومها)
export function getSheet(sheetId: string, signal?: AbortSignal) {
  return api
    .get<SheetDetails>(`/sheets/${encodeURIComponent(sheetId)}`, { signal })
    .then((response) => ({
      ...response.data,
      questions: Array.isArray(response.data?.questions) ? response.data.questions : [],
    }))
}

// PUT /api/sheets/{sheetId}/questions/{questionId} → 204 (UpdateQuestionCommand)
// 404 إذا لم يوجد إعداد مطابق (النوع + الهدف + الحقل)، 409 إذا تغيّر إعداد سؤال مستخدم في شيتات أخرى.
export function updateQuestion(sheetId: string, questionId: string, body: UpdateQuestionRequest) {
  return api
    .put<void>(
      `/sheets/${encodeURIComponent(sheetId)}/questions/${encodeURIComponent(questionId)}`,
      body,
    )
    .then(() => undefined)
}

// POST /api/tags { name } → 201 + معرّف الوسم (CreateTagCommand). 409 إذا كان الاسم موجوداً.
export function createTag(name: string) {
  return api.post<string>('/tags', { name }).then((response) => String(response.data))
}
