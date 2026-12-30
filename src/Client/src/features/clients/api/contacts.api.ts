import { api } from '@/api/client'
import type {
  Contact,
  ContactsPage,
  ContactFilters,
  CreateNoteInput,
  CreatePaymentInput,
  UpdateContactInput,
  UpdateStudentInput,
} from '../types'

// الاستجابة الفعلية: { items: [{ id, name, students: [{ id, name }] }], page: { pageNumber, hasNextPage } }
// pageNumber القادم من /contacts غير موثوق (الباك يرسل PageSize بدلاً منه)،
// لذلك الواجهة تتتبع رقم الصفحة محلياً وتعتمد hasNextPage فقط.
export function getContacts(filters: ContactFilters, signal?: AbortSignal) {
  return api
    .get<ContactsPage>('/contacts', {
      params: {
        pageNumber: filters.pageNumber,
        campaignId: filters.campaignId,
        trackId: filters.trackId,
        leadStatus: filters.leadStatus,
        contactStatus: filters.contactStatus,
        paymentStatus: filters.paymentStatus,
        tagIds: filters.tagIds,
        studentName: filters.studentName,
        contactName: filters.contactName,
        phoneNumber: filters.phoneNumber,
      },
      // مفاتيح متكررة: tagIds=a&tagIds=b
      paramsSerializer: { indexes: null },
      signal,
    })
    .then((response) => normalizePage(response.data))
}

function normalizePage(data: ContactsPage): ContactsPage {
  return {
    items: Array.isArray(data?.items) ? data.items.map(normalizeContact) : [],
    page: data?.page,
  }
}

function normalizeContact(contact: Contact): Contact {
  return {
    id: String(contact?.id ?? ''),
    name: contact?.name ?? '',
    students: Array.isArray(contact?.students)
      ? contact.students.map((student) => ({
          id: String(student?.id ?? ''),
          name: student?.name ?? '',
        }))
      : [],
  }
}

// الباك يرجّع Guid الملاحظة الجديدة كنص في جسم الرد 200
export function createNote(contactId: string, body: CreateNoteInput, signal?: AbortSignal) {
  return api
    .post<string>(`/contacts/${encodeURIComponent(contactId)}/notes`, body, { signal })
    .then((response) => String(response.data))
}

// Assumed contract: the backend has no payment endpoint yet
export function createPayment(enrollmentId: string, body: CreatePaymentInput) {
  return api
    .post<string>(`/enrollment/${encodeURIComponent(enrollmentId)}/payments`, body)
    .then((response) => String(response.data))
}

// PUT /api/contacts/notes/{noteId} { text, source } → 204. لصاحب الملاحظة أو مدير الإدارة (الباك يرجع 403 لغيرهما)
export function updateNote(noteId: string, body: CreateNoteInput) {
  return api.put<void>(`/contacts/notes/${encodeURIComponent(noteId)}`, body).then(() => undefined)
}

// PUT /api/students/{studentId} { fullName, tagIds? } → 204. الإدارة أو المبيعات
export function updateStudent(studentId: string, body: UpdateStudentInput) {
  return api.put<void>(`/students/${encodeURIComponent(studentId)}`, body).then(() => undefined)
}

// PUT /api/contacts/{contactId} — تعديل بيانات جهة التواصل
export function updateContact(
  contactId: string,
  body: UpdateContactInput,
  signal?: AbortSignal,
) {
  return api
    .put<void>(`/contacts/${encodeURIComponent(contactId)}`, body, { signal })
    .then(() => undefined)
}
