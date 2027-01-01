import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createCourse, getCourse, getCourses, updateCourse } from './courses.api'
import type { CourseFilters, CourseRequest } from '../types'

export const courseKeys = {
  all: ['courses'] as const,
  list: (filters: CourseFilters) => ['courses', 'list', filters] as const,
  detail: (courseId: string) => ['courses', 'detail', courseId] as const,
}

export function useCourses(filters: CourseFilters) {
  return useQuery({
    queryKey: courseKeys.list(filters),
    queryFn: ({ signal }) => getCourses(filters, signal),
    // نبقي الصفحة الحالية ظاهرة أثناء تحميل التالية
    placeholderData: keepPreviousData,
  })
}

export function useCourse(courseId?: string) {
  return useQuery({
    queryKey: courseKeys.detail(courseId ?? ''),
    queryFn: ({ signal }) => getCourse(courseId!, signal),
    enabled: Boolean(courseId),
  })
}

export function useCreateCourse() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: CourseRequest) => createCourse(body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: courseKeys.all }),
  })
}

export function useUpdateCourse(courseId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: CourseRequest) => updateCourse(courseId, body),
    // الاسم والتواريخ تظهر في القائمة والتفاصيل
    onSuccess: () => queryClient.invalidateQueries({ queryKey: courseKeys.all }),
  })
}
