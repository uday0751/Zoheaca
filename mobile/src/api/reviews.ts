import apiClient from './client';

export interface Review {
  id: string;
  patientId: string;
  doctorId: string;
  appointmentId?: string | null;
  rating: number;
  comment?: string | null;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  doctor?: {
    id: string;
    name: string;
  };
}

export const reviewsApi = {
  createReview: async (payload: {
    doctorId: string;
    appointmentId?: string;
    rating: number;
    comment?: string;
  }): Promise<{ review: Review }> => {
    const res = await apiClient.post<{ review: Review }>('/reviews', payload);
    return res.data;
  },

  listMyReviews: async (): Promise<{ reviews: Review[] }> => {
    const res = await apiClient.get<{ reviews: Review[] }>('/reviews/mine');
    return res.data;
  },
};
