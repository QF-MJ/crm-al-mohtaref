import { authHandlers, mockAuthGate } from './auth.handlers'
import { campaignsHandlers } from './campaigns.handlers'
import { importHandlers } from './import.handlers'
import { contactsHandlers, usersHandlers } from './users.handlers'
import { tasksHandlers } from './tasks.handlers'
import { sheetsHandlers } from './sheets.handlers'
import { enrollmentsHandlers } from './enrollments.handlers'
import { coursesHandlers } from './courses.handlers'
import { issuesHandlers } from './issues.handlers'

// mockAuthGate first to simulate [Authorize] in the backend.
export const handlers = [
  mockAuthGate,
  ...authHandlers,
  ...usersHandlers,
  ...contactsHandlers,
  ...enrollmentsHandlers,
  ...coursesHandlers,
  ...campaignsHandlers,
  ...sheetsHandlers,
  ...importHandlers,
  ...tasksHandlers,
  ...issuesHandlers,
]
