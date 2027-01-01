import { api } from '@/api/client'
import type { Course, CreateEnrollmentRequest } from '../types'

interface LookupCourseDto {
  courseId?: string
  courseName?: string
  startTime?: string
}

/** GET /api/lookups/campaigns/{campaignId}/courses: upcoming courses only */
export function getCampaignCourses(campaignId: string, signal?: AbortSignal): Promise<Course[]> {
  return api
    .get<LookupCourseDto[]>(`/lookups/campaigns/${encodeURIComponent(campaignId)}/courses`, {
      signal,
    })
    .then(({ data }) =>
      (Array.isArray(data) ? data : [])
        .map((dto) => ({
          id: String(dto.courseId ?? ''),
          name: dto.courseName?.trim() ?? '',
          startTime: dto.startTime ?? '',
        }))
        .filter((course) => course.id)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    )
}

/** POST /api/enrollment: returns the new enrollment id */
export function createEnrollment(body: CreateEnrollmentRequest) {
  return api.post<string>('/enrollment', body).then((response) => response.data)
}
