import type { LookupField } from '@/features/lookups'
import type { QuestionTarget, QuestionType } from '../types'

// قواعد UpdateQuestionCommandValidator و QuestionConfigurationSeedRules في الباك، في مكان واحد.

/** الأهداف التي لها إعدادات فعلية في الباك (Choice/MultipleChoice/Boolean لكل منهما، و Text حسب الحقل) */
export const EDITABLE_TARGETS: readonly QuestionTarget[] = ['Student', 'Contact']

/** Skip: العمود لا يُستورد، فلا هدف ولا حقل ولا خيارات */
export const needsTarget = (type: QuestionType | '') => type !== '' && type !== 'Skip'

/** Text: الإجابة تُكتب في حقل محدد (Field) بلا خيارات */
export const needsField = (type: QuestionType | '') => type === 'Text'

/** Choice و MultipleChoice و Boolean: خيارات لكل منها وسم واحد على الأقل */
export const needsOptions = (type: QuestionType | '') =>
  type === 'Choice' || type === 'MultipleChoice' || type === 'Boolean'

type EditableTarget = 'Student' | 'Contact'

/** A text question's target comes from its field (the backend matches type + target + field). */
export const fieldTarget = (field: LookupField | undefined): EditableTarget | undefined =>
  field?.target === 'Student' || field?.target === 'Contact' ? field.target : undefined

/** Older APIs send fields without a target; then the target is still picked by hand. */
export const fieldsHaveTargets = (fields: LookupField[]) =>
  fields.some((field) => field.target !== undefined)

export const OPTION_TEXT_MAX = 300
export const TAG_NAME_MAX = 100
/** السؤال المنطقي: خيار واحد على الأقل وخياران على الأكثر */
export const BOOLEAN_MAX_OPTIONS = 2
