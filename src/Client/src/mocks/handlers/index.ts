import { authHandlers, mockAuthGate } from './auth.handlers'
import { campaignsHandlers } from './campaigns.handlers'
import { contactsHandlers, usersHandlers } from './users.handlers'
import { tasksHandlers } from './tasks.handlers'

// mockAuthGate أولاً لمحاكاة [Authorize] في الباك.
export const handlers = [
    mockAuthGate,
    ...authHandlers,
    ...usersHandlers,
    ...contactsHandlers,
    ...campaignsHandlers,
    ...tasksHandlers,
]