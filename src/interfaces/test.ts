export interface TestQuestionSummary {
	_id: string;
	question: string;
	questionTypeName: string;
	correctAnswer?: string;
	options?: string[];
	blankCount: number;
	matchCount: number;
}

export interface CourseTestRecord {
	_id: string;
	orgId: string;
	title: string;
	description: string;
	slug: string;
	isPublished: boolean;
	createdBy: string;
	createdByName?: string;
	allowOtherInstructorsToGrade: boolean;
	questionIds: string[];
	questionScores: Record<string, number | { total?: number; perBlank?: number; perMatch?: number }>;
	text?: string;
	videoUrl?: string;
	documentIds?: string[];
	documents?: { _id: string; name: string; documentUrl: string; orgId?: string; userId?: string }[];
	questionCount?: number;
	canEdit: boolean;
	canGrade: boolean;
	questions?: TestQuestionSummary[];
	updatedAt?: string;
	createdAt?: string;
}

export interface LearnerTestQuestion {
	_id: string;
	question: string;
	questionType: string;
	questionTypeName: string;
	imageUrl?: string;
	videoUrl?: string;
	audio?: boolean;
	video?: boolean;
	options: string[];
	correctAnswer?: string;
	matchingPairs?: { id: string; question: string; answer: string }[];
	quizMatchingOptions?: { id: string; answer: string }[];
	blankValuePairs?: { id: string; blank: number; value: string }[];
	quizBlankValueOptions?: { id: string; value: string }[];
}

export interface TestAnswerDraft {
	questionId: string;
	userAnswer?: string;
	userMatchingPairAnswers?: { id: string; answer: string }[];
	userBlankValuePairAnswers?: { id: string; value: string }[];
	audioRecordUrl?: string;
	videoRecordUrl?: string;
}

export interface TestResultQuestion {
	questionId: string;
	question: string;
	questionTypeName: string;
	yourAnswer: string;
	audioRecordUrl?: string;
	videoRecordUrl?: string;
	yourMatchingAnswers: { id: string; answer: string }[];
	yourBlankAnswers: { id: string; value: string }[];
	pointsEarned: number | null;
	pointsPossible: number;
	teacherFeedback: string;
	correctAnswer?: string;
	matchingPairs?: { id: string; question: string; answer: string }[];
	blankValuePairs?: { id: string; blank: number; value: string }[];
	isAutoGraded?: boolean;
	draftTeacherFeedback?: string;
}

export interface CourseTestSlot {
	testId: string;
	title: string;
	slug: string;
	submission: { resultToken: string; resultsReleased: boolean } | null;
}
