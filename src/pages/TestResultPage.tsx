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
			<Box sx={{ width: 'min(760px, 100%)', display: 'grid', gap: 2 }}>
				{error && (
					<Box
						sx={{
							px: isMobileSize ? 2.5 : 4,
							py: isMobileSize ? 3.5 : 4.5,
							borderRadius: '24px',
							backgroundColor: 'rgba(255, 255, 255, 0.92)',
							boxShadow: '0 24px 60px rgba(1, 67, 90, 0.12)',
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
								px: isMobileSize ? 2.5 : 4.5,
								py: isMobileSize ? 3.5 : 4.5,
								borderRadius: '24px',
								backgroundColor: 'rgba(255, 255, 255, 0.94)',
								border: '1px solid rgba(255, 255, 255, 0.8)',
								boxShadow: '0 24px 60px rgba(1, 67, 90, 0.12)',
								textAlign: 'center',
							}}>
							<Box component='img' src={logo} alt='Aden Academy' sx={{ height: isMobileSize ? 56 : 72, width: 'auto' }} />
							<Typography sx={{ mt: 2, fontWeight: 700, color: '#01435A', fontSize: isMobileSize ? '1.35rem' : '1.7rem', lineHeight: 1.25 }}>
								{title}
							</Typography>
							{participantName && (
								<Typography sx={{ mt: 0.75, color: '#00C6AD', fontWeight: 600, fontSize: isMobileSize ? '0.85rem' : '0.95rem' }}>{participantName}</Typography>
							)}
							<Box sx={{ width: 48, height: 4, borderRadius: 99, mx: 'auto', mt: 1.5, background: 'linear-gradient(90deg, #1EC28B, #01435A)' }} />
							<Box
								sx={{
									mt: 2.5,
									mx: 'auto',
									width: isMobileSize ? 132 : 156,
									height: isMobileSize ? 132 : 156,
									borderRadius: '50%',
									display: 'grid',
									placeItems: 'center',
									background: 'linear-gradient(180deg, #f3fcf8 0%, #e8faf3 100%)',
									border: '6px solid #c8f3e2',
								}}>
								<Box>
									<Typography sx={{ fontSize: isMobileSize ? '1.6rem' : '1.9rem', fontWeight: 800, color: '#01435A', lineHeight: 1 }}>
										{scoreRaw}
										<Typography component='span' sx={{ fontSize: '0.95rem', fontWeight: 700, color: '#5b6b73' }}>
											/{scoreMax}
										</Typography>
									</Typography>
									<Typography sx={{ mt: 0.4, fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.06em', color: '#1EC28B' }}>{percent}%</Typography>
								</Box>
							</Box>
							{comment && (
								<Box sx={{ mt: 2.5, p: 2, borderRadius: '16px', backgroundColor: '#e8faf3', border: '1px solid #c8f3e2', textAlign: 'left' }}>
									<Typography sx={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.04em', color: '#00C6AD' }}>INSTRUCTOR COMMENT</Typography>
									<Typography sx={{ mt: 0.6, color: '#01435A', lineHeight: 1.6 }}>{comment}</Typography>
								</Box>
							)}
						</Box>
						{questions.map((question, index) => (
							<Box
								key={question.questionId}
								sx={{
									p: isMobileSize ? 2 : 2.5,
									borderRadius: '20px',
									backgroundColor: 'rgba(255, 255, 255, 0.94)',
									boxShadow: '0 16px 40px rgba(1, 67, 90, 0.08)',
								}}>
								<Typography sx={{ fontSize: '0.78rem', fontWeight: 700, color: '#00C6AD' }}>
									Question {index + 1}
									{question.questionTypeName ? ` · ${question.questionTypeName}` : ''}
								</Typography>
								{question.imageUrl && (
									<Box component='img' src={question.imageUrl} alt='' sx={{ display: 'block', maxWidth: '100%', maxHeight: '16rem', mt: 1, borderRadius: 1 }} />
								)}
								<Box
									sx={{ mt: 0.75, color: '#01435A', lineHeight: 1.6, '& p': { m: 0 }, '& img': { maxWidth: '100%', height: 'auto' } }}
									dangerouslySetInnerHTML={{ __html: sanitizeHtml(decode(question.question || '')) }}
								/>
								<Box sx={{ mt: 1.5, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.25 }}>
									<Box sx={{ p: 1.5, borderRadius: 1.5, backgroundColor: '#f4f7f8', border: '1px solid #d5e0e4' }}>
										<Typography sx={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.04em', color: '#5b6b73' }}>YOUR ANSWER</Typography>
										<Typography sx={{ mt: 0.6, fontWeight: 700, color: '#01435A', whiteSpace: 'pre-wrap', lineHeight: 1.45 }}>{studentAnswer(question)}</Typography>
										{question.audioRecordUrl && <CustomAudioPlayer audioUrl={question.audioRecordUrl} />}
										{question.videoRecordUrl && <video src={question.videoRecordUrl} controls style={{ width: '100%', maxHeight: '20rem', marginTop: '0.5rem' }} />}
									</Box>
									<Box sx={{ p: 1.5, borderRadius: 1.5, backgroundColor: '#e8faf3', border: '1px solid #c8f3e2' }}>
										<Typography sx={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.04em', color: '#00C6AD' }}>CORRECT ANSWER</Typography>
										<Typography sx={{ mt: 0.6, fontWeight: 700, color: '#01435A', whiteSpace: 'pre-wrap', lineHeight: 1.45 }}>{correctAnswer(question)}</Typography>
									</Box>
								</Box>
								<Typography sx={{ mt: 1.25, fontWeight: 700, color: '#01435A' }}>
									{question.pointsEarned ?? 0} / {question.pointsPossible}
								</Typography>
								{question.teacherFeedback?.trim() && (
									<Typography sx={{ mt: 0.75, color: '#01435A' }}>Feedback: {question.teacherFeedback}</Typography>
								)}
							</Box>
						))}
					</>
				)}
			</Box>
		</Box>
	);
};

export default TestResultPage;
