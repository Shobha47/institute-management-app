// useQueryFetchPayment.ts
import { useQuery } from '@tanstack/react-query';
import { getEnquiry } from '@/lib/api';

export interface UseFetchEnquiryParams {
  token: string;
  page?: number;
  limit?: number;
  search?: string;
  sortField?: string;
  sortOrder?: 'asc' | 'desc';
}

export const useFetchEnquiry = ({
  token,
  page = 1,
  limit = 5,
  search = '',
  sortField,
  sortOrder,
}: UseFetchEnquiryParams) => {
  return useQuery({
    queryKey: ['enquiry', page, limit, search, sortField, sortOrder],
    queryFn: async () => {
      if (!token) throw new Error('Missing token');
      const data = await getEnquiry({
        token,
        page,
        limit,
        search,
        sortField,
        sortOrder,
      });

      if (!data) throw new Error('No data returned');

      return data;
    },
    enabled: !!token,
  });
};
