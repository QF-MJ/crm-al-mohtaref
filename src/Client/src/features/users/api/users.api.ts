import { api } from '@/api/client'
import type {
  ResetUserPasswordInput,
  UserCreateInput,
  UserDetail,
  UserFilters,
  UserId,
  UserUpdateInput,
  UsersPage,
} from '../types'

export const getUsers = (filters: UserFilters, signal?: AbortSignal) =>
  api
    .get<UsersPage>('/users', {
      params: {
        pageNumber: filters.pageNumber,
        name: filters.name,
        accountName: filters.accountName,
        email: filters.email,
        isActive: filters.isActive,
        role: filters.role,
        departmentId: filters.departmentId,
      },
      signal,
    })
    .then((response) => response.data)

export const getUser = (id: UserId, signal?: AbortSignal) =>
  api
    .get<UserDetail>(`/users/${encodeURIComponent(id)}`, { signal })
    .then((response) => response.data)

// الباك يرجّع Guid الجديد كنص في جسم الرد 201
export const addUser = (body: UserCreateInput) =>
  api.post<UserId>('/users', body).then((response) => response.data)

export const updateUser = (id: UserId, body: UserUpdateInput) =>
  api.put<void>(`/users/${encodeURIComponent(id)}`, body).then(() => undefined)

// الباك يستقبل userId في الجسم (ResetPasswordRequest) ويرجّع 204
export const resetUserPassword = (id: UserId, body: ResetUserPasswordInput) =>
  api.post<void>('/auth/reset-password', { userId: id, ...body }).then(() => undefined)
