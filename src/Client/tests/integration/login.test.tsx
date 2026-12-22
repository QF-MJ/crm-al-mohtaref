import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { useAuthStore } from '@/stores/auth.store'
import { currentPath, loginFields, openApp, recordRequests, signInAs, signOut } from '../setup/app'
import { server } from '../setup/server'
import { text } from '../setup/text'

type User = Awaited<ReturnType<typeof openApp>>

async function submitLogin(user: User, accountName: string, password: string) {
  const account = await loginFields.account()
  const passwordInput = await loginFields.password()
  await user.clear(account)
  await user.type(account, accountName)
  await user.clear(passwordInput)
  await user.type(passwordInput, password)
  await user.click(await loginFields.submit())
}

describe('Use case: Login', () => {
  beforeEach(() => signOut())

  it('logs in with valid data and opens the dashboard', async () => {
    const requests = recordRequests('POST', '/api/auth/login')
    const user = await openApp('/login')
    await submitLogin(user, 'admin', '12345678')

    await waitFor(() => expect(currentPath()).toBe('/'))
    expect((await screen.findAllByText(/مدير النظام/)).length).toBeGreaterThan(0)
    expect(useAuthStore.getState().token).toBeTruthy()
    expect(requests).toHaveLength(1)
    expect(await requests[0].json()).toEqual({ accountName: 'admin', password: '12345678' })
  })

  it('asks for the missing fields without calling the server', async () => {
    const requests = recordRequests('POST', '/api/auth/login')
    const user = await openApp('/login')
    await user.click(await loginFields.submit())

    expect(await screen.findAllByText(text('required', { ns: 'auth' }))).toHaveLength(2)
    expect(requests).toHaveLength(0)
    expect(currentPath()).toBe('/login')
  })

  it('shows the same message for a wrong password and an unknown account', async () => {
    const user = await openApp('/login')

    await submitLogin(user, 'admin', 'wrong-password')
    const wrongPassword = (await screen.findByRole('alert')).textContent

    await submitLogin(user, 'nobody', '12345678')
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
    const unknownAccount = (await screen.findByRole('alert')).textContent

    expect(wrongPassword).toBe('كلمة السر أو اسم الحساب غير صحيحين')
    expect(unknownAccount).toBe(wrongPassword)
    expect(useAuthStore.getState().user).toBeNull()
  })

  it('lets the user try again after a failed attempt', async () => {
    const user = await openApp('/login')
    await submitLogin(user, 'admin', 'wrong-password')
    await screen.findByRole('alert')

    await submitLogin(user, 'admin', '12345678')
    await waitFor(() => expect(currentPath()).toBe('/'))
  })

  it('blocks a locked account and shows the reason', async () => {
    const user = await openApp('/login')
    await submitLogin(user, 'locked', '12345678')

    expect(await screen.findByRole('alert')).toHaveTextContent('الحساب مقفل حالياً')
    expect(currentPath()).toBe('/login')
  })

  it('tells the user to wait after too many attempts', async () => {
    server.use(http.post('/api/auth/login', () => new HttpResponse(null, { status: 429 })))
    const user = await openApp('/login')
    await submitLogin(user, 'admin', '12345678')

    expect(await screen.findByRole('alert')).toHaveTextContent(text('errors.tooManyAttempts'))
  })

  it('shows a connection message when the server is unreachable', async () => {
    server.use(http.post('/api/auth/login', () => HttpResponse.error()))
    const user = await openApp('/login')
    await submitLogin(user, 'admin', '12345678')

    expect(await screen.findByRole('alert')).toHaveTextContent(text('errors.connection'))
    expect(useAuthStore.getState().user).toBeNull()
  })

  it('returns the user to the protected page they asked for', async () => {
    const user = await openApp('/campaigns')
    await waitFor(() => expect(currentPath()).toBe('/login'))

    await submitLogin(user, 'admin', '12345678')
    await waitFor(() => expect(currentPath()).not.toBe('/login'))
    expect(currentPath()).toBe('/campaigns')
    expect(await screen.findByRole('heading', { name: text('campaigns.title') })).toBeVisible()
  })

  it('shows only the menu items allowed by the user permissions', async () => {
    const user = await openApp('/login')
    await submitLogin(user, 'salesemp', '12345678')

    const menu = within(await screen.findByRole('navigation', { name: text('navigation.main') }))
    expect(menu.getByRole('link', { name: text('nav.tasks') })).toBeInTheDocument()
    expect(menu.queryByRole('link', { name: text('nav.campaigns') })).not.toBeInTheDocument()
    expect(menu.queryByRole('link', { name: text('nav.users') })).not.toBeInTheDocument()
  })

  it('skips the login page when the user is already logged in', async () => {
    await signInAs('admin')
    await openApp('/login')
    await waitFor(() => expect(currentPath()).toBe('/'))
  })
})
