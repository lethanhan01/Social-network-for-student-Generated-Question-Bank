import api, { requestData, type GlobalResponse } from './api'
import type {
  GenerateExamRequest,
  ExamDetailResponse,
  ExamListResponse,
  ExportResponse,
  ExamBankSummary,
} from '@/types'

export type ExamExportFormat = 'PDF' | 'EXCEL'

export const examService = {
  async generateExam(payload: GenerateExamRequest): Promise<ExamDetailResponse> {
    return requestData<ExamDetailResponse>(
      api.post<GlobalResponse<ExamDetailResponse>>('/lecturer/exams/generate', payload)
    )
  },

  async getMyExams(
    params?: { cursor?: string; limit?: number; subject_id?: number },
    options?: { signal?: AbortSignal }
  ): Promise<ExamListResponse> {
    const queryParams: Record<string, string | number> = {}
    if (params?.cursor) queryParams.after = params.cursor
    if (params?.limit != null) queryParams.limit = params.limit
    if (params?.subject_id != null) queryParams.subject_id = params.subject_id

    return requestData<ExamListResponse>(
      api.get<GlobalResponse<ExamListResponse>>('/lecturer/exams/my-exams', {
        params: queryParams,
        signal: options?.signal,
      })
    )
  },

  async getExamDetail(
    examId: number,
    options?: { signal?: AbortSignal }
  ): Promise<ExamDetailResponse> {
    return requestData<ExamDetailResponse>(
      api.get<GlobalResponse<ExamDetailResponse>>(`/lecturer/exams/${examId}`, {
        signal: options?.signal,
      })
    )
  },

  async exportExam(
    examId: number,
    params?: { format?: ExamExportFormat; include_answer_key?: boolean },
    options?: { signal?: AbortSignal }
  ): Promise<ExportResponse> {
    return requestData<ExportResponse>(
      api.get<GlobalResponse<ExportResponse>>(`/lecturer/exams/${examId}/export`, {
        params,
        signal: options?.signal,
      })
    )
  },

  async exportQuestions(
    params: { subject_id: number; format?: ExamExportFormat; include_answer?: boolean },
    options?: { signal?: AbortSignal }
  ): Promise<ExportResponse> {
    return requestData<ExportResponse>(
      api.get<GlobalResponse<ExportResponse>>('/lecturer/questions/export', {
        params,
        signal: options?.signal,
      })
    )
  },

  async getExamBankSummary(
    subjectId: number,
    options?: { signal?: AbortSignal }
  ): Promise<ExamBankSummary> {
    return requestData<ExamBankSummary>(
      api.get<GlobalResponse<ExamBankSummary>>(
        `/lecturer/exams/question-bank/${subjectId}/summary`,
        { signal: options?.signal }
      )
    )
  },
}
