import { z } from 'zod'
import { dayStart } from '@/features/tasks'
import { ISSUE_TYPES, type CreateIssueRequest, type IssueType } from '../types'

// نفس قواعد CreateIssueCommandValidator و UpdateIssueCommandValidator
// و CreateTaskCommandValidator (المهمة المرتبطة) في الباك. الرسائل مفاتيح ترجمة.

export const ISSUE_TITLE_MAX = 200
export const ISSUE_TEXT_MAX = 2000

const titleField = z
  .string()
  .trim()
  .min(1, 'validation.required')
  .max(ISSUE_TITLE_MAX, 'validation.maxLength')

const descriptionField = z.string().trim().max(ISSUE_TEXT_MAX, 'validation.maxLength')

/** مشكلة المدرّس لا ترتبط بعملاء؛ كل الأنواع الأخرى تحتاج عميلاً واحداً على الأقل */
export function issueTypeNeedsCustomers(type: IssueType | ''): boolean {
  return type !== '' && type !== 'Instructor'
}

/** عميل مختار: جهة اتصال + طالب واحد بالضبط (قاعدة مهام المشاكل في الباك) */
export const pickedCustomerSchema = z.object({
  contactId: z.string().min(1),
  contactName: z.string(),
  studentId: z.string().min(1),
  studentName: z.string(),
})

export type PickedCustomer = z.infer<typeof pickedCustomerSchema>

// --- التعديل (PUT): العنوان والوصف فقط ---

export const issueEditSchema = z.object({
  title: titleField,
  description: descriptionField,
})

export type IssueEditValues = z.infer<typeof issueEditSchema>

/** الوصف الفارغ يُرسل null كما يتوقع الباك (string? Description) */
export function toUpdateIssueRequest(values: IssueEditValues) {
  return { title: values.title, description: values.description || null }
}

// --- الإنشاء (POST): المشكلة + المهمة المرتبطة بها ---

export const issueCreateSchema = z
  .object({
    title: titleField,
    description: descriptionField,
    // '' = لم يُختر بعد؛ نرفضه برسالة "مطلوب" بدل رسالة zod العامة
    issueType: z.union([z.enum(ISSUE_TYPES), z.literal('')]),
    /** YYYY-MM-DD */
    startDate: z.string().min(1, 'validation.required'),
    /** YYYY-MM-DD */
    endDate: z.string().min(1, 'validation.required'),
    assignedToUserId: z.string().min(1, 'validation.required'),
    customers: z.array(pickedCustomerSchema),
  })
  .superRefine((values, ctx) => {
    if (values.issueType === '') {
      ctx.addIssue({ code: 'custom', path: ['issueType'], message: 'validation.required' })
    }
    // الباك يقارن التاريخ فقط (أعمدة date)، ونص YYYY-MM-DD يُقارن أبجدياً بشكل صحيح
    if (values.startDate && values.endDate && values.endDate < values.startDate) {
      ctx.addIssue({ code: 'custom', path: ['endDate'], message: 'validation.endBeforeStart' })
    }
    if (issueTypeNeedsCustomers(values.issueType) && values.customers.length === 0) {
      ctx.addIssue({ code: 'custom', path: ['customers'], message: 'issues.customers.required' })
    }
  })

export type IssueCreateValues = z.infer<typeof issueCreateSchema>

export function emptyIssueCreateValues(assignedToUserId: string): IssueCreateValues {
  return {
    title: '',
    description: '',
    issueType: '',
    startDate: '',
    endDate: '',
    assignedToUserId,
    customers: [],
  }
}

/** يُستدعى بعد نجاح التحقق فقط، فالنوع مضمون أنه ليس فارغاً */
export function toCreateIssueRequest(values: IssueCreateValues): CreateIssueRequest {
  const issueType = values.issueType as IssueType
  const customers = issueTypeNeedsCustomers(issueType) ? values.customers : []
  return {
    title: values.title,
    description: values.description || null,
    issueType,
    startTime: dayStart(values.startDate),
    endTime: dayStart(values.endDate),
    assignedToUserId: values.assignedToUserId,
    subTasks:
      customers.length > 0
        ? customers.map((customer) => ({
            contactId: customer.contactId,
            studentIds: [customer.studentId],
          }))
        : null,
  }
}
