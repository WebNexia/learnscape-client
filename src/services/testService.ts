import axios from '@utils/axiosInstance';
import { CourseTestRecord, CourseTestSlot, LearnerTestQuestion, TestAnswerDraft, TestResultQuestion } from '../interfaces/test';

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
				resultsReleased: boolean;
				teacherFeedback: string;
				draftTeacherFeedback: string;
				answers: TestResultQuestion[];
			};
		}>(`${base()}/tests/submissions/${submissionId}`),
	saveDraft: (submissionId: string, body: Record<string, unknown>) =>
		axios.patch(`${base()}/tests/submissions/${submissionId}`, body),
	release: (submissionId: string, body: Record<string, unknown>) =>
		axios.post(`${base()}/tests/submissions/${submissionId}/release`, body),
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
			};
		}>(`${base()}/tests/public/${slug}`),
	submitPublic: (slug: string, body: { participantName: string; participantEmail: string; answers: TestAnswerDraft[] }) =>
		axios.post<{ data: { resultToken: string; slug: string } }>(`${base()}/tests/public/${slug}/submit`, body),
	courseSummary: (courseId: string) =>
		axios.get<{ data: { pre: CourseTestSlot | null; post: CourseTestSlot | null } }>(`${base()}/tests/course/${courseId}/summary`),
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
				submission: { resultToken: string; resultsReleased: boolean } | null;
			};
		}>(`${base()}/tests/course/${courseId}/user-course/${userCourseId}/test/${testId}`),
	submitCourse: (courseId: string, userCourseId: string, testId: string, answers: TestAnswerDraft[]) =>
		axios.post<{ data: { resultToken: string; slug: string } }>(
			`${base()}/tests/course/${courseId}/user-course/${userCourseId}/test/${testId}/submit`,
			{ answers }
		),
	result: (token: string) =>
		axios.get<{
			data: {
				status: 'pending' | 'released';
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
