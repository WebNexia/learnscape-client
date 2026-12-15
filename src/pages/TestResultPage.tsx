import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Alert, Box, Typography } from '@mui/material';
import QuestionText from '../components/userCourses/QuestionText';
import CustomAudioPlayer from '../components/audio/CustomAudioPlayer';
import { QuestionInterface } from '../interfaces/question';
import { TestResultQuestion } from '../interfaces/test';
import { testErrorMessage, testService } from '../services/testService';

const studentLines = (question: TestResultQuestion) => {
	if (question.audioRecordUrl || question.videoRecordUrl) return question.yourAnswer?.trim() || 'Recording';
	if (question.yourAnswer?.trim()) return question.yourAnswer;
	if (question.matchingPairs?.length) {
		return question.matchingPairs
			.map((pair) => {
				const given = question.yourMatchingAnswers?.find((answer) => answer.id === pair.id);
				return `${pair.question}: ${given?.answer || '—'}`;
			})
			.join('\n');
	}
	if (question.blankValuePairs?.length) {
		return question.blankValuePairs
			.map((pair) => {
				const given = question.yourBlankAnswers?.find((answer) => answer.id === pair.id);
				return `Blank ${pair.blank}: ${given?.value || '—'}`;
			})
			.join('\n');
	}
	return '—';
};

const correctLines = (question: TestResultQuestion) => {
	if (question.correctAnswer?.trim()) return question.correctAnswer;
	if (question.matchingPairs?.length) return question.matchingPairs.map((pair) => `${pair.question}: ${pair.answer}`).join('\n');
	if (question.blankValuePairs?.length) return question.blankValuePairs.map((pair) => `Blank ${pair.blank}: ${pair.value}`).join('\n');
	return 'No automatic answer key';
};

const TestResultPage = () => {
	const { token } = useParams();
	const [status, setStatus] = useState<'pending' | 'released' | ''>('');
	const [title, setTitle] = useState('');
	const [comment, setComment] = useState('');
	const [scoreRaw, setScoreRaw] = useState(0);
	const [scoreMax, setScoreMax] = useState(0);
	const [questions, setQuestions] = useState<TestResultQuestion[]>([]);
	const [error, setError] = useState('');

	useEffect(() => {
		if (!token) return;
		void testService
			.result(token)
			.then((response) => {
				const data = response.data.data;
				setStatus(data.status);
				setTitle(data.title);
				setComment(data.teacherFeedback || '');
				setScoreRaw(data.scoreRaw || 0);
				setScoreMax(data.scoreMax || 0);
				setQuestions(data.questions || []);
			})
			.catch((loadError) => setError(testErrorMessage(loadError, 'This result could not be opened.')));
	}, [token]);

	return (
		<Box sx={{ width: 'min(760px, 92%)', mx: 'auto', mt: 6, mb: 8 }}>
			{error && <Alert severity='error'>{error}</Alert>}
			{status === 'pending' && (
				<>
					<Typography variant='h4' sx={{ mb: 1 }}>{title}</Typography>
					<Alert severity='info'>Your instructor is reviewing this test. The score and correct answers will appear here after they submit.</Alert>
				</>
			)}
			{status === 'released' && (
				<>
					<Typography variant='h4'>{title}</Typography>
					<Typography variant='h6' sx={{ my: 2 }}>
						Score {scoreRaw} / {scoreMax}
					</Typography>
					{comment && (
						<Alert severity='success' sx={{ mb: 2 }}>
							{comment}
						</Alert>
					)}
					{questions.map((question, index) => (
						<Box key={question.questionId} sx={{ mb: 3, p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
							<QuestionText question={{ question: question.question } as QuestionInterface} questionNumber={index + 1} />
							<Typography sx={{ whiteSpace: 'pre-wrap', mt: 1 }}>Your answer: {studentLines(question)}</Typography>
							{question.audioRecordUrl && <CustomAudioPlayer audioUrl={question.audioRecordUrl} />}
							{question.videoRecordUrl && <video src={question.videoRecordUrl} controls style={{ width: '100%', maxHeight: '20rem', marginTop: '0.5rem' }} />}
							<Typography sx={{ whiteSpace: 'pre-wrap' }}>Correct answer: {correctLines(question)}</Typography>
							<Typography>
								{question.pointsEarned ?? 0} / {question.pointsPossible}
							</Typography>
							{question.teacherFeedback?.trim() && <Typography sx={{ mt: 1 }}>Feedback: {question.teacherFeedback}</Typography>}
						</Box>
					))}
				</>
			)}
		</Box>
	);
};

export default TestResultPage;
