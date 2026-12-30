import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createNote, createPayment, getContacts, updateContact, updateNote, updateStudent } from './contacts.api'
import type {
  ContactFilters,
  ContactsPage,
  CreateNoteInput,
  CreatePaymentInput,
  ProfileTag,
  UnifiedProfile,
  UpdateContactInput,
  UpdateStudentInput,
} from '../types'

const contactsKey = ['contacts'] as const

export interface CreateNoteVariables {
  contactId: string
  input: CreateNoteInput
}

/** الملاحظات وبيانات الطالب تظهر في الملف الموحد: نعيد جلب أقسامه المفتوحة فقط */
const profileKey = [...contactsKey, 'profile'] as const

export function useUpdateNote() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ noteId, input }: { noteId: string; input: CreateNoteInput }) =>
      updateNote(noteId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: profileKey }),
  })
}

export function useCreatePayment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ enrollmentId, input }: { enrollmentId: string; input: CreatePaymentInput }) =>
      createPayment(enrollmentId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: profileKey }),
  })
}

export function useUpdateStudent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ studentId, input }: { studentId: string; input: UpdateStudentInput }) =>
      updateStudent(studentId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: contactsKey }),
  })
}

export function useContacts(filters: ContactFilters, enabled = true) {
  return useQuery({
    queryKey: [...contactsKey, filters],
    queryFn: ({ signal }) => getContacts(filters, signal),
    enabled,
  })
}

export function useCreateNote() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ contactId, input }: CreateNoteVariables) => createNote(contactId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: contactsKey }),
  })
}

export interface UpdateContactVariables {
  contactId: string
  input: UpdateContactInput
  /** أسماء الوسوم المختارة، لتحديث الكاش محلياً دون إعادة جلب */
  tags?: ProfileTag[]
}

export function useUpdateContact() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ contactId, input }: UpdateContactVariables) =>
      updateContact(contactId, input),
    // بعد نجاح PUT نحدّث الكاش محلياً بدل إبطاله:
    // الإبطال كان يطلق GET إضافياً للملف/القائمة فور الحفظ (استدعاء API مرتين).
    onSuccess: (_result, { contactId, input, tags }) => {
      queryClient.setQueriesData<UnifiedProfile>(
        { queryKey: [...contactsKey, 'profile'] },
        (profile) => {
          const mainInfo = profile?.contact?.mainInfo
          if (!profile?.contact || !mainInfo || mainInfo.id !== contactId) return profile
          return {
            ...profile,
            contact: {
              ...profile.contact,
              mainInfo: {
                ...mainInfo,
                fullName: input.fullName,
                phoneNumber: input.phoneNumber,
              },
              tags: tags ?? profile.contact.tags,
            },
          }
        },
      )

      // الاسم في جدول العملاء المحمّل مسبقاً، دون إعادة جلب الصفحة
      const listQueries = {
        queryKey: contactsKey,
        predicate: (query: { state: { data: unknown } }) =>
          Array.isArray((query.state.data as ContactsPage | undefined)?.items),
      }
      queryClient.setQueriesData<ContactsPage>(listQueries, (page) =>
        page
          ? {
              ...page,
              items: page.items.map((contact) =>
                contact.id === contactId ? { ...contact, name: input.fullName } : contact,
              ),
            }
          : page,
      )
      // نتائج التصفية بالوسوم/الهاتف قد تتغير: نعلّم القوائم كقديمة فتُجلب عند العودة إليها فقط
      void queryClient.invalidateQueries({ ...listQueries, refetchType: 'none' })
    },
  })
}
