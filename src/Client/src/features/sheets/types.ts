// الأشكال مطابقة للباك الفعلي (SheetsController و Sheets/Dtos في feature/campaign/main).
// التعدادات تُرسل وتُستقبل بالاسم الإنجليزي (JsonStringEnumConverter في Program.cs).

/** QuestionType في الباك (Domain/Entities/Questions/QuestionType.cs) */
export const QUESTION_TYPES = ['Text', 'Choice', 'MultipleChoice', 'Boolean', 'Skip'] as const
export type QuestionType = (typeof QUESTION_TYPES)[number]

/** QuestionTarget في الباك. None موجودة في الـ enum لكن لا إعداد (QuestionConfiguration) يستخدمها */
export type QuestionTarget = 'Student' | 'Contact' | 'None'

export interface SheetOptionTag {
  id: string
  name: string
}

export interface SheetQuestionOption {
  id: string
  optionText: string
  tags: SheetOptionTag[]
}

/**
 * SheetQuestionDto. السؤال = اسم عمود في الشيت.
 * الحقول الاختيارية تُحذف من الرد إذا كانت null (JsonIgnore WhenWritingNull)،
 * فالسؤال غير المُعدّ بعد يأتي بلا type.
 */
export interface SheetQuestion {
  id: string
  text: string
  type?: QuestionType
  target?: QuestionTarget
  fieldId?: string
  fieldDisplayName?: string
  options?: SheetQuestionOption[]
}

/** GET /api/sheets/{id} → SheetDetailsDto */
export interface SheetDetails {
  id: string
  name: string
  questions: SheetQuestion[]
}

/** جسم PUT /api/sheets/{sheetId}/questions/{questionId} (UpdateQuestionRequest) */
export interface UpdateQuestionRequest {
  type: QuestionType
  target: QuestionTarget | null
  fieldId: string | null
  options: { optionText: string; tagIds: string[] }[] | null
}
