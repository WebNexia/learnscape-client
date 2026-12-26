import { useContext, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Alert, Box, Typography } from '@mui/material';
import CustomAudioPlayer from '../components/audio/CustomAudioPlayer';
import { TestResultQuestion } from '../interfaces/test';
import { testErrorMessage, testService } from '../services/testService';
import { MediaQueryContext } from '../contexts/MediaQueryContextProvider';
import { sanitizeHtml } from '../utils/sanitizeHtml';
import { decode } from 'html-entities';
import logo from '../assets/logo.png';

const numberedLines = (lines: string[]) => (lines.length === 1 ? lines[0] : lines.map((line, index) => `${index + 1}. ${line}`).join('\n'));

const studentAnswer = (question: TestResultQuestion) => {
	if (question.yourAnswer?.trim()) return question.yourAnswer;
	if (question.yourMatchingAnswers?.length) {
		const lines = (question.matchingPairs?.length ? question.matchingPairs : question.yourMatchingAnswers).map((pair, index) => {
			const given = question.yourMatchingAnswers.find((item) => item.id === pair.id);
			const prompt = 'question' in pair && pair.question ? pair.question : `Match ${index + 1}`;
			return `${prompt}: ${given?.answer || '—'}`;
		});
		return numberedLines(lines);
	}
	if (question.yourBlankAnswers?.length || question.blankValuePairs?.length) {
		const pairs = question.blankValuePairs?.length
			? question.blankValuePairs
			: question.yourBlankAnswers.map((item, index) => ({ id: item.id, blank: index + 1, value: '' }));
		const lines = pairs.map((pair) => question.yourBlankAnswers.find((item) => item.id === pair.id)?.value || '—');
		return numberedLines(lines);
	}
	if (question.audioRecordUrl || question.videoRecordUrl) return 'Recording';
	return '—';
};

const correctAnswer = (question: TestResultQuestion) => {
	if (question.correctAnswer?.trim()) return question.correctAnswer;
	if (question.matchingPairs?.length) return numberedLines(question.matchingPairs.map((pair) => `${pair.question}: ${pair.answer}`));
	if (question.blankValuePairs?.length) return numberedLines(question.blankValuePairs.map((pair) => pair.value));
	return 'No automatic answer key';
};

const MANUAL_QUESTION_TYPES = new Set(['Open-ended', 'Audio/Video']);

type QuestionVerdict = 'correct' | 'incorrect' | 'partial';

const questionVerdict = (question: TestResultQuestion): QuestionVerdict | null => {
	if (question.isAutoGraded === false || MANUAL_QUESTION_TYPES.has(question.questionTypeName)) return null;
	const earned = Number(question.pointsEarned);
	const possible = Number(question.pointsPossible) || 0;
	if (!Number.isFinite(earned) || possible <= 0) return null;
	if (earned >= possible) return 'correct';
	if (earned <= 0) return 'incorrect';
	return 'partial';
};

const VERDICT_STYLE = {
	correct: { label: 'Correct', color: '#0f766e', border: '#1EC28B', background: '#e8faf3' },
	incorrect: { label: 'Incorrect', color: '#b91c1c', border: '#EF4444', background: '#fef2f2' },
	partial: { label: 'Partial', color: '#b45309', border: '#F59E0B', background: '#fff7ed' },
};

const TestResultPage = () => {
	const { token } = useParams();
	const { isSmallScreen, isRotatedMedium } = useContext(MediaQueryContext);
	const isMobileSize = isSmallScreen || isRotatedMedium;
	const [ready, setReady] = useState(false);
	const [title, setTitle] = useState('');
	const [participantName, setParticipantName] = useState('');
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
				setTitle(data.title);
				setParticipantName(data.participantName || '');
				setComment(data.teacherFeedback || '');
				setScoreRaw(data.scoreRaw || 0);
				setScoreMax(data.scoreMax || 0);
				setQuestions(data.questions || []);
				setReady(true);
			})
			.catch((loadError) => setError(testErrorMessage(loadError, 'This result could not be opened.')));
	}, [token]);

	const percent = scoreMax > 0 ? Math.round((scoreRaw / scoreMax) * 100) : 0;

	return (
		<Box
			sx={{
				minHeight: '100vh',
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
				background:
					'radial-gradient(circle at 12% 18%, rgba(20, 184, 166, 0.16) 0%, transparent 42%), radial-gradient(circle at 88% 82%, rgba(1, 67, 90, 0.14) 0%, transparent 46%), linear-gradient(180deg, #f7fbfc 0%, #eef6f8 100%)',
				px: 2,
				py: isMobileSize ? 3 : 5,
			}}>
			<Box sx={{ width: '100%', maxWidth: { xs: 760, md: 1120 }, display: 'grid', gap: 2 }}>
				{error && (
					<Box
						sx={{
							width: '100%',
							px: isMobileSize ? 2.25 : 3,
							py: isMobileSize ? 2.5 : 3,
							borderRadius: '22px',
							backgroundColor: 'rgba(255, 255, 255, 0.92)',
							boxShadow: '0 18px 44px rgba(1, 67, 90, 0.1)',
							textAlign: 'center',
						}}>
						<Box component='img' src={logo} alt='Aden Academy' sx={{ height: isMobileSize ? 56 : 72, width: 'auto', mb: 2 }} />
						<Alert severity='info'>{error}</Alert>
					</Box>
				)}
				{ready && (
					<>
						<Box
							sx={{
								width: '100%',
								overflow: 'hidden',
								borderRadius: '22px',
								backgroundColor: 'rgba(255, 255, 255, 0.96)',
								border: '1px solid rgba(255, 255, 255, 0.85)',
								boxShadow: '0 18px 44px rgba(1, 67, 90, 0.1)',
							}}>
							<Box
								sx={{
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'space-between',
									gap: 1.5,
									px: isMobileSize ? 2 : 2.75,
									py: isMobileSize ? 1.35 : 1.6,
									backgroundColor: '#f7fbfc',
									borderBottom: '1px solid #e4eef1',
								}}>
								<Box component='img' src={logo} alt='Aden Academy' sx={{ height: isMobileSize ? 32 : 38, width: 'auto', display: 'block' }} />
								{token && (
									<Box
										component='a'
										href={`${import.meta.env.VITE_SERVER_BASE_URL}/tests/public/result/${encodeURIComponent(token)}/report`}
										sx={{
											display: 'inline-flex',
											alignItems: 'center',
											justifyContent: 'center',
											px: 1.6,
											py: 0.7,
											borderRadius: '10px',
											backgroundColor: '#1EC28B',
											color: '#fff',
											fontWeight: 700,
											fontSize: isMobileSize ? '0.74rem' : '0.82rem',
											textDecoration: 'none',
											whiteSpace: 'nowrap',
											'&:hover': { backgroundColor: '#17a877' },
										}}>
										Download report PDF
									</Box>
								)}
							</Box>
							<Box sx={{ px: isMobileSize ? 2 : 2.75, py: isMobileSize ? 2 : 2.25 }}>
								<Box
									sx={{
										display: 'flex',
										alignItems: { xs: 'stretch', sm: 'center' },
										justifyContent: 'space-between',
										gap: 2,
										flexDirection: { xs: 'column', sm: 'row' },
									}}>
									<Box sx={{ minWidth: 0 }}>
										<Typography sx={{ fontWeight: 700, color: '#01435A', fontSize: isMobileSize ? '1.2rem' : '1.45rem', lineHeight: 1.2 }}>
											{title}
										</Typography>
										{participantName && (
											<Typography sx={{ mt: 0.45, color: '#5b6b73', fontWeight: 600, fontSize: isMobileSize ? '0.82rem' : '0.92rem' }}>
												{participantName}
											</Typography>
										)}
									</Box>
									<Box sx={{ display: 'flex', gap: 1, flexShrink: 0 }}>
										<Box
											sx={{
												minWidth: isMobileSize ? 0 : 108,
												flex: { xs: 1, sm: '0 0 auto' },
												px: 1.5,
												py: 1,
												borderRadius: '14px',
												backgroundColor: '#f4fbf8',
												border: '1px solid #c8f3e2',
												textAlign: 'center',
											}}>
											<Typography sx={{ fontSize: '0.66rem', fontWeight: 700, letterSpacing: '0.06em', color: '#00C6AD' }}>SCORE</Typography>
											<Typography sx={{ mt: 0.25, fontSize: isMobileSize ? '1.15rem' : '1.3rem', fontWeight: 800, color: '#01435A', lineHeight: 1 }}>
												{scoreRaw}
												<Typography component='span' sx={{ fontSize: '0.78rem', fontWeight: 700, color: '#5b6b73' }}>
													/{scoreMax}
												</Typography>
											</Typography>
										</Box>
										<Box
											sx={{
												minWidth: isMobileSize ? 0 : 92,
												flex: { xs: 1, sm: '0 0 auto' },
												px: 1.5,
												py: 1,
												borderRadius: '14px',
												backgroundColor: '#e8faf3',
												border: '1px solid #c8f3e2',
												textAlign: 'center',
											}}>
											<Typography sx={{ fontSize: '0.66rem', fontWeight: 700, letterSpacing: '0.06em', color: '#00C6AD' }}>RESULT</Typography>
											<Typography sx={{ mt: 0.25, fontSize: isMobileSize ? '1.15rem' : '1.3rem', fontWeight: 800, color: '#01435A', lineHeight: 1 }}>{percent}%</Typography>
										</Box>
									</Box>
								</Box>
								{comment && (
									<Box sx={{ mt: 1.75, p: 1.5, borderRadius: '14px', backgroundColor: '#e8faf3', border: '1px solid #c8f3e2' }}>
										<Typography sx={{ fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.04em', color: '#00C6AD' }}>INSTRUCTOR COMMENT</Typography>
										<Typography sx={{ mt: 0.45, color: '#01435A', fontSize: '0.88rem', lineHeight: 1.5 }}>{comment}</Typography>
									</Box>
								)}
							</Box>
						</Box>
						<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' }, gap: 2, alignItems: 'stretch' }}>
						{questions.map((question, index) => {
							const verdict = questionVerdict(question);
							const verdictStyle = verdict ? VERDICT_STYLE[verdict] : null;
							return (
							<Box
								key={question.questionId}
								sx={{
									p: isMobileSize ? 2 : 2.5,
									borderRadius: '20px',
									backgroundColor: 'rgba(255, 255, 255, 0.94)',
									boxShadow: '0 16px 40px rgba(1, 67, 90, 0.08)',
									border: verdictStyle ? `1.5px solid ${verdictStyle.border}` : '1.5px solid transparent',
									height: '100%',
								}}>
								<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}>
									<Box sx={{ minWidth: 0 }}>
										<Typography sx={{ fontSize: '0.78rem', fontWeight: 700, color: '#00C6AD' }}>
											Question {index + 1}
											{question.questionTypeName ? ` · ${question.questionTypeName}` : ''}
										</Typography>
										{verdictStyle && (
											<Typography
												sx={{
													mt: 0.55,
													display: 'inline-flex',
													px: 1,
													py: 0.25,
													borderRadius: '999px',
													backgroundColor: verdictStyle.background,
													color: verdictStyle.color,
													fontSize: '0.72rem',
													fontWeight: 800,
													letterSpacing: '0.04em',
												}}>
												{verdictStyle.label}
											</Typography>
										)}
									</Box>
									<Box
										sx={{
											flexShrink: 0,
											minWidth: '3.15rem',
											height: '3.15rem',
											px: 0.75,
											borderRadius: '50%',
											border: `1.5px solid ${verdictStyle?.border || '#00C6AD'}`,
											backgroundColor: verdictStyle?.background || '#e8faf3',
											display: 'flex',
											alignItems: 'center',
											justifyContent: 'center',
											color: verdictStyle?.color || '#01435A',
											fontWeight: 700,
											fontSize: '0.82rem',
											lineHeight: 1,
										}}>
										{question.pointsEarned ?? 0} / {question.pointsPossible}
									</Box>
								</Box>
								{question.imageUrl && (
									<Box component='img' src={question.imageUrl} alt='' sx={{ display: 'block', maxWidth: '100%', maxHeight: '16rem', mt: 1, borderRadius: 1 }} />
								)}
								<Box
									sx={{ mt: 0.75, color: '#01435A', fontSize: '0.9rem', lineHeight: 1.55, '& p': { m: 0 }, '& img': { maxWidth: '100%', height: 'auto' } }}
									dangerouslySetInnerHTML={{ __html: sanitizeHtml(decode(question.question || '')) }}
								/>
								<Box sx={{ mt: 1.5, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: '1fr' }, gap: 1.25 }}>
									<Box
										sx={{
											p: 1.5,
											borderRadius: 1.5,
											backgroundColor: verdictStyle?.background || '#f4f7f8',
											border: `1px solid ${verdictStyle?.border || '#d5e0e4'}`,
										}}>
										<Typography sx={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.04em', color: verdictStyle?.color || '#5b6b73' }}>YOUR ANSWER</Typography>
										<Typography sx={{ mt: 0.6, fontSize: '0.9rem', fontWeight: 700, color: '#01435A', whiteSpace: 'pre-wrap', lineHeight: 1.45 }}>{studentAnswer(question)}</Typography>
										{question.audioRecordUrl && <CustomAudioPlayer audioUrl={question.audioRecordUrl} />}
										{question.videoRecordUrl && <video src={question.videoRecordUrl} controls style={{ width: '100%', maxHeight: '20rem', marginTop: '0.5rem' }} />}
									</Box>
									<Box sx={{ p: 1.5, borderRadius: 1.5, backgroundColor: '#e8faf3', border: '1px solid #c8f3e2' }}>
										<Typography sx={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.04em', color: '#00C6AD' }}>CORRECT ANSWER</Typography>
										<Typography sx={{ mt: 0.6, fontSize: '0.9rem', fontWeight: 700, color: '#01435A', whiteSpace: 'pre-wrap', lineHeight: 1.45 }}>{correctAnswer(question)}</Typography>
									</Box>
								</Box>
								{question.teacherFeedback?.trim() && (
									<Typography sx={{ mt: 0.75, color: '#01435A' }}>Feedback: {question.teacherFeedback}</Typography>
								)}
							</Box>
							);
						})}
						</Box>
					</>
				)}
			</Box>
		</Box>
	);
};

export default TestResultPage;
