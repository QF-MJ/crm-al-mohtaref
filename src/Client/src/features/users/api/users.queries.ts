import { useMemo } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { addUser, getUser, getUsers, resetUserPassword, updateUser } from './users.api'
import { useLookups } from '@/features/lookups'
import type {
  ResetUserPasswordInput,
  UserCreateInput,
  UserFilters,
  UserId,
  UserUpdateInput,
} from '../types'

const usersKey = ['users'] as const

export function useUsers(filters: UserFilters, enabled = true) {
  return useQuery({
    queryKey: [...usersKey, filters],
    queryFn: ({ signal }) => getUsers(filters, signal),
    enabled,
    placeholderData: keepPreviousData,
  })
}

export function useUser(id: UserId | undefined) {
  return useQuery({
    queryKey: [...usersKey, 'detail', id],
    queryFn: ({ signal }) => {
      if (id === undefined) throw new Error('A user ID is required')
      return getUser(id, signal)
    },
    enabled: Boolean(id),
  })
}

// الأقسام من /lookups، والأدوار تعداد ثابت (Manager/Employee) وليس لها جدول lookup في الباك الحالي.
const ROLE_OPTIONS = [
  { id: 'Employee', name: 'موظف' },
  { id: 'Manager', name: 'مدير' },
]

export function useUserLookups(enabled = true) {
  const query = useLookups(['Departments'], enabled)
  const data = useMemo(
    () =>
      query.data
        ? {
            departments: query.data.departments ?? [],
            roles: ROLE_OPTIONS,
          }
        : undefined,
    [query.data],
  )

  return { ...query, data }
}

export function useUpdateUser(id: UserId) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: UserUpdateInput) => updateUser(id, body),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: usersKey }),
        queryClient.invalidateQueries({ queryKey: [...usersKey, 'detail', id] }),
      ]),
  })
}

export function useCreateUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: UserCreateInput) => addUser(body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: usersKey }),
  })
}

// كلمة المرور جزء من بيانات الاعتماد لا من بيانات المستخدم المعروضة،
// لكننا نُبطل تفاصيل المستخدم لضمان عدم بقاء أي حالة قديمة في الشاشة.
export function useResetUserPassword(id: UserId) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: ResetUserPasswordInput) => resetUserPassword(id, body),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: usersKey }),
        queryClient.invalidateQueries({ queryKey: [...usersKey, 'detail', id] }),
      ]),
  })
}
