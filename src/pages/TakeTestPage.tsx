import { FormEvent, useContext, useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import { Alert, Box, Button, IconButton, Link, Tooltip, Typography } from '@mui/material';
import { KeyboardBackspaceOutlined, NotListedLocation } from '@mui/icons-material';
import CustomTextField from '../components/forms/customFields/CustomTextField';
import CustomSubmitButton from '../components/forms/customButtons/CustomSubmitButton';
import Questions from '../components/userCourses/Questions';
import QuizQuestionsMap from '../components/userCourses/QuizQuestionsMap';
import { QuestionInterface } from '../interfaces/question';
import { LearnerTestQuestion } from '../interfaces/test';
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
	const [mapOpen, setMapOpen] = useState(false);
	const [name, setName] = useState('');
	const [email, setEmail] = useState('');
	const [existingToken, setExistingToken] = useState('');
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
					setTestSlug(data.slug);
					const saved = window.localStorage.getItem(storedTokenKey(data.slug));
					if (saved) setExistingToken(saved);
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
					setTestSlug(data.slug);
					if (data.submission?.resultToken) setExistingToken(data.submission.resultToken);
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
		const response =
			mode === 'public'
				? await testService.submitPublic(testSlug, { participantName: name, participantEmail: email, answers: drafts })
				: await testService.submitCourse(courseId || '', userCourseId || '', testId || '', drafts);
		const token = response.data.data.resultToken;
		const resultSlug = response.data.data.slug || testSlug;
		window.localStorage.setItem(storedTokenKey(resultSlug), token);
		navigate(`/test/${resultSlug}/r/${token}`);
	};

	const goBack = () => {
		if (started) {
			setStarted(false);
			window.scrollTo({ top: 0, behavior: 'smooth' });
			return;
		}
		if (mode === 'course' && courseId && userCourseId) {
			navigate(`/course/${courseId}/userCourseId/${userCourseId}`);
		}
	};

	return (
		<Box
			sx={{
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
				backgroundColor: theme.bgColor?.secondary,
				minHeight: '100vh',
				pb: 4,
			}}>
			{(started || mode === 'course') && (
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
					width: isMobileSize ? '90%' : '60%',
					mt: started || mode === 'course' ? (isMobileSize ? '3.25rem' : '3.75rem') : 0,
					minHeight: '70vh',
				}}>
				{loading && <Typography>Loading test...</Typography>}
				{error && <Alert severity='error'>{error}</Alert>}
				{!loading && !error && !started && (
					<Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 2, mt: 4 }}>
						<Box component='img' src={logo} alt='Aden Academy' sx={{ height: isMobileSize ? 72 : 96, width: 'auto' }} />
						{courseTitle && (
							<Typography variant='h6' sx={{ fontWeight: 600 }}>
								{courseTitle}
							</Typography>
						)}
						<Typography variant='h5'>{title}</Typography>
						{videoUrl && (
							<Box sx={{ width: '100%', maxWidth: 720, aspectRatio: '16 / 9' }}>
								<UniversalVideoPlayer url={videoUrl} width='100%' height='100%' controls />
							</Box>
						)}
						{instructions && (
							<Box
								sx={{ maxWidth: 720, textAlign: 'left', lineHeight: 1.7, '& img': { maxWidth: '100%' } }}
								dangerouslySetInnerHTML={{ __html: sanitizeHtml(instructions) }}
							/>
						)}
						{materials.length > 0 && (
							<Box sx={{ textAlign: 'left', width: '100%', maxWidth: 720 }}>
								<Typography sx={{ fontWeight: 700, mb: 0.5 }}>Materials</Typography>
								{materials.map((material) => (
									<Link key={material.documentUrl} href={material.documentUrl} target='_blank' rel='noopener noreferrer' sx={{ display: 'block' }}>
										{material.name}
									</Link>
								))}
							</Box>
						)}
						{existingToken && (
							<Alert severity='info' sx={{ textAlign: 'left' }}>
								This test has already been submitted.{' '}
								<RouterLink to={`/test/${testSlug}/r/${existingToken}`}>Open your result</RouterLink>
							</Alert>
						)}
						{!existingToken && mode === 'public' && (
							<Box
								component='form'
								onSubmit={(event: FormEvent) => {
									event.preventDefault();
									setStarted(true);
									setIsQuizInProgress(true);
								}}
								sx={{ display: 'grid', gap: 2, width: 'min(420px, 100%)', textAlign: 'left' }}>
								<CustomTextField label='Name' value={name} onChange={(event) => setName(event.target.value)} fullWidth />
								<CustomTextField label='Email' type='email' value={email} onChange={(event) => setEmail(event.target.value)} fullWidth />
								<CustomSubmitButton type='submit' disabled={name.trim().length < 2 || !email.includes('@')}>
									Start Test
								</CustomSubmitButton>
							</Box>
						)}
						{!existingToken && mode === 'course' && (
							<CustomSubmitButton
								type='button'
								onClick={() => {
									setStarted(true);
									setIsQuizInProgress(true);
								}}>
								Start Test
							</CustomSubmitButton>
						)}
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
