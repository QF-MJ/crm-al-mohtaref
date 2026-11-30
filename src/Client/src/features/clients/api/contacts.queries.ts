import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createNote, getContacts } from './contacts.api'
import type { ContactFilters, CreateNoteInput } from '../types'

const contactsKey = ['contacts'] as const

export interface CreateNoteVariables {
  contactId: string
  input: CreateNoteInput
}

export function useContacts(filters: ContactFilters, enabled = true) {
  return useQuery({
    queryKey: [...contactsKey, filters],
    queryFn: ({ signal }) => getContacts(filters, signal),
    enabled,
  })
}

export function useCreateNote() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ contactId, input }: CreateNoteVariables) => createNote(contactId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: contactsKey }),
  })
}
