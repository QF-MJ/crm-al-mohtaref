import { z } from 'zod'

// نفس قواعد CreateIssueCommandValidator و UpdateIssueCommandValidator
// و UpdateIssueResolutionNoteCommandValidator في الباك. الرسائل مفاتيح ترجمة.

export const ISSUE_TITLE_MAX = 200
export const ISSUE_TEXT_MAX = 2000

export const issueFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'validation.required')
    .max(ISSUE_TITLE_MAX, 'validation.maxLength'),
  description: z.string().trim().max(ISSUE_TEXT_MAX, 'validation.maxLength'),
})

export type IssueFormValues = z.infer<typeof issueFormSchema>

export const emptyIssueFormValues: IssueFormValues = { title: '', description: '' }

/** الوصف الفارغ يُرسل null كما يتوقع الباك (string? Description) */
export function toIssueRequest(values: IssueFormValues) {
  return { title: values.title, description: values.description || null }
}
