import { useContext, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Alert, Box, DialogContent, Typography } from '@mui/material';
import { MediaQueryContext } from '../contexts/MediaQueryContextProvider';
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
import theme from '../themes';

const questionCardSx = {
	p: 2,
	borderRadius: '0.25rem',
	backgroundColor: theme.bgColor?.common,
	boxShadow: '0.1rem 0 0.3rem 0.2rem rgba(0, 0, 0, 0.2)',
};

const sectionCardSx = {
	p: 2,
	border: `1px solid ${theme.palette.divider}`,
	borderRadius: '0.75rem',
	backgroundColor: theme.bgColor?.common,
	boxShadow: '0 10px 30px rgba(15, 23, 42, 0.08)',
};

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
	const { isSmallScreen, isRotatedMedium } = useContext(MediaQueryContext);
	const isMobileSize = isSmallScreen || isRotatedMedium;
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
					(data.answers || []).map((answer) => {
						const maxPoints = Number(answer.pointsPossible) || 0;
						const earned = answer.pointsEarned;
						const pointsEarned = earned === null || earned === undefined ? earned : Math.min(Math.max(Number(earned) || 0, 0), maxPoints);
						return {
							...answer,
							pointsEarned,
							teacherFeedback: answer.draftTeacherFeedback || answer.teacherFeedback || '',
						};
					})
				);
			})
			.catch((loadError) => setError(testErrorMessage(loadError)))
			.finally(() => setLoading(false));
	}, [submissionId]);

	const payload = () => ({
		teacherFeedback: comment,
		answers: answers.map((answer) => {
			const maxPoints = Number(answer.pointsPossible) || 0;
			const earned = answer.pointsEarned;
			const pointsEarned =
				answer.isAutoGraded || earned === null || earned === undefined ? undefined : Math.min(Math.max(Number(earned) || 0, 0), maxPoints);
			return {
				questionId: answer.questionId,
				teacherFeedback: answer.teacherFeedback,
				pointsEarned,
			};
		}),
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
						<Box
							sx={{
								...sectionCardSx,
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'space-between',
								gap: 2,
								flexWrap: 'wrap',
							}}>
							<Box sx={{ minWidth: 0 }}>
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
							<CustomSubmitButton type='button' variant='outlined' disabled={previewing} onClick={() => void previewReport()}>
								{previewing ? 'Preparing report...' : 'Preview report'}
							</CustomSubmitButton>
						</Box>
						{released && <Alert severity='success'>This result has been sent. The student can open the report.</Alert>}
						{error && <Alert severity='error'>{error}</Alert>}
						{message && <Alert severity='success'>{message}</Alert>}
						{answers.map((answer, index) => (
							<Box key={answer.questionId} sx={questionCardSx}>
								<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5, flexWrap: 'wrap' }}>
									<Typography sx={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f766e', pt: 0.45 }}>
										Question {index + 1}
										{answer.questionTypeName ? ` · ${answer.questionTypeName}` : ''}
									</Typography>
									<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
										{!answer.isAutoGraded && !released && (
											<CustomTextField
												label='Points'
												type='number'
												fullWidth={false}
												value={answer.pointsEarned ?? ''}
												sx={{ width: '6.5rem', marginBottom: 0 }}
												InputProps={{ inputProps: { min: 0, max: answer.pointsPossible, step: 'any' } }}
												onChange={(event) => {
													if (event.target.value === '') {
														setAnswers((current) => current.map((item, itemIndex) => (itemIndex === index ? { ...item, pointsEarned: null } : item)));
														return;
													}
													const raw = Number(event.target.value);
													if (!Number.isFinite(raw)) return;
													const maxPoints = Number(answer.pointsPossible) || 0;
													const points = Math.min(Math.max(raw, 0), maxPoints);
													setAnswers((current) => current.map((item, itemIndex) => (itemIndex === index ? { ...item, pointsEarned: points } : item)));
												}}
											/>
										)}
										<Box
											sx={{
												flexShrink: 0,
												minWidth: '3.15rem',
												height: '3.15rem',
												px: 0.75,
												borderRadius: '50%',
												border: `1.5px solid ${theme.bgColor?.greenSecondary || '#00C6AD'}`,
												backgroundColor: theme.bgColor?.commonTwo,
												display: 'flex',
												alignItems: 'center',
												justifyContent: 'center',
												color: '#01435A',
												fontWeight: 700,
												fontSize: '0.82rem',
												lineHeight: 1,
											}}>
											{answer.pointsEarned ?? '—'} / {answer.pointsPossible}
										</Box>
									</Box>
								</Box>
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
									<Box sx={{ p: 1.5, borderRadius: '0.25rem', backgroundColor: theme.bgColor?.commonTwo, border: `1px solid ${theme.palette.divider}` }}>
										<Typography sx={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.04em', color: '#5b6b73' }}>STUDENT ANSWER</Typography>
										<Typography sx={{ mt: 0.6, fontSize: '0.9rem', fontWeight: 700, color: '#01435A', whiteSpace: 'pre-wrap', lineHeight: 1.45 }}>
											{studentAnswer(answer)}
										</Typography>
										{answer.audioRecordUrl && <CustomAudioPlayer audioUrl={answer.audioRecordUrl} />}
										{answer.videoRecordUrl && <video src={answer.videoRecordUrl} controls style={{ width: '100%', maxHeight: '20rem', marginTop: '0.5rem' }} />}
									</Box>
									<Box sx={{ p: 1.5, borderRadius: '0.25rem', backgroundColor: theme.bgColor?.common, border: `1px solid ${theme.bgColor?.greenSecondary || '#00C6AD'}` }}>
										<Typography sx={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.04em', color: '#0f766e' }}>CORRECT ANSWER</Typography>
										<Typography sx={{ mt: 0.6, fontSize: '0.9rem', fontWeight: 700, color: '#0f766e', whiteSpace: 'pre-wrap', lineHeight: 1.45 }}>
											{correctAnswer(answer)}
										</Typography>
									</Box>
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
								<CustomTextField
									label='Overall comment (optional)'
									value={comment}
									required={false}
									multiline
									rows={4}
									fullWidth
									onChange={(event) => setComment(event.target.value)}
								/>
								<Box sx={{ display: 'flex', gap: 1 }}>
									<CustomSubmitButton type='button' variant='outlined' disabled={saving} onClick={() => void save(false)}>
										Save draft
									</CustomSubmitButton>
									<CustomSubmitButton type='button' disabled={saving} onClick={() => setConfirmOpen(true)}>
										Submit result
									</CustomSubmitButton>
								</Box>
							</>
						)}
						<CustomDialog openModal={confirmOpen} closeModal={() => !saving && setConfirmOpen(false)} title='Are you sure?' maxWidth='sm'>
							<DialogContent>
								<Typography variant='body2'>Submit this result to {participant}?</Typography>
								<Typography variant='body2' sx={{ mt: 0.75 }}>
									The student will receive an email with the report PDF attached.
								</Typography>
							</DialogContent>
							<CustomDialogActions
								onCancel={() => setConfirmOpen(false)}
								onSubmit={() => void save(true)}
								submitBtnText='Submit result'
								isSubmitting={saving}
								disableCancelBtn={saving}
								actionSx={{
									alignItems: 'center',
									'& .MuiButton-root': {
										marginTop: 0,
										marginBottom: '0.5rem',
									},
								}}>
								<CustomSubmitButton
									type='button'
									variant='outlined'
									disabled={previewing || saving}
									onClick={() => void previewReport()}
									sx={{
										margin: '0 0.5rem 0.5rem 0',
										height: isMobileSize ? '1.5rem' : '1.75rem',
										fontSize: isMobileSize ? '0.7rem' : '0.85rem',
										borderRadius: '10px',
									}}>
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
