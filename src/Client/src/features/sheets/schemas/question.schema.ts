import { z } from 'zod'
import { QUESTION_TYPES, type SheetQuestion, type UpdateQuestionRequest } from '../types'
import {
  BOOLEAN_MAX_OPTIONS,
  EDITABLE_TARGETS,
  needsField,
  needsOptions,
  needsTarget,
  OPTION_TEXT_MAX,
} from '../lib/questionRules'

// نفس قواعد UpdateQuestionCommandValidator و QuestionOptionCommandValidator في الباك.
// الرسائل مفاتيح ترجمة (sheets.validation.* أو validation.*).

const optionSchema = z.object({
  optionText: z.string(),
  tagIds: z.array(z.string()),
})

export const questionFormSchema = z
  .object({
    type: z.enum(QUESTION_TYPES).or(z.literal('')),
    target: z.enum(['Student', 'Contact', 'None']).or(z.literal('')),
    fieldId: z.string(),
    options: z.array(optionSchema),
  })
  .superRefine((values, ctx) => {
    if (values.type === '') {
      ctx.addIssue({ code: 'custom', path: ['type'], message: 'validation.required' })
      return
    }
    if (needsTarget(values.type) && values.target === '') {
      ctx.addIssue({ code: 'custom', path: ['target'], message: 'validation.required' })
    }
    if (needsField(values.type) && !values.fieldId) {
      ctx.addIssue({
        code: 'custom',
        path: ['fieldId'],
        message: 'sheets.validation.fieldRequired',
      })
    }
    if (!needsOptions(values.type)) return

    if (values.options.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['options'],
        message: 'sheets.validation.optionsRequired',
      })
      return
    }
    if (values.type === 'Boolean' && values.options.length > BOOLEAN_MAX_OPTIONS) {
      ctx.addIssue({
        code: 'custom',
        path: ['options'],
        message: 'sheets.validation.booleanOptions',
      })
    }

    // تكرار النص بعد trim وبدون حساسية لحالة الأحرف (HaveUniqueTexts في الباك)
    const seen = new Set<string>()
    values.options.forEach((option, index) => {
      const text = option.optionText.trim()
      if (!text) {
        ctx.addIssue({
          code: 'custom',
          path: ['options', index, 'optionText'],
          message: 'validation.required',
        })
      } else if (text.length > OPTION_TEXT_MAX) {
        ctx.addIssue({
          code: 'custom',
          path: ['options', index, 'optionText'],
          message: 'sheets.validation.optionTextMax',
        })
      } else {
        const key = text.toLocaleLowerCase()
        if (seen.has(key)) {
          ctx.addIssue({
            code: 'custom',
            path: ['options', index, 'optionText'],
            message: 'sheets.validation.optionDuplicate',
          })
        }
        seen.add(key)
      }
      if (option.tagIds.length === 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['options', index, 'tagIds'],
          message: 'sheets.validation.tagRequired',
        })
      }
    })
  })

export type QuestionFormValues = z.infer<typeof questionFormSchema>

/** يعبّئ الفورم من الإعداد الحالي للسؤال (أو فارغاً إن لم يُعدّ بعد) */
export function questionToFormValues(question: SheetQuestion): QuestionFormValues {
  const target = question.target
  return {
    type: question.type ?? '',
    // None only exists for text questions, where it comes from the field
    target:
      target && (EDITABLE_TARGETS.includes(target) || question.type === 'Text') ? target : '',
    fieldId: question.fieldId ?? '',
    options: (question.options ?? []).map((option) => ({
      optionText: option.optionText,
      tagIds: option.tags.map((tag) => tag.id),
    })),
  }
}

/** يبني جسم PUT: كل نوع يرسل ما يسمح به الـ validator فقط والباقي null */
export function formValuesToRequest(values: QuestionFormValues): UpdateQuestionRequest {
  if (values.type === '') throw new Error('Question type is required')
  return {
    type: values.type,
    target: needsTarget(values.type) && values.target ? values.target : null,
    fieldId: needsField(values.type) ? values.fieldId : null,
    options: needsOptions(values.type)
      ? values.options.map((option) => ({
          optionText: option.optionText.trim(),
          tagIds: [...new Set(option.tagIds)],
        }))
      : null,
  }
}
