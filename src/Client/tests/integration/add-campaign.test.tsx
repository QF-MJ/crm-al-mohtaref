import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { currentPath, openApp, recordRequests, signInAs, signOut } from '../setup/app'
import { server } from '../setup/server'
import { text } from '../setup/text'

type User = Awaited<ReturnType<typeof openApp>>

const TRACK = 'البرمجة للأطفال'
const EXISTING_TITLE = 'برمجة_2026_01_01'

const titleInput = () => screen.findByLabelText(text('campaigns.campaignTitle'))
const budgetInput = () => screen.findByLabelText(text('campaigns.budget'))
const save = async (user: User) =>
  user.click(await screen.findByRole('button', { name: text('campaigns.create') }))

async function fillForm(user: User, values: { title: string; budget?: string }) {
  await user.type(await titleInput(), values.title)
  await user.click(screen.getByLabelText(text('campaigns.track')))
  await user.click(await screen.findByRole('option', { name: TRACK }))
  await user.type(await budgetInput(), values.budget ?? '1500.5')
  await user.type(screen.getByLabelText(text('campaigns.description')), 'Test description')
  await user.click(screen.getByLabelText('Facebook'))
}

describe('Use case: Add campaign', () => {
  beforeEach(async () => {
    signOut()
    await signInAs('marketing')
  })

  it('creates a campaign, opens its details, then lists it', async () => {
    const requests = recordRequests('POST', '/api/campaigns')
    const user = await openApp('/campaigns')
    await user.click(await screen.findByRole('link', { name: text('campaigns.create') }))
    await fillForm(user, { title: 'New test campaign' })
    await save(user)

    expect(await screen.findByText(text('campaigns.createSuccess'))).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'New test campaign' })).toBeVisible()
    expect(currentPath()).toMatch(/^\/campaigns\/[0-9a-f-]{36}$/)
    expect(screen.getAllByText(text('campaigns.statuses.New')).length).toBeGreaterThan(0)
    expect(screen.getByText(TRACK)).toBeVisible()
    expect(screen.getByText('Facebook')).toBeVisible()

    expect(requests).toHaveLength(1)
    expect(await requests[0].json()).toEqual({
      title: 'New test campaign',
      description: 'Test description',
      trackId: '00000000-0000-0000-0000-000000000301',
      budget: 1500.5,
      platformIds: ['00000000-0000-0000-0000-000000000701'],
    })

    await user.click(screen.getByRole('link', { name: text('campaigns.backToList') }))
    const row = (await screen.findByRole('link', { name: 'New test campaign' })).closest('tr')!
    expect(within(row).getByText(text('campaigns.statuses.New'))).toBeVisible()
  })

  it('shows the missing fields and saves nothing', async () => {
    const requests = recordRequests('POST', '/api/campaigns')
    const user = await openApp('/campaigns/new')
    await titleInput()
    await save(user)

    expect(await screen.findAllByText(text('validation.required'))).toHaveLength(3)
    expect(screen.getByText(text('campaigns.validation.platformRequired'))).toBeVisible()
    expect(requests).toHaveLength(0)
  })

  it('rejects a negative budget, then saves after it is corrected', async () => {
    const requests = recordRequests('POST', '/api/campaigns')
    const user = await openApp('/campaigns/new')
    await fillForm(user, { title: 'Budget campaign', budget: '-50' })
    await save(user)

    expect(await screen.findByText(text('campaigns.validation.budgetMin'))).toBeVisible()
    expect(requests).toHaveLength(0)

    await user.clear(await budgetInput())
    await user.type(await budgetInput(), '50')
    await save(user)
    expect(await screen.findByRole('heading', { name: 'Budget campaign' })).toBeVisible()
  })

  it('keeps the entered data when the title is already used', async () => {
    const user = await openApp('/campaigns/new')
    await fillForm(user, { title: EXISTING_TITLE })
    await save(user)

    expect(await screen.findByText('عنوان الحملة مستخدم مسبقاً')).toBeVisible()
    expect(currentPath()).toBe('/campaigns/new')
    expect(await titleInput()).toHaveValue(EXISTING_TITLE)
    expect(await budgetInput()).toHaveValue('1500.5')
  })

  it('shows a general message when the server fails', async () => {
    server.use(http.post('/api/campaigns', () => new HttpResponse(null, { status: 500 })))
    const user = await openApp('/campaigns/new')
    await fillForm(user, { title: 'Server error campaign' })
    await save(user)

    expect(await screen.findByText(text('errors.server'))).toBeVisible()
    expect(currentPath()).toBe('/campaigns/new')
  })

  it('cancels without saving', async () => {
    const requests = recordRequests('POST', '/api/campaigns')
    const user = await openApp('/campaigns/new')
    await user.type(await titleInput(), 'Cancelled campaign')
    await user.click(screen.getByRole('button', { name: text('actions.cancel') }))

    expect(await screen.findByRole('link', { name: EXISTING_TITLE })).toBeInTheDocument()
    expect(currentPath()).toBe('/campaigns')
    expect(screen.queryByText('Cancelled campaign')).not.toBeInTheDocument()
    expect(requests).toHaveLength(0)
  })

  it('offers a retry when tracks and platforms fail to load', async () => {
    server.use(http.get('/api/lookups', () => new HttpResponse(null, { status: 500 })))
    const user = await openApp('/campaigns/new')
    const retry = await screen.findByRole('button', { name: text('actions.retry') })

    server.resetHandlers()
    await user.click(retry)
    expect(await titleInput()).toBeVisible()
  })

  it('lets the administration manager open the form', async () => {
    signOut()
    await signInAs('admin')
    await openApp('/campaigns/new')
    expect(await titleInput()).toBeVisible()
  })

  it('refuses users without permission', async () => {
    signOut()
    await signInAs('salesemp')
    await openApp('/campaigns/new')

    expect(await screen.findByRole('heading', { name: text('errors.forbidden') })).toBeVisible()
    expect(screen.queryByLabelText(text('campaigns.campaignTitle'))).not.toBeInTheDocument()
  })
})
