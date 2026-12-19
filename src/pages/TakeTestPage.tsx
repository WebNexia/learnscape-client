import { FormEvent, useContext, useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import { Alert, Box, Button, IconButton, Link, Tooltip, Typography } from '@mui/material';
import { KeyboardBackspaceOutlined, NotListedLocation } from '@mui/icons-material';
import CustomSubmitButton from '../components/forms/customButtons/CustomSubmitButton';
import TestParticipantFields, { participantFieldsReady, ParticipantFieldValues } from '../components/userCourses/TestParticipantFields';
import Questions from '../components/userCourses/Questions';
import QuizQuestionsMap from '../components/userCourses/QuizQuestionsMap';
import { QuestionInterface } from '../interfaces/question';
import { defaultParticipantFields, LearnerTestQuestion, TestParticipantField } from '../interfaces/test';
import { QuizQuestionAnswer } from './LessonPage';
import { UserQuestionData } from '../hooks/useFetchUserQuestion';
import { LessonType } from '../interfaces/enums';
import { MediaQueryContext } from '../contexts/MediaQueryContextProvider';
import theme from '../themes';
import { sanitizeHtml } from '../utils/sanitizeHtml';
import UniversalVideoPlayer from '../components/video/UniversalVideoPlayer';
import { testErrorMessage, testService } from '../services/testService';
import logo from '../assets/logo.png';

type Mode = 'public' | 'course';

const storedTokenKey = (slug: string) => `learnscape-test-result:${slug}`;

const toQuizQuestion = (question: LearnerTestQuestion): QuestionInterface => ({
	_id: question._id,
	questionType: question.questionType || question.questionTypeName,
	question: question.question,
	options: question.options || [],
	correctAnswer: '',
	videoUrl: question.videoUrl || '',
	imageUrl: question.imageUrl || '',
	orgId: '',
	isActive: true,
	audio: question.audio === true,
	video: question.video === true,
	isAiGenerated: false,
	matchingPairs: question.matchingPairs || [],
	quizMatchingOptions: question.quizMatchingOptions || [],
	blankValuePairs: question.blankValuePairs || [],
	quizBlankValueOptions: question.quizBlankValueOptions || [],
	translatePairs: [],
	createdAt: '',
	updatedAt: '',
	clonedFromId: '',
	clonedFromQuestion: '',
	usedInLessons: [],
	createdBy: '',
	updatedBy: '',
	createdByName: '',
	updatedByName: '',
	createdByImageUrl: '',
	updatedByImageUrl: '',
	createdByRole: '',
	updatedByRole: '',
});

const TakeTestPage = ({ mode }: { mode: Mode }) => {
	const { slug, courseId, userCourseId, testId } = useParams();
	const navigate = useNavigate();
	const { isSmallScreen, isRotatedMedium } = useContext(MediaQueryContext);
	const isMobileSize = isSmallScreen || isRotatedMedium;
	const [title, setTitle] = useState('');
	const [courseTitle, setCourseTitle] = useState('');
	const [instructions, setInstructions] = useState('');
	const [videoUrl, setVideoUrl] = useState('');
	const [materials, setMaterials] = useState<{ name: string; documentUrl: string }[]>([]);
	const [testSlug, setTestSlug] = useState(slug || '');
	const [questions, setQuestions] = useState<QuestionInterface[]>([]);
	const [userAnswers, setUserAnswers] = useState<UserQuestionData[]>([]);
	const [userQuizAnswers, setUserQuizAnswers] = useState<QuizQuestionAnswer[]>([]);
	const [isQuizInProgress, setIsQuizInProgress] = useState(false);
	const [started, setStarted] = useState(false);
	const [showInstructions, setShowInstructions] = useState(false);
	const [mapOpen, setMapOpen] = useState(false);
	const [participantFields, setParticipantFields] = useState<TestParticipantField[]>(defaultParticipantFields());
	const [fieldValues, setFieldValues] = useState<ParticipantFieldValues>({});
	const [existingToken, setExistingToken] = useState('');
	const [alreadySubmitted, setAlreadySubmitted] = useState(false);
	const [error, setError] = useState('');
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		const load = async () => {
			try {
				if (mode === 'public' && slug) {
					const response = await testService.publicTest(slug);
					const data = response.data.data;
					setTitle(data.title);
					setCourseTitle(data.courseTitle || '');
					setInstructions(data.text || '');
					setVideoUrl(data.videoUrl || '');
					setMaterials(data.documents || []);
					setQuestions((data.questions || []).map(toQuizQuestion));
					setParticipantFields(data.participantFields?.length ? data.participantFields : defaultParticipantFields());
					setTestSlug(data.slug);
					const saved = window.localStorage.getItem(storedTokenKey(data.slug));
					if (saved) {
						setAlreadySubmitted(true);
						try {
							const result = await testService.result(saved);
							if (result.data.data.status === 'released') setExistingToken(saved);
						} catch {
							// The result stays closed until the instructor submits the grade.
						}
					}
				}
				if (mode === 'course' && courseId && userCourseId && testId) {
					const response = await testService.courseTest(courseId, userCourseId, testId);
					const data = response.data.data;
					setTitle(data.title);
					setCourseTitle(data.courseTitle || '');
					setInstructions(data.text || '');
					setVideoUrl(data.videoUrl || '');
					setMaterials(data.documents || []);
					setQuestions((data.questions || []).map(toQuizQuestion));
					setParticipantFields(data.participantFields?.length ? data.participantFields : defaultParticipantFields());
					setTestSlug(data.slug);
					if (data.submission?.resultToken) {
						setAlreadySubmitted(true);
						if (data.submission.resultsReleased) setExistingToken(data.submission.resultToken);
					}
				}
			} catch (loadError) {
				setError(testErrorMessage(loadError, 'This test could not be opened.'));
			} finally {
				setLoading(false);
			}
		};
		void load();
	}, [mode, slug, courseId, userCourseId, testId]);

	const submitTest = async (answers: QuizQuestionAnswer[]) => {
		const drafts = answers.map((answer) => ({
			questionId: answer.questionId,
			userAnswer: answer.userAnswer,
			userMatchingPairAnswers: answer.userMatchingPairAnswers,
			userBlankValuePairAnswers: answer.userBlankValuePairAnswers,
			audioRecordUrl: answer.audioRecordUrl,
			videoRecordUrl: answer.videoRecordUrl,
		}));
		const askedFields = mode === 'course' ? participantFields.filter((field) => !field.identity) : participantFields;
		const participantResponses = askedFields.map((field) => ({ fieldId: field.fieldId, value: fieldValues[field.fieldId] ?? (field.type === 'checkbox' ? [] : '') }));
		const nameField = participantFields.find((field) => field.identity === 'name');
		const emailField = participantFields.find((field) => field.identity === 'email');
		const response =
			mode === 'public'
				? await testService.submitPublic(testSlug, {
						participantName: String(fieldValues[nameField?.fieldId || ''] || ''),
						participantEmail: String(fieldValues[emailField?.fieldId || ''] || ''),
						participantResponses,
						answers: drafts,
					})
				: await testService.submitCourse(courseId || '', userCourseId || '', testId || '', drafts, participantResponses);
		const token = response.data.data.resultToken;
		const resultSlug = response.data.data.slug || testSlug;
		window.localStorage.setItem(storedTokenKey(resultSlug), token);
		setStarted(false);
		setIsQuizInProgress(false);
		setShowInstructions(false);
		setAlreadySubmitted(true);
	};

	const goBack = () => {
		if (started) {
			setStarted(false);
			setIsQuizInProgress(false);
			setShowInstructions(true);
			window.scrollTo({ top: 0, behavior: 'smooth' });
			return;
		}
		if (mode === 'course' && courseId && userCourseId) {
			navigate(`/course/${courseId}/userCourseId/${userCourseId}`);
		}
	};

	const openInstructions = () => {
		setShowInstructions(true);
		window.scrollTo({ top: 0, behavior: 'smooth' });
	};

	const openQuestions = () => {
		setShowInstructions(false);
		setStarted(true);
		setIsQuizInProgress(true);
		window.scrollTo({ top: 0, behavior: 'smooth' });
	};

	return (
		<Box
			sx={{
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
				justifyContent: started ? 'flex-start' : 'center',
				background: started
					? theme.bgColor?.secondary
					: 'radial-gradient(circle at 12% 18%, rgba(20, 184, 166, 0.16) 0%, transparent 42%), radial-gradient(circle at 88% 82%, rgba(1, 67, 90, 0.14) 0%, transparent 46%), linear-gradient(180deg, #f7fbfc 0%, #eef6f8 100%)',
				minHeight: '100vh',
				py: started ? 0 : 4,
				pb: 4,
			}}>
			{(started || (mode === 'course' && !showInstructions)) && (
				<Box
					sx={{
						display: 'flex',
						alignItems: 'center',
						position: 'fixed',
						top: 0,
						width: '100%',
						backgroundColor: theme.bgColor?.secondary,
						zIndex: 3,
						height: isMobileSize ? '2.5rem' : '3rem',
						px: 1,
					}}>
					<Button
						variant='text'
						startIcon={<KeyboardBackspaceOutlined fontSize='small' />}
						onClick={goBack}
						sx={{
							textTransform: 'none',
							color: theme.textColor?.primary,
							fontFamily: theme.fontFamily?.main,
							fontSize: isMobileSize ? '0.7rem' : '0.8rem',
							':hover': { backgroundColor: 'transparent', textDecoration: 'underline' },
						}}>
						{started ? (isMobileSize ? '' : 'Instructions') : 'Course'}
					</Button>
				</Box>
			)}

			<Box
				sx={{
					width: started ? (isMobileSize ? '90%' : '60%') : isMobileSize ? '92%' : 'min(520px, 92%)',
					mt: started || (mode === 'course' && !showInstructions) ? (isMobileSize ? '3.25rem' : '3.75rem') : 0,
					minHeight: started ? '70vh' : 'auto',
				}}>
				{loading && <Typography sx={{ textAlign: 'center', mt: 6 }}>Loading test...</Typography>}
				{error && <Alert severity='error'>{error}</Alert>}
				{!loading && !error && !started && !showInstructions && (
					<Box
						sx={{
							display: 'flex',
							flexDirection: 'column',
							alignItems: 'center',
							textAlign: 'center',
							gap: 2,
							px: isMobileSize ? 2.5 : 4.5,
							py: isMobileSize ? 3.5 : 4.5,
							borderRadius: '24px',
							backgroundColor: 'rgba(255, 255, 255, 0.92)',
							border: '1px solid rgba(255, 255, 255, 0.8)',
							boxShadow: '0 24px 60px rgba(1, 67, 90, 0.12)',
							backdropFilter: 'blur(8px)',
						}}>
						<Box component='img' src={logo} alt='Aden Academy' sx={{ height: isMobileSize ? 64 : 84, width: 'auto' }} />
						{courseTitle && (
							<Typography sx={{ fontWeight: 600, color: '#0f766e', letterSpacing: '0.04em', fontSize: isMobileSize ? '0.85rem' : '0.95rem' }}>
								{courseTitle}
							</Typography>
						)}
						<Typography
							variant='h5'
							sx={{
								fontWeight: 700,
								color: '#01435A',
								fontSize: isMobileSize ? '1.35rem' : '1.7rem',
								lineHeight: 1.25,
							}}>
							{title}
						</Typography>
						<Box sx={{ width: 48, height: 4, borderRadius: 99, background: 'linear-gradient(90deg, #14B8A6, #01435A)' }} />
						{alreadySubmitted && (
							<Alert severity='info' sx={{ textAlign: 'left' }}>
								This test has already been submitted. The result will appear after your instructor grades it.
								{existingToken && (
									<>
										{' '}
										<RouterLink to={`/test/${testSlug}/r/${existingToken}`}>See Result</RouterLink>
									</>
								)}
							</Alert>
						)}
						{!alreadySubmitted && mode === 'public' && (
							<Box
								component='form'
								onSubmit={(event: FormEvent) => {
									event.preventDefault();
									openInstructions();
								}}
								sx={{ display: 'grid', gap: 2, width: '100%', textAlign: 'left', mt: 1 }}>
								<TestParticipantFields
									fields={participantFields}
									values={fieldValues}
									onChange={(fieldId, value) => setFieldValues((current) => ({ ...current, [fieldId]: value }))}
								/>
								<CustomSubmitButton
									type='submit'
									fullWidth
									disabled={!participantFieldsReady(participantFields, fieldValues)}
									sx={{ height: '2.75rem', fontSize: '0.95rem', borderRadius: '12px', mt: 0.5, width: '100%' }}>
									Start Test
								</CustomSubmitButton>
							</Box>
						)}
						{!alreadySubmitted && mode === 'course' && (
							<Box sx={{ display: 'grid', gap: 2, width: '100%' }}>
								{participantFields.some((field) => !field.identity) && (
									<TestParticipantFields
										fields={participantFields.filter((field) => !field.identity)}
										values={fieldValues}
										onChange={(fieldId, value) => setFieldValues((current) => ({ ...current, [fieldId]: value }))}
									/>
								)}
								<CustomSubmitButton
									type='button'
									fullWidth
									disabled={!participantFieldsReady(participantFields.filter((field) => !field.identity), fieldValues)}
									sx={{ height: '2.75rem', fontSize: '0.95rem', borderRadius: '12px', mt: 0.5, width: '100%' }}
									onClick={openInstructions}>
									Start Test
								</CustomSubmitButton>
							</Box>
						)}
					</Box>
				)}
				{!loading && !error && showInstructions && !started && (
					<Box
						sx={{
							display: 'flex',
							flexDirection: 'column',
							alignItems: 'center',
							textAlign: 'center',
							gap: 2,
							px: isMobileSize ? 2.5 : 4.5,
							py: isMobileSize ? 3.5 : 4.5,
							borderRadius: '24px',
							backgroundColor: 'rgba(255, 255, 255, 0.92)',
							border: '1px solid rgba(255, 255, 255, 0.8)',
							boxShadow: '0 24px 60px rgba(1, 67, 90, 0.12)',
						}}>
						<Typography sx={{ fontWeight: 700, color: '#01435A', fontSize: isMobileSize ? '1.2rem' : '1.45rem' }}>{title}</Typography>
						<Typography sx={{ fontWeight: 600, color: '#0f766e' }}>Instructions</Typography>
						{videoUrl && (
							<Box sx={{ width: '100%', aspectRatio: '16 / 9' }}>
								<UniversalVideoPlayer url={videoUrl} width='100%' height='100%' controls />
							</Box>
						)}
						{instructions ? (
							<Box
								sx={{ width: '100%', textAlign: 'left', lineHeight: 1.7, '& img': { maxWidth: '100%' } }}
								dangerouslySetInnerHTML={{ __html: sanitizeHtml(instructions) }}
							/>
						) : (
							<Typography sx={{ color: 'text.secondary', fontSize: '0.9rem' }}>Go to the questions when you are ready.</Typography>
						)}
						{materials.length > 0 && (
							<Box sx={{ textAlign: 'left', width: '100%' }}>
								<Typography sx={{ fontWeight: 700, mb: 0.5 }}>Materials</Typography>
								{materials.map((material) => (
									<Link key={material.documentUrl} href={material.documentUrl} target='_blank' rel='noopener noreferrer' sx={{ display: 'block' }}>
										{material.name}
									</Link>
								))}
							</Box>
						)}
						<CustomSubmitButton
							type='button'
							fullWidth
							sx={{ height: '2.75rem', fontSize: '0.95rem', borderRadius: '12px', mt: 0.5, width: '100%' }}
							onClick={openQuestions}>
							Go to questions
						</CustomSubmitButton>
					</Box>
				)}
				{started && (
					<Questions
						questions={questions}
						lessonType={LessonType.QUIZ}
						lessonName={title}
						userAnswers={userAnswers}
						setUserAnswers={setUserAnswers}
						setIsQuizInProgress={setIsQuizInProgress}
						userQuizAnswers={userQuizAnswers}
						setUserQuizAnswers={setUserQuizAnswers}
						onExternalQuizSubmit={submitTest}
					/>
				)}
			</Box>
			{started && isQuizInProgress && (
				<>
					<Box sx={{ position: 'fixed', top: '90vh', right: isMobileSize ? '0.5rem' : '2rem', zIndex: 10 }}>
						<Tooltip title='Questions Map' placement='left' arrow>
							<IconButton onClick={() => setMapOpen((open) => !open)}>
								<NotListedLocation fontSize={isMobileSize ? 'medium' : 'large'} sx={{ color: '#00BFFF' }} />
							</IconButton>
						</Tooltip>
					</Box>
					<QuizQuestionsMap questions={questions} userQuizAnswers={userQuizAnswers} isOpen={mapOpen} setIsOpen={setMapOpen} />
				</>
			)}
		</Box>
	);
};

export default TakeTestPage;
