import { api } from '../../app/api';

export type JobType = 'full-time' | 'part-time' | 'contract' | 'internship';
export type WorkMode = 'remote' | 'hybrid' | 'onsite';
export type AppStatus = 'applied' | 'shortlisted' | 'rejected' | 'hired';

export interface Job {
  _id: string;
  title: string;
  company: string;
  location: string;
  type: JobType;
  workMode: WorkMode;
  experienceMin: number;
  experienceMax: number;
  salaryMin: number;
  salaryMax: number;
  skills: string[];
  description: string;
  status: 'open' | 'closed';
  createdAt: string;
}

export type JobInput = Omit<Job, '_id' | 'company' | 'createdAt' | 'status'> & { status?: 'open' | 'closed' };

export interface Application {
  _id: string;
  job: Pick<Job, '_id' | 'title' | 'company' | 'location' | 'status'>;
  candidate: { _id: string; name: string; email: string; headline?: string };
  resumeUrl: string;
  coverLetter: string;
  status: AppStatus;
  createdAt: string;
}

export interface JobFilters {
  q?: string;
  location?: string;
  type?: string;
  workMode?: string;
  experience?: string;
  page?: number;
}

export const jobsApi = api.injectEndpoints({
  endpoints: (b) => ({
    getJobs: b.query<{ jobs: Job[]; page: number; pages: number; total: number }, JobFilters>({
      query: (params) => ({ url: '/jobs', params }),
      providesTags: ['Job'],
    }),
    getJob: b.query<{ job: Job; applied: boolean; saved: boolean }, string>({
      query: (id) => `/jobs/${id}`,
      providesTags: ['Job', 'Application'],
    }),
    myJobs: b.query<(Job & { applicants: Partial<Record<AppStatus | 'total', number>> })[], void>({
      query: () => '/jobs/mine',
      providesTags: ['Job', 'Application'],
    }),
    saveJob: b.mutation<Job, { id?: string; body: JobInput }>({
      query: ({ id, body }) => ({ url: id ? `/jobs/${id}` : '/jobs', method: id ? 'PUT' : 'POST', body }),
      invalidatesTags: ['Job'],
    }),
    deleteJob: b.mutation<void, string>({
      query: (id) => ({ url: `/jobs/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Job'],
    }),
    apply: b.mutation<Application, { id: string; resumeUrl: string; coverLetter: string }>({
      query: ({ id, ...body }) => ({ url: `/jobs/${id}/apply`, method: 'POST', body }),
      invalidatesTags: ['Application'],
    }),
    toggleSave: b.mutation<{ saved: boolean }, string>({
      query: (id) => ({ url: `/jobs/${id}/save`, method: 'POST' }),
      invalidatesTags: ['Saved', 'Job'],
    }),
    savedJobs: b.query<Job[], void>({ query: () => '/jobs/saved', providesTags: ['Saved'] }),
    myApplications: b.query<Application[], void>({ query: () => '/applications/mine', providesTags: ['Application'] }),
    withdraw: b.mutation<void, string>({
      query: (id) => ({ url: `/applications/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Application'],
    }),
    jobApplications: b.query<{ job: Job; applications: Application[] }, string>({
      query: (id) => `/jobs/${id}/applications`,
      providesTags: ['Application'],
    }),
    setAppStatus: b.mutation<Application, { id: string; status: AppStatus }>({
      query: ({ id, status }) => ({ url: `/applications/${id}/status`, method: 'PATCH', body: { status } }),
      invalidatesTags: ['Application'],
    }),
  }),
});

export const {
  useGetJobsQuery,
  useGetJobQuery,
  useMyJobsQuery,
  useSaveJobMutation,
  useDeleteJobMutation,
  useApplyMutation,
  useToggleSaveMutation,
  useSavedJobsQuery,
  useMyApplicationsQuery,
  useWithdrawMutation,
  useJobApplicationsQuery,
  useSetAppStatusMutation,
} = jobsApi;

export function salaryText(j: Pick<Job, 'salaryMin' | 'salaryMax'>) {
  if (!j.salaryMin && !j.salaryMax) return 'Not disclosed';
  return j.salaryMax ? `₹${j.salaryMin}–${j.salaryMax} LPA` : `₹${j.salaryMin}+ LPA`;
}

export function timeAgo(date: string) {
  const days = Math.floor((Date.now() - new Date(date).getTime()) / 86400000);
  if (days <= 0) return 'Today';
  if (days === 1) return '1 day ago';
  if (days < 30) return `${days} days ago`;
  return `${Math.floor(days / 30)} mo ago`;
}
