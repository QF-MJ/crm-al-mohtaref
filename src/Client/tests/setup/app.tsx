import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '@/app/App'
import { router } from '@/app/router'
import { loginRequest } from '@/features/auth/api/auth.api'
import { queryClient } from '@/lib/queryClient'
import { MOCK_PASSWORD } from '@/mocks/handlers/auth.handlers'
import { useAuthStore } from '@/stores/auth.store'
import { server } from './server'
import { text } from './text'

/** Opens the whole application at a path, like typing the URL in the browser. */
export async function openApp(path: string) {
  queryClient.clear()
  await act(() => router.navigate(path))
  render(<App />)
  return userEvent.setup()
}

export async function signInAs(accountName: string) {
  useAuthStore.getState().login(await loginRequest({ accountName, password: MOCK_PASSWORD }))
}

export function signOut() {
  useAuthStore.getState().logout()
}

export const currentPath = () => router.state.location.pathname

export const loginFields = {
  account: () => screen.findByLabelText(text('accountName', { ns: 'auth' })),
  password: () => screen.findByLabelText(text('password', { ns: 'auth' })),
  submit: () => screen.findByRole('button', { name: text('submit', { ns: 'auth' }) }),
}

/** Collects the requests sent to an endpoint during a test. */
export function recordRequests(method: string, pathname: string) {
  const requests: Request[] = []
  server.events.on('request:start', ({ request }) => {
    if (request.method === method && new URL(request.url).pathname === pathname) {
      requests.push(request.clone())
    }
  })
  return requests
}
