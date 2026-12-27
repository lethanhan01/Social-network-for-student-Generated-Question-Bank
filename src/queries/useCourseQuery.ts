import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { courseService } from '@/services/course.service'
import { queryKeys } from '@/lib/query-keys'
import type {
  AssignStudentsRequest,
  CreateCourseClassRequest,
  CreateTopicRequest,
  UpdateTopicRequest,
} from '@/types'

export function useSubjectsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.subjects.list(),
    queryFn: ({ signal }) => courseService.getSubjects({ signal }),
    staleTime: 10 * 60 * 1000,
    enabled,
  })
}

export function useMyClassesQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.courses.myClasses(),
    queryFn: ({ signal }) => courseService.getMyEnrolledClasses({ signal }),
    enabled,
  })
}

export function useCourseClassesQuery(semesterId?: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.courses.classes(semesterId != null ? { semester_id: semesterId } : undefined),
    queryFn: ({ signal }) =>
      courseService.getCourseClasses(
        semesterId != null ? { semester_id: semesterId } : undefined,
        { signal }
      ),
    enabled,
  })
}

export function useClassStudentsQuery(courseClassId?: number) {
  return useQuery({
    queryKey: queryKeys.courses.students(courseClassId ?? 0),
    queryFn: ({ signal }) => courseService.getClassStudents(courseClassId!, { signal }),
    enabled: courseClassId != null && Number.isFinite(courseClassId) && courseClassId > 0,
  })
}

export function useCreateCourseClassMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateCourseClassRequest) => courseService.createCourseClass(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.courses.all })
    },
  })
}

export function useAssignStudentsMutation(courseClassId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: AssignStudentsRequest) =>
      courseService.assignStudents(courseClassId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.courses.students(courseClassId) })
      void queryClient.invalidateQueries({ queryKey: queryKeys.courses.all })
    },
  })
}

export function useCourseClassDetailQuery(courseClassId?: number) {
  return useQuery({
    queryKey: queryKeys.courses.detail(courseClassId ?? 0),
    queryFn: ({ signal }) => courseService.getCourseClassDetail(courseClassId!, { signal }),
    enabled: courseClassId != null && Number.isFinite(courseClassId) && courseClassId > 0,
  })
}

export function useLecturersQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.courses.lecturers(),
    queryFn: ({ signal }) => courseService.getLecturers({ signal }),
    staleTime: 5 * 60 * 1000,
    enabled,
  })
}

export function useSubjectTopicsQuery(subjectId?: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.subjects.topics(subjectId ?? 0),
    queryFn: ({ signal }) => courseService.getSubjectTopics(subjectId!, { signal }),
    enabled: enabled && subjectId != null && Number.isFinite(subjectId) && subjectId > 0,
    staleTime: 5 * 60 * 1000,
  })
}

export function useManagedSubjectTopicsQuery(subjectId?: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.subjects.managedTopics(subjectId ?? 0),
    queryFn: ({ signal }) => courseService.getManagedSubjectTopics(subjectId!, { signal }),
    enabled: enabled && subjectId != null && Number.isFinite(subjectId) && subjectId > 0,
  })
}

export function useCreateSubjectTopicMutation(subjectId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateTopicRequest) => courseService.createSubjectTopic(subjectId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.subjects.topics(subjectId) })
      void queryClient.invalidateQueries({ queryKey: queryKeys.subjects.managedTopics(subjectId) })
    },
  })
}

export function useUpdateSubjectTopicMutation(subjectId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ topicId, payload }: { topicId: number; payload: UpdateTopicRequest }) =>
      courseService.updateSubjectTopic(subjectId, topicId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.subjects.topics(subjectId) })
      void queryClient.invalidateQueries({ queryKey: queryKeys.subjects.managedTopics(subjectId) })
    },
  })
}

