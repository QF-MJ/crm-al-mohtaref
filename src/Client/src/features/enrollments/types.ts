/** LookupCourseDto */
export interface Course {
  id: string
  name: string
  /** Local date-time without a timezone, as sent by the backend */
  startTime: string
}

/** Body of POST /api/enrollment */
export interface CreateEnrollmentRequest {
  courseId: string
  studentId: string
  payment: number
}
