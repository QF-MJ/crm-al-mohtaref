import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { setupInterceptors } from '@/api/interceptors'
import { handlers } from '@/mocks/handlers'

// Fake backend: the same handlers the app uses with VITE_USE_MOCKS=true
export const server = setupServer(...handlers)

beforeAll(() => {
  setupInterceptors()
  server.listen({ onUnhandledFrame: 'error' })
})
afterEach(() => server.resetHandlers())
afterAll(() => server.close())
