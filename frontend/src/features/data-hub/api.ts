import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '@/lib/api-client';
import { notify } from '@/stores/useNotificationStore';
import type { ApiResponse, ApiIntegration, DataExportJob } from '@/types';

export function useApiIntegrationList() {
  return useQuery({
    queryKey: ['data-hub', 'integrations'],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<ApiIntegration[]>>(
        '/data-hub/integrations'
      );
      return data.data;
    },
  });
}

export function useDataExportJobs() {
  return useQuery({
    queryKey: ['data-hub', 'exports'],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<DataExportJob[]>>('/data-hub/exports');
      return data.data;
    },
  });
}

interface CreateExportJobPayload {
  module: string;
  format: 'CSV' | 'EXCEL' | 'JSON';
  startDate: string;
  endDate: string;
}

export function useCreateExportJob() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateExportJobPayload) => {
      const { data } = await apiClient.post<ApiResponse<DataExportJob>>(
        '/data-hub/exports',
        payload
      );
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['data-hub', 'exports'] });
      notify.success('데이터 내보내기 작업이 시작되었습니다.', '데이터 내보내기');
    },
    onError: () => {
      notify.error('데이터 내보내기 요청에 실패했습니다.');
    },
  });
}

interface DataImportPayload {
  module: string;
  file: File;
}

export function useDataImport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: DataImportPayload) => {
      const formData = new FormData();
      formData.append('module', payload.module);
      formData.append('file', payload.file);

      const { data } = await apiClient.post<
        ApiResponse<{ id: string; rowsProcessed: number; status: string }>
      >('/data-hub/imports', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['data-hub'] });
      notify.success('데이터 가져오기가 완료되었습니다.', '데이터 가져오기');
    },
    onError: () => {
      notify.error('데이터 가져오기에 실패했습니다.');
    },
  });
}
