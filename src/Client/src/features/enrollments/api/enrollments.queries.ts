import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createEnrollment, getCampaignCourses } from './enrollments.api'

export function useCampaignCourses(campaignId: string) {
  return useQuery({
    queryKey: ['enrollments', 'courses', campaignId],
    queryFn: ({ signal }) => getCampaignCourses(campaignId, signal),
    enabled: Boolean(campaignId),
    staleTime: 60_000,
  })
}

export function useCreateEnrollment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createEnrollment,
    // Also after a failure: a 409 means the cached enrollments are out of date
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['contacts'] })
    },
  })
}
