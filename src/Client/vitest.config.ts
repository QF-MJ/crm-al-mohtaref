import react from '@vitejs/plugin-react'
import path from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, './src') } },
  test: {
    environment: 'jsdom',
    environmentOptions: { jsdom: { url: 'http://localhost:5173' } },
    env: { VITE_API_URL: '/api', VITE_USE_MOCKS: 'false' },
    css: false,
    restoreMocks: true,
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['tests/unit/**/*.test.{ts,tsx}'],
          setupFiles: ['tests/setup/common.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'integration',
          include: ['tests/integration/**/*.test.tsx'],
          setupFiles: ['tests/setup/common.ts', 'tests/setup/server.ts'],
          testTimeout: 30_000,
        },
      },
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      // Only the files behind the two tested use cases
      include: [
        'src/api/errors.ts',
        'src/stores/auth.store.ts',
        'src/permissions/access.ts',
        'src/app/router/guards/*.tsx',
        'src/features/auth/api/*.ts',
        'src/features/auth/components/LoginForm.tsx',
        'src/features/auth/pages/LoginPage.tsx',
        'src/features/auth/schemas/*.ts',
        'src/features/campaigns/components/CampaignForm.tsx',
        'src/features/campaigns/lib/campaignStatus.ts',
        'src/features/campaigns/pages/CampaignCreatePage.tsx',
        'src/features/campaigns/schemas/*.ts',
      ],
    },
  },
})
