import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Alert, Box, DialogContent, Typography } from '@mui/material';
import CustomDialog from '../components/layouts/dialog/CustomDialog';
import CustomDialogActions from '../components/layouts/dialog/CustomDialogActions';
import { decode } from 'html-entities';
import DashboardPagesLayout from '../components/layouts/dashboardLayout/DashboardPagesLayout';
import CustomTextField from '../components/forms/customFields/CustomTextField';
import CustomSubmitButton from '../components/forms/customButtons/CustomSubmitButton';
import CustomAudioPlayer from '../components/audio/CustomAudioPlayer';
import { TestParticipantResponse, TestResultQuestion } from '../interfaces/test';
import { sanitizeHtml } from '../utils/sanitizeHtml';
import { testErrorMessage, testService } from '../services/testService';

const numberedLines = (lines: string[]) => (lines.length === 1 ? lines[0] : lines.map((line, index) => `${index + 1}. ${line}`).join('\n'));

const studentAnswer = (answer: TestResultQuestion) => {
	if (answer.yourAnswer?.trim()) return answer.yourAnswer;
	if (answer.yourMatchingAnswers?.length) {
		const lines = (answer.matchingPairs?.length ? answer.matchingPairs : answer.yourMatchingAnswers).map((pair, index) => {
			const given = answer.yourMatchingAnswers.find((item) => item.id === pair.id);
			const prompt = 'question' in pair && pair.question ? pair.question : `Match ${index + 1}`;
			return `${prompt}: ${given?.answer || '—'}`;
		});
		return numberedLines(lines);
	}
	if (answer.yourBlankAnswers?.length || answer.blankValuePairs?.length) {
		const pairs = answer.blankValuePairs?.length
			? answer.blankValuePairs
			: answer.yourBlankAnswers.map((item, index) => ({ id: item.id, blank: index + 1, value: '' }));
		const lines = pairs.map((pair) => answer.yourBlankAnswers.find((item) => item.id === pair.id)?.value || '—');
		return numberedLines(lines);
	}
	if (answer.audioRecordUrl || answer.videoRecordUrl) return 'Recording';
	return '—';
};

const correctAnswer = (answer: TestResultQuestion) => {
	if (answer.correctAnswer?.trim()) return answer.correctAnswer;
	if (answer.matchingPairs?.length) return numberedLines(answer.matchingPairs.map((pair) => `${pair.question}: ${pair.answer}`));
	if (answer.blankValuePairs?.length) return numberedLines(answer.blankValuePairs.map((pair) => pair.value));
	return 'No automatic answer key';
};

const AdminTestSubmissionCheck = () => {
	const { submissionId } = useParams();
	const [title, setTitle] = useState('');
	const [participant, setParticipant] = useState('');
	const [responses, setResponses] = useState<TestParticipantResponse[]>([]);
	const [released, setReleased] = useState(false);
	const [comment, setComment] = useState('');
	const [answers, setAnswers] = useState<TestResultQuestion[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [message, setMessage] = useState('');
	const [saving, setSaving] = useState(false);
	const [previewing, setPreviewing] = useState(false);
	const [confirmOpen, setConfirmOpen] = useState(false);

	useEffect(() => {
		if (!submissionId) return;
		void testService
			.submission(submissionId)
			.then((response) => {
				const data = response.data.data;
				setTitle(data.testTitle);
				setParticipant(`${data.participantName} · ${data.participantEmail}`);
				setResponses(data.participantResponses || []);
				setReleased(data.resultsReleased);
				setComment(data.draftTeacherFeedback || data.teacherFeedback || '');
				setAnswers(
					(data.answers || []).map((answer) => ({
						...answer,
						teacherFeedback: answer.draftTeacherFeedback || answer.teacherFeedback || '',
					}))
				);
			})
			.catch((loadError) => setError(testErrorMessage(loadError)))
			.finally(() => setLoading(false));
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
			setConfirmOpen(false);
			if (!release) setMessage('Draft saved. The student still cannot see it.');
			else if (data.emailSent === false) setMessage(`Result submitted, but the email could not be sent. ${data.emailError || ''}`.trim());
			else setMessage('Result sent to the student with the report PDF.');
		} catch (saveError) {
			setError(testErrorMessage(saveError));
		} finally {
			setSaving(false);
		}
	};

	const previewReport = async () => {
		if (!submissionId) return;
		const tab = window.open('', '_blank');
		setPreviewing(true);
		setError('');
		try {
			const response = await testService.previewReport(submissionId, released ? {} : payload());
			const url = URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
			if (tab) tab.location.href = url;
			else window.open(url, '_blank', 'noopener,noreferrer');
		} catch (previewError) {
			tab?.close();
			const data = (previewError as { response?: { data?: unknown } })?.response?.data;
			if (data instanceof Blob) {
				try {
					const parsed = JSON.parse(await data.text()) as { message?: string };
					setError(parsed.message || 'The report preview could not be opened.');
				} catch {
					setError('The report preview could not be opened.');
				}
			} else {
				setError(testErrorMessage(previewError, 'The report preview could not be opened.'));
			}
		} finally {
			setPreviewing(false);
		}
	};

	return (
		<DashboardPagesLayout pageName='Grade test' customSettings={{ justifyContent: 'flex-start' }} showCopyRight={true}>
			<Box sx={{ width: '92%', maxWidth: 880, mt: '1.25rem', mb: 4, display: 'grid', gap: 1.5 }}>
				{loading && <Typography>Loading submission...</Typography>}
				{!loading && (
					<>
						<Box sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2, backgroundColor: '#fff' }}>
							<Typography variant='h5' sx={{ color: '#01435A', fontWeight: 700 }}>
								{title}
							</Typography>
							{responses.length > 0 ? (
								responses.map((response) => (
									<Typography key={response.fieldId} variant='body2' sx={{ mt: 0.35 }}>
										{response.label}: {Array.isArray(response.value) ? response.value.join(', ') : String(response.value || '—')}
									</Typography>
								))
							) : (
								<Typography sx={{ mt: 0.5 }}>{participant}</Typography>
							)}
						</Box>
						{released && <Alert severity='success'>This result has been sent. The student can open the report.</Alert>}
						<Box>
							<CustomSubmitButton type='button' variant='outlined' disabled={previewing} onClick={() => void previewReport()}>
								{previewing ? 'Preparing report...' : 'Preview report'}
							</CustomSubmitButton>
						</Box>
						{error && <Alert severity='error'>{error}</Alert>}
						{message && <Alert severity='success'>{message}</Alert>}
						{answers.map((answer, index) => (
							<Box key={answer.questionId} sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2, backgroundColor: '#fff' }}>
								<Typography sx={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f766e' }}>
									Question {index + 1}
									{answer.questionTypeName ? ` · ${answer.questionTypeName}` : ''}
								</Typography>
								{answer.imageUrl && (
									<Box
										component='img'
										src={answer.imageUrl}
										alt=''
										sx={{ display: 'block', maxWidth: '100%', maxHeight: '16rem', mt: 1, borderRadius: 1 }}
									/>
								)}
								<Box
									sx={{
										mt: 0.75,
										color: '#01435A',
										lineHeight: 1.6,
										'& p': { m: 0 },
										'& img': { maxWidth: '100%', height: 'auto' },
									}}
									dangerouslySetInnerHTML={{ __html: sanitizeHtml(decode(answer.question || '')) }}
								/>
								<Box sx={{ mt: 1.5, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.25 }}>
									<Box sx={{ p: 1.5, borderRadius: 1.5, backgroundColor: '#f4f7f8', border: '1px solid #d5e0e4' }}>
										<Typography sx={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.04em', color: '#5b6b73' }}>STUDENT ANSWER</Typography>
										<Typography sx={{ mt: 0.6, fontSize: '1.05rem', fontWeight: 700, color: '#01435A', whiteSpace: 'pre-wrap', lineHeight: 1.45 }}>
											{studentAnswer(answer)}
										</Typography>
										{answer.audioRecordUrl && <CustomAudioPlayer audioUrl={answer.audioRecordUrl} />}
										{answer.videoRecordUrl && <video src={answer.videoRecordUrl} controls style={{ width: '100%', maxHeight: '20rem', marginTop: '0.5rem' }} />}
									</Box>
									<Box sx={{ p: 1.5, borderRadius: 1.5, backgroundColor: '#f1faf7', border: '1px solid #b7e0d4' }}>
										<Typography sx={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.04em', color: '#0f766e' }}>CORRECT ANSWER</Typography>
										<Typography sx={{ mt: 0.6, fontSize: '1.05rem', fontWeight: 700, color: '#0f766e', whiteSpace: 'pre-wrap', lineHeight: 1.45 }}>
											{correctAnswer(answer)}
										</Typography>
									</Box>
								</Box>
								<Box
									sx={{
										mt: 1.25,
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'space-between',
										gap: 1.5,
										flexWrap: 'wrap',
										px: 1.5,
										py: 1,
										borderRadius: 1.5,
										backgroundColor: '#f8fafb',
										border: '1px solid #e2eaed',
									}}>
									<Box>
										<Typography sx={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.04em', color: '#5b6b73' }}>SCORE</Typography>
										<Typography sx={{ mt: 0.15, fontSize: '1.05rem', fontWeight: 700, color: '#01435A' }}>
											{answer.pointsEarned ?? '—'}
											<Typography component='span' sx={{ ml: 0.5, fontSize: '0.9rem', fontWeight: 600, color: '#5b6b73' }}>
												/ {answer.pointsPossible}
											</Typography>
										</Typography>
									</Box>
									{!answer.isAutoGraded && !released && (
										<CustomTextField
											label='Points'
											type='number'
											fullWidth={false}
											value={answer.pointsEarned ?? ''}
											sx={{ width: '7.25rem', marginBottom: 0 }}
											onChange={(event) => {
												const points = event.target.value === '' ? null : Number(event.target.value);
												setAnswers((current) => current.map((item, itemIndex) => (itemIndex === index ? { ...item, pointsEarned: points } : item)));
											}}
										/>
									)}
								</Box>
								{!released && (
									<CustomTextField
										label='Feedback for this question (optional)'
										value={answer.teacherFeedback}
										required={false}
										multiline
										rows={2}
										fullWidth
										sx={{ mt: 1.5 }}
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
									<CustomSubmitButton type='button' disabled={saving || !comment.trim()} onClick={() => setConfirmOpen(true)}>
										Submit result
									</CustomSubmitButton>
								</Box>
							</>
						)}
						<CustomDialog openModal={confirmOpen} closeModal={() => !saving && setConfirmOpen(false)} title='Are you sure?' maxWidth='sm'>
							<DialogContent>
								<Typography variant='body2'>
									Submit this result to {participant}? The student will receive an email with the report PDF attached.
								</Typography>
							</DialogContent>
							<CustomDialogActions
								onCancel={() => setConfirmOpen(false)}
								onSubmit={() => void save(true)}
								submitBtnText='Submit result'
								isSubmitting={saving}
								disableCancelBtn={saving}>
								<CustomSubmitButton type='button' variant='outlined' disabled={previewing || saving} onClick={() => void previewReport()}>
									Preview report
								</CustomSubmitButton>
							</CustomDialogActions>
						</CustomDialog>
						{released && comment && <Typography>Overall comment: {comment}</Typography>}
					</>
				)}
			</Box>
		</DashboardPagesLayout>
	);
};

export default AdminTestSubmissionCheck;
