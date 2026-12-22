import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { CampaignForm } from '@/features/campaigns/components/CampaignForm'
import { emptyCampaignFormValues } from '@/features/campaigns/schemas/campaign.schema'
import { text } from '../../setup/text'

const tracks = [{ id: 'track-1', name: 'Programming' }]
const platforms = [
  { id: 'platform-1', name: 'Facebook' },
  { id: 'platform-2', name: 'Instagram' },
]

function setup(props: Partial<Parameters<typeof CampaignForm>[0]> = {}) {
  const onSubmit = vi.fn()
  const onCancel = vi.fn()
  render(
    <CampaignForm
      defaultValues={emptyCampaignFormValues}
      tracks={tracks}
      platforms={platforms}
      isPending={false}
      submitLabel="Save"
      onSubmit={onSubmit}
      onCancel={onCancel}
      {...props}
    />,
  )
  return { user: userEvent.setup(), onSubmit, onCancel }
}

describe('CampaignForm', () => {
  it('submits the values the user entered', async () => {
    const { user, onSubmit } = setup()
    await user.type(screen.getByLabelText(text('campaigns.campaignTitle')), 'Summer')
    await user.click(screen.getByLabelText(text('campaigns.track')))
    await user.click(await screen.findByRole('option', { name: 'Programming' }))
    await user.type(screen.getByLabelText(text('campaigns.budget')), '250')
    await user.type(screen.getByLabelText(text('campaigns.description')), 'Kids courses')
    await user.click(screen.getByLabelText('Instagram'))
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit.mock.calls[0][0]).toEqual({
      title: 'Summer',
      description: 'Kids courses',
      trackId: 'track-1',
      budget: '250',
      platformIds: ['platform-2'],
    })
  })

  it('shows an error for each missing required field and does not submit', async () => {
    const { user, onSubmit } = setup()
    await user.click(screen.getByRole('button', { name: 'Save' }))

    // title, track and budget
    expect(await screen.findAllByText(text('validation.required'))).toHaveLength(3)
    expect(screen.getByText(text('campaigns.validation.platformRequired'))).toBeVisible()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('selects and unselects platforms', async () => {
    const { user } = setup()
    const facebook = screen.getByLabelText('Facebook')

    await user.click(facebook)
    expect(facebook).toBeChecked()
    await user.click(facebook)
    expect(facebook).not.toBeChecked()
  })

  it('calls onCancel without submitting', async () => {
    const { user, onSubmit, onCancel } = setup()
    await user.click(screen.getByRole('button', { name: text('actions.cancel') }))

    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('disables the buttons while saving', () => {
    setup({ isPending: true })
    expect(screen.getByRole('button', { name: text('campaigns.saving') })).toBeDisabled()
    expect(screen.getByRole('button', { name: text('actions.cancel') })).toBeDisabled()
  })

  it('displays the error message it receives', () => {
    setup({ errorMessage: 'Title already used' })
    expect(screen.getByRole('alert')).toHaveTextContent('Title already used')
  })
})
