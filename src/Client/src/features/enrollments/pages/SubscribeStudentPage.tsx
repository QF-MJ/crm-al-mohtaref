import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { paths } from '@/app/router/paths'
import { ErrorState } from '@/components/common/ErrorState'
import { PageHeader } from '@/components/common/PageHeader'
import {
  BASE_SECTIONS,
  useContactProfile,
  usePrefetchSiblingProfiles,
  type UnifiedProfileSection,
} from '@/features/clients'
import { useCampaignsByTitle } from '@/features/lookups'
import { useAccess } from '@/permissions/useAccess'
import { EnrollmentForm } from '../components/EnrollmentForm'
import { EnrollmentSuccess, type EnrollmentResult } from '../components/EnrollmentSuccess'

const SECTIONS: UnifiedProfileSection[] = [
  ...BASE_SECTIONS,
  'StudentCampaignLeads',
  'StudentEnrollments',
]

export function SubscribeStudentPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { studentId = '' } = useParams<{ studentId: string }>()
  const access = useAccess()
  const profileQuery = useContactProfile({ studentId }, SECTIONS)
  // The profile returns campaign titles without ids
  const leads = profileQuery.data?.student?.campaignLeads
  const titles = [...new Set((leads ?? []).map((lead) => lead.campaignTitle.trim()))].filter(
    Boolean,
  )
  const ownCampaigns = useCampaignsByTitle(titles)
  const [result, setResult] = useState<EnrollmentResult>()

  usePrefetchSiblingProfiles(studentId, profileQuery.data, SECTIONS)

  const profileUrl = `${paths.studentProfile(studentId)}?tab=enrollments`
  const failed = profileQuery.isError ? profileQuery : ownCampaigns.error ? ownCampaigns : null

  return (
    <section className="space-y-5">
      <PageHeader
        backTo={profileUrl}
        backLabel={t('enrollments.backToProfile')}
        breadcrumb={
          <>
            {access.can('contacts.view') && (
              <>
                <Link to={paths.clients} className="hover:text-primary hover:underline">
                  {t('contacts.profile.breadcrumbClients')}
                </Link>
                <span aria-hidden="true"> / </span>
              </>
            )}
            <Link to={profileUrl} className="hover:text-primary hover:underline">
              {profileQuery.data?.contact?.mainInfo?.fullName || t('contacts.profile.title')}
            </Link>
            <span aria-hidden="true"> / </span>
            <span aria-current="page">{t('enrollments.title')}</span>
          </>
        }
        title={t('enrollments.title')}
        description={result ? undefined : t('enrollments.subtitle')}
      />

      {result ? (
        <EnrollmentSuccess result={result} onAnother={() => setResult(undefined)} />
      ) : failed ? (
        <div className="rounded-xl border border-border bg-card">
          <ErrorState
            error={failed.error}
            onRetry={() => void failed.refetch()}
            isRetrying={failed.isFetching}
          />
        </div>
      ) : !profileQuery.data || ownCampaigns.isPending ? (
        <FormSkeleton />
      ) : (
        <EnrollmentForm
          key={studentId}
          studentId={studentId}
          profile={profileQuery.data}
          ownCampaigns={ownCampaigns.data}
          onStudentChange={(id) => navigate(paths.studentSubscribe(id), { replace: true })}
          onSuccess={setResult}
          onCancel={() => navigate(profileUrl)}
        />
      )}
    </section>
  )
}

function FormSkeleton() {
  return (
    <div aria-busy="true" className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-4 rounded-xl border border-border bg-card p-5">
        {[0, 1, 2, 3, 4].map((row) => (
          <div key={row} className="h-11 animate-pulse rounded-lg bg-muted" />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-xl border border-border bg-muted" />
    </div>
  )
}
