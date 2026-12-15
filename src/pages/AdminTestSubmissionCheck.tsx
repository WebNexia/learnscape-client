import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Alert, Box, Typography } from '@mui/material';
import DashboardPagesLayout from '../components/layouts/dashboardLayout/DashboardPagesLayout';
import CustomTextField from '../components/forms/customFields/CustomTextField';
import CustomSubmitButton from '../components/forms/customButtons/CustomSubmitButton';
import QuestionText from '../components/userCourses/QuestionText';
import CustomAudioPlayer from '../components/audio/CustomAudioPlayer';
import { QuestionInterface } from '../interfaces/question';
import { TestResultQuestion } from '../interfaces/test';
import { testErrorMessage, testService } from '../services/testService';

const formatPairs = (pairs: { id: string; answer?: string; value?: string; question?: string }[], kind: 'match' | 'blank') =>
	pairs
		.map((pair) => (kind === 'match' ? `${pair.question || pair.id}: ${pair.answer || ''}` : `${pair.id}: ${pair.value || pair.answer || ''}`))
		.filter((line) => line.trim())
		.join('\n');

const AdminTestSubmissionCheck = () => {
	const { submissionId } = useParams();
	const [title, setTitle] = useState('');
	const [participant, setParticipant] = useState('');
	const [released, setReleased] = useState(false);
	const [comment, setComment] = useState('');
	const [answers, setAnswers] = useState<TestResultQuestion[]>([]);
	const [error, setError] = useState('');
	const [message, setMessage] = useState('');
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		if (!submissionId) return;
		void testService
			.submission(submissionId)
			.then((response) => {
				const data = response.data.data;
				setTitle(data.testTitle);
				setParticipant(`${data.participantName} · ${data.participantEmail}`);
				setReleased(data.resultsReleased);
				setComment(data.draftTeacherFeedback || data.teacherFeedback || '');
				setAnswers(
					(data.answers || []).map((answer) => ({
						...answer,
						teacherFeedback: answer.draftTeacherFeedback || answer.teacherFeedback || '',
					}))
				);
			})
			.catch((loadError) => setError(testErrorMessage(loadError)));
	}, [submissionId]);

	const payload = () => ({
		teacherFeedback: comment,
		answers: answers.map((answer) => ({
			questionId: answer.questionId,
			teacherFeedback: answer.teacherFeedback,
			pointsEarned: answer.isAutoGraded ? undefined : answer.pointsEarned,
		})),
	});

	const save = async (release: boolean) => {
		if (!submissionId) return;
		setSaving(true);
		setError('');
		try {
			const response = release ? await testService.release(submissionId, payload()) : await testService.saveDraft(submissionId, payload());
			const data = response.data.data;
			setReleased(data.resultsReleased);
			setMessage(release ? 'Result sent to the student.' : 'Draft saved. The student still cannot see it.');
		} catch (saveError) {
			setError(testErrorMessage(saveError));
		} finally {
			setSaving(false);
		}
	};

	return (
		<DashboardPagesLayout pageName='Grade test' customSettings={{ justifyContent: 'flex-start' }} showCopyRight={true}>
			<Box sx={{ width: '92%', maxWidth: 880, mt: '1.5rem', display: 'grid', gap: 2 }}>
				<Typography variant='h5'>{title}</Typography>
				<Typography>{participant}</Typography>
				{released && <Alert severity='success'>This result has been sent. The student can open the report.</Alert>}
				{error && <Alert severity='error'>{error}</Alert>}
				{message && <Alert severity='success'>{message}</Alert>}
				{answers.map((answer, index) => (
					<Box key={answer.questionId} sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
						<QuestionText question={{ question: answer.question } as QuestionInterface} questionNumber={index + 1} />
						<Typography sx={{ whiteSpace: 'pre-wrap', mt: 1 }}>
							Student: {answer.yourAnswer || formatPairs(answer.yourMatchingAnswers || [], 'match') || formatPairs(answer.yourBlankAnswers || [], 'blank') || (answer.audioRecordUrl || answer.videoRecordUrl ? 'Recording' : '—')}
						</Typography>
						{answer.audioRecordUrl && <CustomAudioPlayer audioUrl={answer.audioRecordUrl} />}
						{answer.videoRecordUrl && <video src={answer.videoRecordUrl} controls style={{ width: '100%', maxHeight: '20rem', marginTop: '0.5rem' }} />}
						<Typography sx={{ whiteSpace: 'pre-wrap' }}>
							Correct:{' '}
							{answer.correctAnswer ||
								formatPairs(answer.matchingPairs || [], 'match') ||
								formatPairs(answer.blankValuePairs || [], 'blank') ||
								'No automatic answer key'}
						</Typography>
						<Typography>
							Score: {answer.pointsEarned ?? '—'} / {answer.pointsPossible}
						</Typography>
						{!answer.isAutoGraded && !released && (
							<CustomTextField
								label='Points'
								type='number'
								value={answer.pointsEarned ?? ''}
								onChange={(event) => {
									const points = event.target.value === '' ? null : Number(event.target.value);
									setAnswers((current) => current.map((item, itemIndex) => (itemIndex === index ? { ...item, pointsEarned: points } : item)));
								}}
							/>
						)}
						{!released && (
							<CustomTextField
								label='Feedback for this question (optional)'
								value={answer.teacherFeedback}
								multiline
								rows={2}
								fullWidth
								onChange={(event) =>
									setAnswers((current) => current.map((item, itemIndex) => (itemIndex === index ? { ...item, teacherFeedback: event.target.value } : item)))
								}
							/>
						)}
						{released && answer.teacherFeedback && <Typography sx={{ mt: 1 }}>Feedback: {answer.teacherFeedback}</Typography>}
					</Box>
				))}
				{!released && (
					<>
						<CustomTextField label='Overall comment' value={comment} required multiline rows={4} fullWidth onChange={(event) => setComment(event.target.value)} />
						<Box sx={{ display: 'flex', gap: 1 }}>
							<CustomSubmitButton type='button' variant='outlined' disabled={saving} onClick={() => void save(false)}>
								Save draft
							</CustomSubmitButton>
							<CustomSubmitButton type='button' disabled={saving || !comment.trim()} onClick={() => void save(true)}>
								Submit result
							</CustomSubmitButton>
						</Box>
					</>
				)}
				{released && comment && <Typography>Overall comment: {comment}</Typography>}
			</Box>
		</DashboardPagesLayout>
	);
};

export default AdminTestSubmissionCheck;
