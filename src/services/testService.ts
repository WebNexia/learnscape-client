import axios from '@utils/axiosInstance';
import { CourseTestRecord, CourseTestSlot, LearnerTestQuestion, TestAnswerDraft, TestParticipantField, TestParticipantResponse, TestResultQuestion } from '../interfaces/test';

const base = () => import.meta.env.VITE_SERVER_BASE_URL as string;

export const testErrorMessage = (error: unknown, fallback = 'Something went wrong.') => {
	const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
	return message || fallback;
};

export const testService = {
	list: (orgId: string, publishedOnly = false) =>
		axios.get<{ data: CourseTestRecord[] }>(`${base()}/tests/organisation/${orgId}${publishedOnly ? '?published=1' : ''}`),
	get: (testId: string) => axios.get<{ data: CourseTestRecord }>(`${base()}/tests/${testId}`),
	create: (title: string, description: string) => axios.post<{ data: CourseTestRecord }>(`${base()}/tests`, { title, description }),
	update: (testId: string, body: Record<string, unknown>) => axios.patch<{ data: CourseTestRecord }>(`${base()}/tests/${testId}`, body),
	remove: (testId: string) => axios.delete(`${base()}/tests/${testId}`),
	searchQuestions: (q: string) =>
		axios.get<{ data: { _id: string; question: string; questionTypeName: string; blankCount: number; matchCount: number }[] }>(
			`${base()}/tests/questions/search`,
			{ params: { q } }
		),
	submissions: (testId: string) =>
		axios.get<{
			data: {
				_id: string;
				participantName: string;
				participantEmail: string;
				createdAt: string;
				resultsReleased: boolean;
				scoreRaw: number | null;
				scoreMax: number | null;
			}[];
		}>(`${base()}/tests/${testId}/submissions`),
	submission: (submissionId: string) =>
		axios.get<{
			data: {
				_id: string;
				testId: string;
				testTitle: string;
				participantName: string;
				participantEmail: string;
				participantResponses?: TestParticipantResponse[];
				resultsReleased: boolean;
				teacherFeedback: string;
				draftTeacherFeedback: string;
				answers: TestResultQuestion[];
			};
		}>(`${base()}/tests/submissions/${submissionId}`),
	saveDraft: (submissionId: string, body: Record<string, unknown>) =>
		axios.patch(`${base()}/tests/submissions/${submissionId}`, body),
	release: (submissionId: string, body: Record<string, unknown>) =>
		axios.post<{ data: { resultsReleased: boolean; emailSent?: boolean; emailError?: string } }>(`${base()}/tests/submissions/${submissionId}/release`, body),
	previewReport: (submissionId: string, body: Record<string, unknown>) =>
		axios.post<Blob>(`${base()}/tests/submissions/${submissionId}/report`, body, { responseType: 'blob' }),
	publicTest: (slug: string) =>
		axios.get<{
			data: {
				_id: string;
				title: string;
				courseTitle?: string;
				text?: string;
				videoUrl?: string;
				documents?: { name: string; documentUrl: string }[];
				slug: string;
				questions: LearnerTestQuestion[];
				participantFields?: TestParticipantField[];
			};
		}>(`${base()}/tests/public/${slug}`),
	submitPublic: (slug: string, body: { participantName: string; participantEmail: string; participantResponses: { fieldId: string; value: string | number | string[] }[]; answers: TestAnswerDraft[] }) =>
		axios.post<{ data: { resultToken: string; slug: string } }>(`${base()}/tests/public/${slug}/submit`, body),
	courseSummary: (courseId: string) =>
		axios.get<{ data: { tests: CourseTestSlot[] } }>(`${base()}/tests/course/${courseId}/summary`),
	courseTest: (courseId: string, userCourseId: string, testId: string) =>
		axios.get<{
			data: {
				_id: string;
				title: string;
				courseTitle?: string;
				text?: string;
				videoUrl?: string;
				documents?: { name: string; documentUrl: string }[];
				slug: string;
				questions: LearnerTestQuestion[];
				participantFields?: TestParticipantField[];
				submission: { resultToken: string; resultsReleased: boolean } | null;
			};
		}>(`${base()}/tests/course/${courseId}/user-course/${userCourseId}/test/${testId}`),
	submitCourse: (
		courseId: string,
		userCourseId: string,
		testId: string,
		answers: TestAnswerDraft[],
		participantResponses: { fieldId: string; value: string | number | string[] }[] = [],
		participantName = '',
		participantEmail = ''
	) =>
		axios.post<{ data: { resultToken: string; slug: string } }>(
			`${base()}/tests/course/${courseId}/user-course/${userCourseId}/test/${testId}/submit`,
			{ answers, participantResponses, participantName, participantEmail }
		),
	result: (token: string) =>
		axios.get<{
			data: {
				status: 'released';
				title: string;
				slug: string;
				participantName: string;
				teacherFeedback?: string;
				scoreRaw?: number;
				scoreMax?: number;
				questions?: TestResultQuestion[];
			};
		}>(`${base()}/tests/public/result/${token}`),
};

export const plainQuestionText = (html: string) =>
	html
		.replace(/<[^>]+>/g, ' ')
		.replace(/&nbsp;/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
