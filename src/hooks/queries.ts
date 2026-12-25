import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useToast } from '@/context/ToastContext'
import { analyticsService } from '@/services/analyticsService'
import { chatService } from '@/services/chatService'
import { documentService } from '@/services/documentService'
import { plannerService } from '@/services/plannerService'
import { quizService } from '@/services/quizService'
import { settingsService } from '@/services/settingsService'
import type { AppSettings, ReviewGrade, StudyTask, TaskInput } from '@/types'

export const keys = {
  documents: ['documents'] as const,
  document: (id: string) => ['documents', id] as const,
  conversations: ['conversations'] as const,
  notes: (docId: string) => ['notes', docId] as const,
  tasks: ['tasks'] as const,
  cards: ['cards'] as const,
  report: ['report'] as const,
  attempts: ['attempts'] as const,
  topics: ['topics'] as const,
  notifications: ['notifications'] as const,
  settings: ['settings'] as const,
  runs: ['runs'] as const,
}

const message = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong. Try again.')

export function useDocuments() {
  return useQuery({
    queryKey: keys.documents,
    queryFn: documentService.list,
    // Poll only while something is still being read.
    refetchInterval: (q) => (q.state.data?.some((d) => d.status === 'uploaded' || d.status === 'processing') ? 600 : false),
  })
}
export const useDocument = (id: string) => useQuery({ queryKey: keys.document(id), queryFn: () => documentService.get(id), retry: false })

export function useDeleteDocument() {
  const qc = useQueryClient()
  const toast = useToast()
  return useMutation({
    mutationFn: documentService.remove,
    onSuccess: () => {
      toast.success('Document deleted')
      void qc.invalidateQueries({ queryKey: keys.documents })
      void qc.invalidateQueries({ queryKey: keys.conversations })
    },
    onError: (e) => toast.error(message(e)),
  })
}

export const useConversations = () => useQuery({ queryKey: keys.conversations, queryFn: chatService.list })
export const useReport = () => useQuery({ queryKey: keys.report, queryFn: analyticsService.report })
export const useAttempts = () => useQuery({ queryKey: keys.attempts, queryFn: quizService.history })
export const useTopics = () => useQuery({ queryKey: keys.topics, queryFn: quizService.topics, staleTime: Infinity })
export const useTasks = () => useQuery({ queryKey: keys.tasks, queryFn: plannerService.tasks })
export const useCards = () => useQuery({ queryKey: keys.cards, queryFn: plannerService.cards })

export function useTaskActions() {
  const qc = useQueryClient()
  const toast = useToast()
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: keys.tasks })
    void qc.invalidateQueries({ queryKey: keys.report })
  }
  const onError = (e: unknown) => toast.error(message(e))
  const update = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<TaskInput> }) => plannerService.update(id, patch),
    onMutate: async ({ id, patch }) => {
      await qc.cancelQueries({ queryKey: keys.tasks })
      const before = qc.getQueryData<StudyTask[]>(keys.tasks)
      qc.setQueryData<StudyTask[]>(keys.tasks, (l) => l?.map((t) => (t.id === id ? { ...t, ...patch } : t)))
      return { before }
    },
    onError: (e, _v, ctx) => {
      qc.setQueryData(keys.tasks, ctx?.before)
      onError(e)
    },
    onSettled: refresh,
  })
  const create = useMutation({ mutationFn: plannerService.createMany, onSuccess: refresh, onError })
  const remove = useMutation({ mutationFn: plannerService.remove, onSuccess: refresh, onError })
  return { update, create, remove }
}

export function useReviewCard() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, grade }: { id: string; grade: ReviewGrade }) => plannerService.review(id, grade),
    onSuccess: () => void qc.invalidateQueries({ queryKey: keys.cards }),
  })
}

export const useNotifications = () => useQuery({ queryKey: keys.notifications, queryFn: settingsService.notifications, refetchInterval: 15_000 })

export const useSettings = () => useQuery({ queryKey: keys.settings, queryFn: settingsService.get })
export function useUpdateSettings() {
  const qc = useQueryClient()
  const toast = useToast()
  return useMutation({
    mutationFn: (s: AppSettings) => settingsService.update(s),
    onMutate: (s) => {
      const before = qc.getQueryData<AppSettings>(keys.settings)
      qc.setQueryData(keys.settings, s)
      return { before }
    },
    onError: (e, _s, ctx) => {
      qc.setQueryData(keys.settings, ctx?.before)
      toast.error(message(e))
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: keys.report }),
  })
}
