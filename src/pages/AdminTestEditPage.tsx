import { FormEvent, useContext, useEffect, useRef, useState } from 'react';
import { useBlocker, useNavigate, useParams } from 'react-router-dom';
import { Alert, Box, Button, DialogContent, FormControlLabel, IconButton, Link, Paper, Snackbar, Switch, Tooltip, Typography } from '@mui/material';
import { LoadingButton } from '@mui/lab';
import { Add, Delete, DragIndicator, Edit, FileCopy, InfoOutlined, KeyboardBackspaceOutlined } from '@mui/icons-material';
import { Reorder } from 'framer-motion';
import axios from '@utils/axiosInstance';
import DashboardPagesLayout from '../components/layouts/dashboardLayout/DashboardPagesLayout';
import CustomTextField from '../components/forms/customFields/CustomTextField';
import CustomSubmitButton from '../components/forms/customButtons/CustomSubmitButton';
import CustomCancelButton from '../components/forms/customButtons/CustomCancelButton';
import CustomDialog from '../components/layouts/dialog/CustomDialog';
import CustomDialogActions from '../components/layouts/dialog/CustomDialogActions';
import CustomInfoMessageAlignedLeft from '../components/layouts/infoMessage/CustomInfoMessageAlignedLeft';
import NoContentBoxAdmin from '../components/layouts/noContentBox/NoContentBoxAdmin';
import TinyMceEditor from '../components/richTextEditor/TinyMceEditor';
import HandleVideoUploadURL from '../components/forms/uploadImageVideoDocument/HandleVideoUploadURL';
import VideoThumbnail from '../components/forms/uploadImageVideoDocument/VideoThumbnail';
import HandleDocUploadURL from '../components/forms/uploadImageVideoDocument/HandleDocUploadURL';
import DocumentsListEditBox from '../components/adminDocuments/DocumentsListEditBox';
import AddNewQuestionDialog from '../components/adminSingleLesson/AddNewQuestionDialog';
import QuestionsBoxNonEdit from '../components/adminSingleLesson/QuestionsBoxNonEdit';
import QuestionDialogContentNonEdit from '../components/adminSingleLesson/QuestionDialogContentNonEdit';
import FieldEditorDialog from '../components/feedbackForms/FieldEditorDialog';
import CreateQuestionDialog from '../components/forms/newQuestion/CreateQuestionDialog';
import AdminLessonEditPageEditQuestionDialog from '../components/forms/editQuestion/AdminLessonEditPageEditQuestionDialog';
import { OrganisationContext } from '../contexts/OrganisationContextProvider';
import { QuestionsContext } from '../contexts/QuestionsContextProvider';
import { DocumentsContext } from '../contexts/DocumentsContextProvider';
import { MediaQueryContext } from '../contexts/MediaQueryContextProvider';
import { useAuth } from '../hooks/useAuth';
import useNewQuestion from '../hooks/useNewQuestion';
import { Lesson } from '../interfaces/lessons';
import { QuestionInterface } from '../interfaces/question';
import { Document } from '../interfaces/document';
import { LessonType, QuestionType } from '../interfaces/enums';
import { QuestionUpdateTrack, DocumentUpdateTrack } from './AdminLessonEditPage';
import { CourseTestRecord, defaultParticipantFields, TestParticipantField } from '../interfaces/test';
import { FeedbackFormField } from '../interfaces/feedbackForm';
import { testErrorMessage, testService } from '../services/testService';
import { stripHtml } from '../utils/stripHtml';
import { sanitizeHtml } from '../utils/sanitizeHtml';
import { truncateText, decodeHtmlEntities } from '../utils/utilText';
import { generateUniqueId } from '../utils/uniqueIdGenerator';
import { useStickyPaper } from '../hooks/useStickyPaper';
import { validateVideoUrl } from '../utils/urlValidation';
import { calculateQuizTotalScore } from '../utils/calculateQuizTotalScore';
import theme from '../themes';

const emptyPrices = () => [
	{ currency: 'gbp', amount: '0' },
	{ currency: 'usd', amount: '0' },
	{ currency: 'try', amount: '0' },
	{ currency: 'eur', amount: '0' },
];

const blankDocument = (partial: Partial<Document> & Pick<Document, '_id' | 'name' | 'documentUrl'>): Document => ({
	orgId: '',
	userId: '',
	imageUrl: '',
	prices: emptyPrices(),
	description: '',
	createdAt: '',
	updatedAt: '',
	clonedFromId: '',
	clonedFromTitle: '',
	usedInLessons: [],
	usedInCourses: [],
	samplePageImageUrls: [],
	isOnLandingPage: false,
	isArchived: false,
	createdBy: '',
	updatedBy: '',
	createdByName: '',
	updatedByName: '',
	createdByImageUrl: '',
	updatedByImageUrl: '',
	createdByRole: '',
	updatedByRole: '',
	pageCount: 0,
	...partial,
});

const emptyLesson = (): Lesson => ({
	_id: '',
	title: '',
	type: LessonType.QUIZ,
	isGraded: true,
	imageUrl: '',
	videoUrl: '',
	isActive: false,
	createdAt: '',
	updatedAt: '',
	text: '',
	orgId: '',
	questionIds: [],
	questions: [],
	documentIds: [],
	documents: [],
	clonedFromId: '',
	clonedFromTitle: '',
	usedInCourses: [],
	createdBy: '',
	updatedBy: '',
	publishedAt: '',
	createdByName: '',
	updatedByName: '',
	createdByImageUrl: '',
	updatedByImageUrl: '',
	createdByRole: '',
	updatedByRole: '',
	questionScores: {},
	lessonIconKey: 'none',
});

const toQuestion = (question: NonNullable<CourseTestRecord['questions']>[number] & Record<string, unknown>): QuestionInterface =>
	({
		_id: String(question._id),
		questionType: String(question.questionType || question.questionTypeName || ''),
		question: String(question.question || ''),
		options: (question.options as string[]) || [],
		correctAnswer: String(question.correctAnswer || ''),
		videoUrl: String(question.videoUrl || ''),
		imageUrl: String(question.imageUrl || ''),
		orgId: String(question.orgId || ''),
		isActive: question.isActive !== false,
		audio: question.audio === true,
		video: question.video === true,
		isAiGenerated: question.isAiGenerated === true,
		matchingPairs: (question.matchingPairs as QuestionInterface['matchingPairs']) || [],
		blankValuePairs: (question.blankValuePairs as QuestionInterface['blankValuePairs']) || [],
		translatePairs: (question.translatePairs as QuestionInterface['translatePairs']) || [],
		createdAt: String(question.createdAt || ''),
		updatedAt: String(question.updatedAt || ''),
		clonedFromId: String(question.clonedFromId || ''),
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
	}) as QuestionInterface;

const defaultScoreFor = (question: QuestionInterface, typeName = question.questionType) => {
	if (typeName === QuestionType.FITB_TYPING || typeName === QuestionType.FITB_DRAG_DROP) {
		return { perBlank: 1, total: question.blankValuePairs?.length || 0 };
	}
	if (typeName === QuestionType.MATCHING) return { perMatch: 1, total: question.matchingPairs?.length || 0 };
	return 1;
};

type TestSnapshot = {
	lesson: Lesson;
	editorContent: string;
	description: string;
	isPublished: boolean;
	allowOthers: boolean;
	participantFields: TestParticipantField[];
	questionTracks: QuestionUpdateTrack[];
	documentTracks: DocumentUpdateTrack[];
};

const withDefaultScores = (lesson: Lesson, resolveType?: (question: QuestionInterface) => string): Lesson => {
	const scores = { ...(lesson.questionScores || {}) };
	let changed = false;
	for (const question of lesson.questions || []) {
		if (!question?._id || scores[question._id] !== undefined) continue;
		scores[question._id] = defaultScoreFor(question, resolveType?.(question) || question.questionType);
		changed = true;
	}
	return changed ? { ...lesson, questionScores: scores } : lesson;
};

const AdminTestEditPage = () => {
	const { testId } = useParams();
	const navigate = useNavigate();
	const baseUrl = import.meta.env.VITE_SERVER_BASE_URL;
	const { orgId } = useContext(OrganisationContext);
	const { questionTypes, fetchQuestionTypeName, addNewQuestion, updateQuestion } = useContext(QuestionsContext);
	const { addNewDocument, updateDocument } = useContext(DocumentsContext);
	const { isSmallScreen, isRotatedMedium } = useContext(MediaQueryContext);
	const isMobileSize = isSmallScreen || isRotatedMedium;
	const { isSticky, paperRef } = useStickyPaper(isMobileSize);
	const { user, isInstructor, hasAdminAccess } = useAuth();
	const basePath = isInstructor ? '/instructor' : '/admin';
	const {
		options,
		setOptions,
		correctAnswerIndex,
		setCorrectAnswerIndex,
		correctAnswer,
		setCorrectAnswer,
		isDuplicateOption,
		setIsDuplicateOption,
		setIsMinimumOptions,
		isMinimumOptions,
		addOption,
		removeOption,
		handleCorrectAnswerChange,
		handleOptionChange,
	} = useNewQuestion();

	const [lesson, setLesson] = useState<Lesson>(emptyLesson());
	const [editorContent, setEditorContent] = useState('');
	const [description, setDescription] = useState('');
	const [isPublished, setIsPublished] = useState(false);
	const [allowOthers, setAllowOthers] = useState(false);
	const [slug, setSlug] = useState('');
	const [canEdit, setCanEdit] = useState(false);
	const [canGrade, setCanGrade] = useState(false);
	const [loaded, setLoaded] = useState(false);
	const [dirty, setDirty] = useState(false);
	const [saving, setSaving] = useState(false);
	const [isEditMode, setIsEditMode] = useState(false);
	const [titleError, setTitleError] = useState(false);
	const [titleMissingOpen, setTitleMissingOpen] = useState(false);
	const [error, setError] = useState('');
	const [previewQuestion, setPreviewQuestion] = useState<QuestionInterface | null>(null);
	const [previewOpen, setPreviewOpen] = useState(false);
	const [allowNavigation, setAllowNavigation] = useState(false);
	const [nextLocation, setNextLocation] = useState<string | null>(null);
	const [leaveOpen, setLeaveOpen] = useState(false);
	const [isPopStateNavigation, setIsPopStateNavigation] = useState(false);
	const snapshotRef = useRef<TestSnapshot | null>(null);
	const ignoreEditorChangeRef = useRef(true);
	const [addOpen, setAddOpen] = useState(false);
	const [createOpen, setCreateOpen] = useState(false);
	const [questionType, setQuestionType] = useState('');
	const [editOpen, setEditOpen] = useState<boolean[]>([]);
	const [cloneOpen, setCloneOpen] = useState<boolean[]>([]);
	const [questionTracks, setQuestionTracks] = useState<QuestionUpdateTrack[]>([]);
	const [documentTracks, setDocumentTracks] = useState<DocumentUpdateTrack[]>([]);
	const [enterVideoUrl, setEnterVideoUrl] = useState(true);
	const [enterDocUrl, setEnterDocUrl] = useState(true);
	const [addDocOpen, setAddDocOpen] = useState(false);
	const [docRenameOpen, setDocRenameOpen] = useState<boolean[]>([]);
	const [participantFields, setParticipantFields] = useState<TestParticipantField[]>(defaultParticipantFields());
	const [fieldEditorOpen, setFieldEditorOpen] = useState(false);
	const [fieldToEdit, setFieldToEdit] = useState<TestParticipantField | null>(null);

	const sectionSx = {
		backgroundColor: theme.bgColor?.common,
		borderRadius: '0.75rem',
		padding: isMobileSize ? '1rem' : '1.25rem',
		border: `1px solid ${theme.palette.divider}`,
		boxShadow: '0 10px 30px rgba(15, 23, 42, 0.08)',
	};

	const setLessonState: React.Dispatch<React.SetStateAction<Lesson>> = (update) => {
		setLesson((prev) => withDefaultScores(typeof update === 'function' ? update(prev) : update, fetchQuestionTypeName));
		setDirty(true);
	};

	const applyLoaded = (record: CourseTestRecord) => {
		const questions = (record.questions || []).map((question) => toQuestion(question as NonNullable<CourseTestRecord['questions']>[number] & Record<string, unknown>));
		const documents = (record.documents || []).map((document) =>
			blankDocument({
				_id: document._id,
				name: document.name,
				documentUrl: document.documentUrl,
				orgId: document.orgId || '',
				userId: document.userId || '',
			})
		);
		const next = withDefaultScores({
			...emptyLesson(),
			_id: record._id,
			title: record.title,
			orgId: record.orgId,
			videoUrl: record.videoUrl || '',
			text: record.text || '',
			questions,
			questionIds: questions.map((question) => question._id),
			questionScores: (record.questionScores || {}) as Lesson['questionScores'],
			documents,
			documentIds: documents.map((document) => document._id),
			isActive: record.isPublished,
		});
		setLesson(next);
		setEditorContent(record.text || '');
		setDescription(record.description || '');
		setIsPublished(record.isPublished);
		setAllowOthers(record.allowOtherInstructorsToGrade);
		const loadedFields = record.participantFields?.length ? record.participantFields : defaultParticipantFields();
		setParticipantFields(loadedFields);
		setSlug(record.slug);
		setCanEdit(record.canEdit === true);
		setCanGrade(record.canGrade === true);
		const questionTracksNext = questions.map((question) => ({ questionId: question._id, isUpdated: false }));
		const documentTracksNext = documents.map((document) => ({ documentId: document._id, isUpdated: false }));
		setQuestionTracks(questionTracksNext);
		setDocumentTracks(documentTracksNext);
		snapshotRef.current = {
			lesson: JSON.parse(JSON.stringify(next)) as Lesson,
			editorContent: record.text || '',
			description: record.description || '',
			isPublished: record.isPublished,
			allowOthers: record.allowOtherInstructorsToGrade,
			participantFields: loadedFields,
			questionTracks: questionTracksNext,
			documentTracks: documentTracksNext,
		};
		setDirty(false);
		setTitleError(false);
		setLoaded(true);
	};

	useEffect(() => {
		if (!isEditMode) return;
		ignoreEditorChangeRef.current = true;
		const timer = window.setTimeout(() => {
			ignoreEditorChangeRef.current = false;
		}, 1000);
		return () => window.clearTimeout(timer);
	}, [isEditMode, lesson._id]);

	useEffect(() => {
		if (!testId) return;
		void testService
			.get(testId)
			.then((response) => {
				applyLoaded(response.data.data);
				setIsEditMode(response.data.data.canEdit === true);
			})
			.catch((loadError) => setError(testErrorMessage(loadError, 'This test could not be opened.')));
	}, [testId]);

	useEffect(() => {
		const handlePopState = () => setIsPopStateNavigation(true);
		window.addEventListener('popstate', handlePopState);
		return () => window.removeEventListener('popstate', handlePopState);
	}, []);

	useEffect(() => {
		const handleBeforeUnload = (event: BeforeUnloadEvent) => {
			if (!dirty) return;
			event.preventDefault();
			event.returnValue = '';
		};
		window.addEventListener('beforeunload', handleBeforeUnload);
		return () => window.removeEventListener('beforeunload', handleBeforeUnload);
	}, [dirty]);

	useBlocker((tx) => {
		if (allowNavigation || isPopStateNavigation) return false;
		if (dirty) {
			setLeaveOpen(true);
			setNextLocation(tx.nextLocation.pathname);
			return true;
		}
		return false;
	});

	useEffect(() => {
		if (allowNavigation && nextLocation) {
			navigate(nextLocation);
			setAllowNavigation(false);
			setNextLocation(null);
		}
		if (isPopStateNavigation) setIsPopStateNavigation(false);
	}, [allowNavigation, nextLocation, navigate, isPopStateNavigation]);

	const totalScore = calculateQuizTotalScore({ lesson, fetchQuestionTypeName });
	const questions = (lesson.questions || []).filter(Boolean);

	const cancelEdits = () => {
		const saved = snapshotRef.current;
		if (saved) {
			setLesson(saved.lesson);
			setEditorContent(saved.editorContent);
			setDescription(saved.description);
			setIsPublished(saved.isPublished);
			setAllowOthers(saved.allowOthers);
			setParticipantFields(saved.participantFields);
			setQuestionTracks(saved.questionTracks.map((item) => ({ ...item, isUpdated: false })));
			setDocumentTracks(saved.documentTracks.map((item) => ({ ...item, isUpdated: false })));
		}
		setDirty(false);
		setError('');
		setTitleError(false);
		setEnterVideoUrl(true);
		setEnterDocUrl(true);
		setIsEditMode(false);
	};

	const togglePublished = async () => {
		if (!testId || !canEdit || saving) return;
		if (!isPublished && questions.length === 0) {
			setError('Add at least one question before publishing.');
			return;
		}
		setSaving(true);
		setError('');
		try {
			const response = await testService.update(testId, { isPublished: !isPublished });
			applyLoaded(response.data.data);
		} catch (publishError) {
			setError(testErrorMessage(publishError, 'The test could not be updated.'));
		} finally {
			setSaving(false);
		}
	};

	const save = async (event?: FormEvent) => {
		event?.preventDefault();
		window.scrollTo({ top: 0, behavior: 'smooth' });
		if (!testId || !canEdit) return;
		if (lesson.title.trim().length < 2) {
			setTitleError(true);
			setTitleMissingOpen(true);
			return;
		}
		setTitleError(false);
		if (stripHtml(editorContent).length > 15000) {
			setError('Instructions are longer than 15,000 characters.');
			return;
		}
		if (!dirty) {
			setIsEditMode(false);
			return;
		}
		if (lesson.videoUrl?.trim()) {
			const videoCheck = await validateVideoUrl(lesson.videoUrl.trim());
			if (!videoCheck.isValid) {
				setError(videoCheck.error || 'Enter a valid video URL.');
				return;
			}
		}
		setSaving(true);
		setError('');
		try {
			const questionPath = `${baseUrl}/questions${isInstructor ? '/instructor' : ''}`;
			const documentPath = `${baseUrl}/documents${isInstructor ? '/instructor' : ''}`;
			const savedDocuments: Document[] = [];
			for (const document of lesson.documents || []) {
				if (!document?._id) continue;
				if (String(document._id).includes('temp_doc_id')) {
					const response = await axios.post(documentPath, {
						name: document.name.trim(),
						orgId,
						userId: user?._id,
						documentUrl: document.documentUrl,
					});
					const created = { ...document, _id: response.data._id, createdAt: response.data.createdAt, updatedAt: response.data.updatedAt };
					addNewDocument(created);
					savedDocuments.push(created);
				} else {
					const track = documentTracks.find((item) => item.documentId === document._id);
					if (track?.isUpdated) {
						await axios.patch(`${documentPath}/${document._id}`, { name: document.name.trim() });
						updateDocument({ ...document, name: document.name.trim() });
					}
					savedDocuments.push(document);
				}
			}

			const idMap: Record<string, string> = {};
			const savedQuestions: QuestionInterface[] = [];
			for (const question of questions) {
				if (String(question._id).includes('temp_question_id')) {
					const questionTypeId = questionTypes?.find((type) => type.name === question.questionType || type._id === question.questionType)?._id;
					if (!questionTypeId) throw new Error('A question type could not be saved.');
					const response = await axios.post(questionPath, {
						orgId,
						question: question.question.trim(),
						options: question.options,
						correctAnswer: question.correctAnswer,
						videoUrl: question.videoUrl,
						imageUrl: question.imageUrl,
						questionType: questionTypeId,
						audio: question.audio,
						video: question.video,
						isAiGenerated: question.isAiGenerated,
						matchingPairs: question.matchingPairs,
						blankValuePairs: question.blankValuePairs,
						translatePairs: question.translatePairs,
						isActive: true,
						...(question.clonedFromId && /^[a-f0-9]{24}$/i.test(question.clonedFromId) ? { clonedFromId: question.clonedFromId } : {}),
					});
					const created = { ...question, _id: response.data._id, questionType: questionTypeId };
					addNewQuestion(created);
					idMap[question._id] = created._id;
					savedQuestions.push(created);
				} else {
					const track = questionTracks.find((item) => item.questionId === question._id);
					if (track?.isUpdated) {
						await axios.patch(`${questionPath}/${question._id}`, {
							orgId,
							question: question.question,
							options: question.options,
							correctAnswer: question.correctAnswer,
							videoUrl: question.videoUrl,
							imageUrl: question.imageUrl,
							audio: question.audio,
							video: question.video,
							matchingPairs: question.matchingPairs,
							blankValuePairs: question.blankValuePairs,
							translatePairs: question.translatePairs,
						});
						updateQuestion(question);
					}
					idMap[question._id] = question._id;
					savedQuestions.push(question);
				}
			}

			const questionScores: Lesson['questionScores'] = {};
			for (const [id, score] of Object.entries(lesson.questionScores || {})) {
				const realId = idMap[id];
				if (realId) questionScores[realId] = score;
			}
			const response = await testService.update(testId, {
				title: lesson.title.trim(),
				description: description.trim(),
				text: editorContent.trim(),
				videoUrl: lesson.videoUrl?.trim() || '',
				isPublished,
				allowOtherInstructorsToGrade: allowOthers,
				questionIds: savedQuestions.map((question) => question._id),
				documentIds: savedDocuments.map((document) => document._id),
				questionScores,
				participantFields: participantFields.map((field, index) => ({ ...field, order: index })),
			});
			applyLoaded(response.data.data);
			setIsEditMode(false);
		} catch (saveError) {
			setError(testErrorMessage(saveError, 'The test could not be saved.'));
		} finally {
			setSaving(false);
		}
	};

	const setScore = (questionId: string, score: number | { total: number; perBlank?: number; perMatch?: number } | undefined) => {
		setLessonState((prev) => {
			const questionScores = { ...(prev.questionScores || {}) };
			if (score === undefined) delete questionScores[questionId];
			else questionScores[questionId] = score;
			return { ...prev, questionScores };
		});
	};

	if (!loaded && !error) {
		return (
			<DashboardPagesLayout pageName='Test' customSettings={{ justifyContent: 'flex-start' }} showCopyRight={true}>
				<Typography sx={{ mt: 4 }}>Loading test...</Typography>
			</DashboardPagesLayout>
		);
	}

	return (
		<DashboardPagesLayout pageName={canEdit ? 'Edit test' : 'View test'} customSettings={{ justifyContent: 'flex-start' }} showCopyRight={true}>
			<Box sx={{ width: isMobileSize ? '100%' : '80%', position: 'fixed', top: isMobileSize ? '3.5rem' : '4rem', zIndex: 1000, backgroundColor: theme.bgColor?.secondary }}>
				<Paper
					ref={paperRef}
					elevation={10}
					sx={{
						width: isSticky ? (isMobileSize ? '100%' : 'calc(100% - 10rem)') : '100%',
						height: isSticky ? '3rem' : '6rem',
						mt: isSticky ? 0 : '1.25rem',
						backgroundColor: isInstructor ? theme.bgColor?.instructorPaper : theme.bgColor?.adminPaper,
						position: isSticky ? 'fixed' : 'relative',
						top: isSticky ? (isMobileSize ? '3.5rem' : '4rem') : 'auto',
						left: isSticky ? (isMobileSize ? 0 : '10rem') : 'auto',
						right: isSticky ? 0 : 'auto',
						zIndex: isSticky ? 1000 : 'auto',
						transition: 'all 0.5s ease',
						borderRadius: isSticky ? 0 : undefined,
					}}>
					<Box sx={{ display: 'flex', justifyContent: 'space-between', height: '100%', width: '100%' }}>
						<Box
							sx={{
								display: 'flex',
								flexDirection: isSticky ? 'row' : 'column',
								alignItems: isSticky ? 'center' : 'flex-start',
								justifyContent: 'space-between',
								flex: { md: 2, lg: 3 },
								padding: isSticky ? (isMobileSize ? '0.25rem 0' : '0.5rem 1rem') : '0.5rem',
							}}>
							<Button
								variant='text'
								startIcon={<KeyboardBackspaceOutlined sx={{ fontSize: isSticky ? (isMobileSize ? '0.6rem' : '0.75rem') : undefined }} fontSize='small' />}
								onClick={() => navigate(`${basePath}/tests`)}
								sx={{
									'color': theme.textColor?.common.main,
									'textTransform': 'inherit',
									'fontFamily': theme.fontFamily?.main,
									':hover': { backgroundColor: 'transparent', textDecoration: 'underline' },
									'fontSize': isSticky ? { xs: '0.65rem', sm: '0.85rem' } : undefined,
								}}>
								{isSticky ? 'Tests' : 'Back to tests'}
							</Button>
							{!isMobileSize && (
								<Typography
									sx={{
										color: theme.textColor?.common.main,
										pl: isSticky ? 1 : 0.5,
										pb: isSticky ? 0 : 0.5,
										fontSize: isSticky ? '0.75rem' : undefined,
									}}>
									Test {isPublished ? '(Published)' : '(Draft)'}
								</Typography>
							)}
						</Box>
						<Box
							sx={{
								display: 'flex',
								flexDirection: isSticky ? 'row' : 'column',
								alignItems: 'center',
								justifyContent: isSticky ? 'flex-end' : 'space-between',
								flex: 2,
								padding: isSticky ? '0.5rem 1rem' : '1rem',
								gap: isSticky ? 2 : 0,
							}}>
							<Typography
								noWrap
								sx={{
									color: theme.textColor?.common.main,
									fontWeight: 700,
									width: '100%',
									textAlign: 'right',
									pr: 1,
									fontSize: isSticky ? (isMobileSize ? '0.7rem' : '0.8rem') : undefined,
								}}>
								{lesson.title}
							</Typography>
							{canEdit && isEditMode && (
								<Box sx={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
									{saving ? (
										<LoadingButton
											loading
											disabled
											variant='contained'
											sx={{
												'backgroundColor': 'white !important',
												'textTransform': 'capitalize',
												'height': isMobileSize ? '1.5rem' : '1.75rem',
												'fontSize': isSticky ? (isMobileSize ? '0.6rem' : '0.75rem') : isMobileSize ? '0.7rem' : '0.85rem',
												'mt': '0.2rem',
												'&.Mui-disabled': { backgroundColor: 'white !important' },
											}}>
											Save
										</LoadingButton>
									) : (
										<CustomSubmitButton
											type='button'
											unsaved={dirty}
											onClick={() => void save()}
											sx={{
												...(dirty ? {} : { backgroundColor: theme.bgColor?.greenPrimary }),
												fontSize: isSticky ? (isMobileSize ? '0.6rem' : '0.75rem') : undefined,
											}}>
											Save
										</CustomSubmitButton>
									)}
									<CustomCancelButton
										disabled={saving}
										type='button'
										onClick={cancelEdits}
										sx={{
											color: theme.textColor?.common.main,
											borderColor: theme.textColor?.common.main,
											fontSize: isSticky ? (isMobileSize ? '0.6rem' : '0.75rem') : undefined,
										}}>
										Cancel
									</CustomCancelButton>
								</Box>
							)}
							{canEdit && !isEditMode && (
								<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', width: '100%' }}>
									<CustomSubmitButton
										type='button'
										disabled={saving}
										onClick={() => void togglePublished()}
										sx={{ fontSize: isSticky ? (isMobileSize ? '0.6rem' : '0.75rem') : undefined }}>
										{isPublished ? 'Unpublish' : 'Publish'}
									</CustomSubmitButton>
									<Tooltip title='Edit test' placement='top' arrow>
										<IconButton sx={{ ml: isMobileSize ? 0 : '0.5rem' }} onClick={() => setIsEditMode(true)}>
											<Edit sx={{ color: 'white', fontSize: isSticky ? (isMobileSize ? '0.9rem' : '1rem') : undefined }} fontSize='small' />
										</IconButton>
									</Tooltip>
								</Box>
							)}
						</Box>
					</Box>
				</Paper>
			</Box>
			<Box sx={{ width: '90%', mt: isMobileSize ? '4.5rem' : '7.5rem', mb: '3rem' }}>
				{!canEdit && <Alert severity='info' sx={{ mb: 2 }}>You can view this test. Only its creator can change it.</Alert>}

				{!isEditMode && (
					<Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
						{description.trim() && (
							<Box sx={{ ...sectionSx, width: '90%', mb: 2 }}>
								<Typography variant='h6' sx={{ fontSize: isMobileSize ? '0.9rem' : '1rem', mb: 1 }}>
									Description
								</Typography>
								<Typography variant='body2' sx={{ whiteSpace: 'pre-wrap', fontSize: isMobileSize ? '0.75rem' : '0.85rem' }}>
									{description}
								</Typography>
							</Box>
						)}
						<Box sx={{ ...sectionSx, width: '90%', mb: 2 }}>
							<Typography variant='h6' sx={{ fontSize: isMobileSize ? '0.9rem' : '1rem', mb: 1 }}>
								Participant information
							</Typography>
							{participantFields.map((field) => (
								<Typography key={field.fieldId} variant='body2' sx={{ fontSize: isMobileSize ? '0.75rem' : '0.85rem' }}>
									{field.label}
									{field.required ? ' *' : ''} · {field.type.replace('-', ' ')}
								</Typography>
							))}
						</Box>
						{lesson.videoUrl && (
							<Box sx={{ width: '90%', mb: 2 }}>
								<VideoThumbnail
									videoPlayCondition={lesson.videoUrl}
									videoUrl={lesson.videoUrl}
									videoPlaceholderUrl='https://placehold.co/500x400/e2e8f0/64748b?text=No+Video'
									boxStyle={{ height: '10rem' }}
									playerWidth={isMobileSize ? '100%' : '40%'}
								/>
							</Box>
						)}
						<Box sx={{ width: '90%', mt: isMobileSize ? 2 : 3 }}>
							<Typography variant='h6' sx={{ mb: 1.25, fontSize: isMobileSize ? '0.9rem' : '1rem' }}>
								Instructions
							</Typography>
							{stripHtml(editorContent).trim() ? (
								<Box
									className='rich-text-content'
									dangerouslySetInnerHTML={{ __html: sanitizeHtml(editorContent) }}
									sx={{
										backgroundColor: theme.bgColor?.common,
										border: `1px solid ${theme.palette.divider}`,
										boxShadow: '0 10px 30px rgba(15, 23, 42, 0.08)',
										padding: isMobileSize ? '1rem' : '1.25rem',
										borderRadius: '0.75rem',
										lineHeight: 1.7,
										fontSize: isMobileSize ? '0.75rem' : '0.85rem',
										'& img': { maxWidth: '100%', height: 'auto', borderRadius: '0.75rem' },
									}}
								/>
							) : (
								<NoContentBoxAdmin content='No instruction for this test' />
							)}
						</Box>
						<QuestionsBoxNonEdit
							singleLesson={lesson}
							setIsDisplayNonEditQuestion={setPreviewOpen}
							setDisplayedQuestionNonEdit={setPreviewQuestion}
						/>
						<Box sx={{ ...sectionSx, width: '90%', mb: 4 }}>
							<Typography variant='h6' sx={{ mb: 1.25, fontSize: isMobileSize ? '0.9rem' : '1rem' }}>
								Test Materials
							</Typography>
							{(lesson.documents || []).filter(Boolean).length > 0 ? (
								(lesson.documents || []).filter(Boolean).map((document) => (
									<Box key={document._id} sx={{ mb: 0.5 }}>
										<Link href={document.documentUrl} target='_blank' rel='noopener noreferrer' variant='body2' sx={{ fontSize: isMobileSize ? '0.75rem' : '0.85rem' }}>
											{decodeHtmlEntities(document.name || '')}
										</Link>
									</Box>
								))
							) : (
								<NoContentBoxAdmin content='No material for this test' />
							)}
						</Box>
					</Box>
				)}

				{isEditMode && (
				<form onSubmit={(event) => void save(event)}>
					<Box sx={sectionSx}>
						<Typography variant='h6' sx={{ fontSize: isMobileSize ? '0.9rem' : '1rem', mb: 1 }}>
							Test Details
						</Typography>
						<Box sx={{ display: 'flex', gap: 4, alignItems: 'flex-start', flexWrap: 'wrap' }}>
							<Box sx={{ flex: 1, minWidth: 220 }}>
								<Typography sx={{ fontSize: '0.9rem', mb: 0.5 }}>Title*</Typography>
								<CustomTextField
									value={lesson.title}
									disabled={!canEdit}
									placeholder='Enter title'
									error={titleError}
									InputProps={{ inputProps: { maxLength: 100 } }}
									onChange={(event) => {
										setTitleError(false);
										setLessonState((prev) => ({ ...prev, title: event.target.value }));
									}}
									fullWidth
								/>
								<Typography sx={{ textAlign: 'right', fontSize: '0.7rem' }}>{lesson.title.length}/100 Characters</Typography>
							</Box>
							<Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, pt: 3, flexShrink: 0, ml: 1 }}>
								<FormControlLabel
									control={
										<Switch
											size='small'
											checked={isPublished}
											disabled={!canEdit}
											onChange={(event) => {
												setIsPublished(event.target.checked);
												setDirty(true);
											}}
										/>
									}
									label='Published'
									sx={{ '& .MuiFormControlLabel-label': { fontSize: isMobileSize ? '0.75rem' : '0.85rem' } }}
								/>
								{hasAdminAccess && (
									<FormControlLabel
										control={
											<Switch
												size='small'
												checked={allowOthers}
												onChange={(event) => {
													setAllowOthers(event.target.checked);
													setDirty(true);
												}}
											/>
										}
										label='Other instructors can grade'
										sx={{ '& .MuiFormControlLabel-label': { fontSize: isMobileSize ? '0.75rem' : '0.85rem' } }}
									/>
								)}
							</Box>
						</Box>
						<Box sx={{ mt: 2 }}>
							<Typography sx={{ fontSize: '0.9rem', mb: 0.5 }}>Description</Typography>
							<Typography sx={{ fontSize: '0.75rem', color: 'text.secondary', mb: 0.5 }}>
								Only admins and instructors see this. Students see Instructions.
							</Typography>
							<CustomTextField
								value={description}
								disabled={!canEdit}
								required={false}
								placeholder='Internal note'
								multiline
								rows={3}
								fullWidth
								InputProps={{ inputProps: { maxLength: 2000 } }}
								onChange={(event) => {
									setDescription(event.target.value);
									setDirty(true);
								}}
							/>
							<Typography sx={{ textAlign: 'right', fontSize: '0.7rem' }}>{description.length}/2000 Characters</Typography>
						</Box>
						<Box sx={{ mt: 2 }}>
							<HandleVideoUploadURL
								label='Test Video'
								onVideoUploadLogic={(url) => setLessonState((prev) => ({ ...prev, videoUrl: url }))}
								onChangeVideoUrl={(event) => {
									if (!canEdit) return;
									setLessonState((prev) => ({ ...prev, videoUrl: event.target.value }));
								}}
								videoUrlValue={canEdit ? lesson.videoUrl : lesson.videoUrl}
								videoFolderName='TestVideos'
								enterVideoUrl={enterVideoUrl}
								setEnterVideoUrl={setEnterVideoUrl}
							/>
							<VideoThumbnail
								videoPlayCondition={lesson.videoUrl}
								videoUrl={lesson.videoUrl}
								videoPlaceholderUrl='https://placehold.co/500x400/e2e8f0/64748b?text=No+Video'
								removeVideo={
									canEdit
										? () => setLessonState((prev) => ({ ...prev, videoUrl: '' }))
										: undefined
								}
								boxStyle={{ height: lesson.videoUrl ? '10rem' : '8rem' }}
								playerWidth={isMobileSize ? '100%' : '40%'}
							/>
						</Box>
					</Box>

					<Box sx={{ ...sectionSx, mt: 2 }}>
						<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
							<Box>
								<Typography variant='h6' sx={{ fontSize: isMobileSize ? '0.9rem' : '1rem' }}>
									Participant information
								</Typography>
								<Typography sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>
									Asked before the test starts. Name and email stay required. Drag the fields to reorder.
								</Typography>
							</Box>
							{canEdit && (
								<Tooltip title='Add Field' placement='top' arrow>
									<IconButton
										size='small'
										onClick={() => {
											setFieldToEdit(null);
											setFieldEditorOpen(true);
										}}>
										<Add fontSize='small' />
									</IconButton>
								</Tooltip>
							)}
						</Box>
						<Reorder.Group
							axis='y'
							values={participantFields}
							onReorder={(next) => {
								if (!canEdit) return;
								setParticipantFields(next.map((field, index) => ({ ...field, order: index })));
								setDirty(true);
							}}>
							{participantFields.map((field) => (
								<Reorder.Item key={field.fieldId} value={field} style={{ listStyle: 'none' }}>
									<Box
										sx={{
											display: 'flex',
											alignItems: 'center',
											justifyContent: 'space-between',
											gap: 1,
											py: 1,
											px: 0.5,
											borderBottom: `1px solid ${theme.palette.divider}`,
											cursor: canEdit ? 'grab' : 'default',
											backgroundColor: theme.bgColor?.common,
										}}>
										<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
											<DragIndicator sx={{ fontSize: '1.1rem', color: 'text.secondary' }} />
											<Box>
												<Typography sx={{ fontSize: '0.85rem' }}>
													{field.label}
													{field.required ? ' *' : ''}
												</Typography>
												<Typography sx={{ fontSize: '0.75rem', color: 'text.secondary', textTransform: 'capitalize' }}>
													{field.type.replace('-', ' ')}
												</Typography>
											</Box>
										</Box>
										{canEdit && (
											<Box sx={{ display: 'flex' }} onPointerDown={(event) => event.stopPropagation()}>
												<Tooltip title='Edit'>
													<IconButton
														size='small'
														onClick={() => {
															setFieldToEdit(field);
															setFieldEditorOpen(true);
														}}>
														<Edit fontSize='small' />
													</IconButton>
												</Tooltip>
												{!field.identity && (
													<Tooltip title='Remove'>
														<IconButton
															size='small'
															onClick={() => {
																setParticipantFields((current) => current.filter((item) => item.fieldId !== field.fieldId));
																setDirty(true);
															}}>
															<Delete fontSize='small' />
														</IconButton>
													</Tooltip>
												)}
											</Box>
										)}
									</Box>
								</Reorder.Item>
							))}
						</Reorder.Group>
					</Box>

					<Box sx={{ ...sectionSx, mt: 2 }}>
						<Typography variant='h6' sx={{ fontSize: isMobileSize ? '0.9rem' : '1rem', mb: 0.5 }}>
							Instructions
						</Typography>
						<Typography sx={{ fontSize: '0.75rem', color: 'text.secondary', mb: 1 }}>Students see this before they start the test.</Typography>
						{canEdit ? (
							<TinyMceEditor
								key={lesson._id || 'test-instructions'}
								height={400}
								handleEditorChange={(content) => {
									setEditorContent(content);
									if (!ignoreEditorChangeRef.current) setDirty(true);
								}}
								initialValue={editorContent}
								value={editorContent}
								maxLength={15000}
							/>
						) : (
							<Box sx={{ '& img': { maxWidth: '100%' } }} dangerouslySetInnerHTML={{ __html: sanitizeHtml(editorContent) }} />
						)}
						<Typography sx={{ fontSize: '0.7rem', textAlign: 'right', mt: 0.5 }}>{stripHtml(editorContent).length}/15000 Characters</Typography>
					</Box>

					<Box sx={{ ...sectionSx, mt: '2rem' }}>
						<Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
							<Box sx={{ flex: 1, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
								<Typography variant={isMobileSize ? 'h6' : 'h5'} sx={{ fontSize: isMobileSize ? '0.9rem' : '1rem' }}>
									Questions
								</Typography>
								{totalScore > 0 && (
									<Typography
										variant={isMobileSize ? 'body2' : 'body1'}
										sx={{
											color: theme.bgColor?.adminPaper,
											fontSize: isMobileSize ? '0.75rem' : '0.9rem',
											border: '1px solid #01435A',
											padding: '0.25rem 0.5rem',
											borderRadius: '0.25rem',
											fontWeight: 600,
										}}>
										{totalScore}
									</Typography>
								)}
							</Box>
							<CustomInfoMessageAlignedLeft
								message='Drag the questions to reorder'
								sx={{ justifyContent: 'flex-end', alignItems: 'center', flex: 4, marginTop: '0.85rem' }}
							/>
							{canEdit && (
								<Box sx={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', flex: 5 }}>
									<CustomSubmitButton type='button' size='small' sx={{ margin: 'auto 0.5rem 0 0' }} onClick={() => setAddOpen(true)}>
										{isMobileSize ? 'Add' : 'Add Question'}
									</CustomSubmitButton>
									<CustomSubmitButton
										type='button'
										size='small'
										sx={{ marginBottom: 'auto 0' }}
										onClick={() => {
											setQuestionType('');
											setOptions(['']);
											setCorrectAnswer('');
											setIsDuplicateOption(false);
											setIsMinimumOptions(true);
											setCorrectAnswerIndex(-1);
											setCreateOpen(true);
										}}>
										{isMobileSize ? 'Create' : 'Create Question'}
									</CustomSubmitButton>
								</Box>
							)}
						</Box>
						{questions.length === 0 ? (
							<NoContentBoxAdmin content='No question for this test' />
						) : (
							<Box sx={{ mb: isMobileSize ? '1rem' : '1.5rem' }}>
								<Reorder.Group
									axis='y'
									values={questions}
									onReorder={(next) => {
										if (!canEdit) return;
										setEditOpen([]);
										setCloneOpen([]);
										setLessonState((prev) => ({ ...prev, questions: next, questionIds: next.map((question) => question._id) }));
									}}>
									{questions.map((question, index) => {
										const typeName = fetchQuestionTypeName(question);
										const score = lesson.questionScores?.[question._id];
										return (
											<Reorder.Item key={question._id} value={question} style={{ listStyle: 'none' }}>
												<Box
													sx={{
														display: 'flex',
														alignItems: 'center',
														height: '3rem',
														width: '100%',
														margin: '1rem 0',
														borderRadius: '0.25rem',
														boxShadow: '0.1rem 0 0.3rem 0.2rem rgba(0, 0, 0, 0.2)',
														cursor: canEdit ? 'pointer' : 'default',
													}}>
													<Box
														sx={{
															height: '3rem',
															width: '2rem',
															display: 'flex',
															alignItems: 'center',
															justifyContent: 'center',
															flexShrink: 0,
															borderRadius: '0.25rem 0 0 0.25rem',
															backgroundColor: theme.bgColor?.secondary,
														}}>
														<Typography
															variant='subtitle2'
															component='span'
															sx={{
																fontWeight: 700,
																fontSize: isMobileSize ? '0.8rem' : '0.95rem',
																lineHeight: 1,
																color: 'text.primary',
															}}>
															{index + 1}
														</Typography>
													</Box>
													<Box
														sx={{
															display: 'flex',
															justifyContent: 'space-between',
															alignItems: 'center',
															width: '100%',
															margin: '0 1rem',
														}}>
														<Box sx={{ width: '35%' }}>
															<Typography variant='body2' sx={{ fontSize: isMobileSize ? '0.7rem' : '0.85rem' }}>
																{truncateText(stripHtml(question.question), isMobileSize ? 20 : 45)}
															</Typography>
														</Box>
														<Box sx={{ display: 'flex', alignItems: 'center' }}>
															<Typography variant='body2' sx={{ fontSize: isMobileSize ? '0.7rem' : '0.85rem' }}>
																{typeName}
															</Typography>
														</Box>
														{canEdit && (
															<Box sx={{ display: 'flex', alignItems: 'center' }}>
																<Tooltip title='Clone' placement='top' arrow>
																	<IconButton onClick={() => setCloneOpen((current) => { const next = [...current]; next[index] = true; return next; })}>
																		<FileCopy fontSize='small' sx={{ fontSize: isMobileSize ? '1rem' : undefined }} />
																	</IconButton>
																</Tooltip>
																<CustomDialog
																	openModal={!!cloneOpen[index]}
																	closeModal={() => setCloneOpen((current) => { const next = [...current]; next[index] = false; return next; })}
																	title='Clone Question'
																	content='Are you sure you want to clone the question?'
																	maxWidth='xs'>
																	<CustomDialogActions
																		onCancel={() => setCloneOpen((current) => { const next = [...current]; next[index] = false; return next; })}
																		onSubmit={() => {
																			const copy: QuestionInterface = { ...question, _id: generateUniqueId('temp_question_id_'), clonedFromId: question._id };
																			setLessonState((prev) => {
																				const nextQuestions = [...(prev.questions || [])];
																				nextQuestions.splice(index + 1, 0, copy);
																				const questionScores = { ...(prev.questionScores || {}), [copy._id]: prev.questionScores?.[question._id] ?? defaultScoreFor(copy) };
																				return { ...prev, questions: nextQuestions, questionIds: nextQuestions.map((item) => item._id), questionScores };
																			});
																			setCloneOpen((current) => { const next = [...current]; next[index] = false; return next; });
																		}}
																		submitBtnText='Clone'
																		actionSx={{ mb: '0.5rem' }}
																	/>
																</CustomDialog>
																<Tooltip title='Edit' placement='top' arrow>
																	<IconButton
																		onClick={() => {
																			setOptions(question.options || ['']);
																			setCorrectAnswer(question.correctAnswer || '');
																			setCorrectAnswerIndex((question.options || []).indexOf(question.correctAnswer));
																			setEditOpen((current) => { const next = [...current]; next[index] = true; return next; });
																		}}>
																		<Edit fontSize='small' sx={{ fontSize: isMobileSize ? '1rem' : undefined, ml: isMobileSize ? '-0.75rem' : undefined }} />
																	</IconButton>
																</Tooltip>
																{editOpen[index] && (
																	<AdminLessonEditPageEditQuestionDialog
																		lessonType={LessonType.QUIZ}
																		question={question}
																		correctAnswerIndex={correctAnswerIndex}
																		index={index}
																		options={options}
																		correctAnswer={correctAnswer}
																		questionType={typeName}
																		isMinimumOptions={isMinimumOptions}
																		isDuplicateOption={isDuplicateOption}
																		singleLessonBeforeSave={lesson}
																		setSingleLessonBeforeSave={setLessonState}
																		setIsLessonUpdated={setDirty}
																		handleCorrectAnswerChange={handleCorrectAnswerChange}
																		setCorrectAnswerIndex={setCorrectAnswerIndex}
																		handleOptionChange={handleOptionChange}
																		closeQuestionEditModal={(questionIndex) => setEditOpen((current) => { const next = [...current]; next[questionIndex] = false; return next; })}
																		setIsQuestionUpdated={setQuestionTracks}
																		editQuestionModalOpen={editOpen}
																		addOption={addOption}
																		removeOption={removeOption}
																		setCorrectAnswer={setCorrectAnswer}
																		setIsDuplicateOption={setIsDuplicateOption}
																		setIsMinimumOptions={setIsMinimumOptions}
																		setHasUnsavedChanges={setDirty}
																	/>
																)}
																<Tooltip title='Remove' placement='top' arrow>
																	<IconButton
																		onClick={() =>
																			setLessonState((prev) => {
																				const nextQuestions = (prev.questions || []).filter((item) => item._id !== question._id);
																				const questionScores = { ...(prev.questionScores || {}) };
																				delete questionScores[question._id];
																				return { ...prev, questions: nextQuestions, questionIds: nextQuestions.map((item) => item._id), questionScores };
																			})
																		}>
																		<Delete fontSize='small' sx={{ fontSize: isMobileSize ? '1rem' : undefined, ml: isMobileSize ? '-0.75rem' : undefined }} />
																	</IconButton>
																</Tooltip>
																<ScoreBox typeName={typeName} score={score} question={question} isMobileSize={isMobileSize} onChange={(next) => setScore(question._id, next)} />
															</Box>
														)}
													</Box>
												</Box>
											</Reorder.Item>
										);
									})}
								</Reorder.Group>
							</Box>
						)}
					</Box>

					<Box sx={{ ...sectionSx, mt: 2 }}>
						{canEdit ? (
							<HandleDocUploadURL
								label='Test Materials'
								onDocUploadLogic={(url, docName) => {
									setLessonState((prev) => {
										const nextDocument = blankDocument({
											_id: generateUniqueId('temp_doc_id_'),
											name: (docName || `Untitled Document ${(prev.documents?.length || 0) + 1}`).trim().slice(0, 50),
											documentUrl: url,
											orgId: orgId || '',
											userId: user?._id || '',
											updatedAt: new Date().toISOString(),
										});
										const documents = [...(prev.documents || []), nextDocument];
										return { ...prev, documents, documentIds: documents.map((document) => document._id) };
									});
								}}
								enterDocUrl={enterDocUrl}
								setEnterDocUrl={setEnterDocUrl}
								docFolderName='Test Materials'
								addNewDocumentModalOpen={addDocOpen}
								setAddNewDocumentModalOpen={setAddDocOpen}
								setSingleLessonBeforeSave={setLessonState}
								singleLessonBeforeSave={lesson}
								setIsLessonUpdated={setDirty}
								setHasUnsavedChanges={setDirty}
							/>
						) : (
							<Typography variant='h6' sx={{ fontSize: isMobileSize ? '0.9rem' : '1rem', mb: 1 }}>
								Test Materials
							</Typography>
						)}
						<DocumentsListEditBox
							documentsSource={lesson.documents}
							toggleDocRenameModal={(index) => canEdit && setDocRenameOpen((current) => { const next = [...current]; next[index] = true; return next; })}
							closeDocRenameModal={(index) => setDocRenameOpen((current) => { const next = [...current]; next[index] = false; return next; })}
							isDocRenameModalOpen={docRenameOpen}
							saveDocRename={(index) => {
								setDocumentTracks((current) => {
									const document = lesson.documents?.[index];
									if (!document) return current;
									const existing = current.find((item) => item.documentId === document._id);
									if (existing) return current.map((item) => (item.documentId === document._id ? { ...item, isUpdated: true } : item));
									return [...current, { documentId: document._id, isUpdated: true }];
								});
								setDocRenameOpen((current) => { const next = [...current]; next[index] = false; return next; });
								setDirty(true);
							}}
							setIsDocumentUpdated={setDocumentTracks}
							setHasUnsavedChanges={setDirty}
							removeDocOnClick={(document) =>
								setLessonState((prev) => {
									const documents = (prev.documents || []).filter((item) => item._id !== document._id);
									return { ...prev, documents, documentIds: documents.map((item) => item._id) };
								})
							}
							renameDocOnChange={(event, document) =>
								setLessonState((prev) => ({
									...prev,
									documents: (prev.documents || []).map((item) => (item._id === document._id ? { ...item, name: event.target.value } : item)),
								}))
							}
						/>
					</Box>
				</form>
				)}
				{canGrade && slug && (
					<Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2, width: isEditMode ? '100%' : '90%', mx: 'auto' }}>
						<CustomSubmitButton type='button' variant='outlined' onClick={() => navigate(`${basePath}/test-submissions/test/${testId}`)}>
							Submissions
						</CustomSubmitButton>
					</Box>
				)}
			</Box>

			<AddNewQuestionDialog
				addNewQuestionModalOpen={addOpen}
				singleLessonBeforeSave={lesson}
				setAddNewQuestionModalOpen={setAddOpen}
				setIsLessonUpdated={setDirty}
				setSingleLessonBeforeSave={setLessonState}
				setIsQuestionUpdated={setQuestionTracks}
				setHasUnsavedChanges={setDirty}
			/>
			<CreateQuestionDialog
				createNewQuestion={false}
				isQuestionCreateModalOpen={createOpen}
				questionType={questionType}
				correctAnswer={correctAnswer}
				options={options}
				correctAnswerIndex={correctAnswerIndex}
				singleLessonBeforeSave={lesson}
				setIsQuestionCreateModalOpen={setCreateOpen}
				setQuestionType={setQuestionType}
				setCorrectAnswer={setCorrectAnswer}
				setOptions={setOptions}
				setSingleLessonBeforeSave={setLessonState}
				setIsLessonUpdated={setDirty}
				handleCorrectAnswerChange={handleCorrectAnswerChange}
				setCorrectAnswerIndex={setCorrectAnswerIndex}
				removeOption={removeOption}
				addOption={addOption}
				handleOptionChange={handleOptionChange}
				setIsMinimumOptions={setIsMinimumOptions}
				isMinimumOptions={isMinimumOptions}
				isDuplicateOption={isDuplicateOption}
				setHasUnsavedChanges={setDirty}
			/>
			<Snackbar open={titleMissingOpen} autoHideDuration={3000} anchorOrigin={{ vertical: 'top', horizontal: 'center' }} sx={{ mt: '5rem' }} onClose={() => setTitleMissingOpen(false)}>
				<Alert severity='error' variant='filled' sx={{ width: '100%' }}>
					Enter a test title.
				</Alert>
			</Snackbar>
			<Snackbar open={!!error} autoHideDuration={3500} anchorOrigin={{ vertical: 'top', horizontal: 'center' }} sx={{ mt: '5rem' }} onClose={() => setError('')}>
				<Alert severity='error' variant='filled' onClose={() => setError('')}>
					{error}
				</Alert>
			</Snackbar>
			<FieldEditorDialog
				isOpen={fieldEditorOpen}
				onClose={() => setFieldEditorOpen(false)}
				fieldToEdit={fieldToEdit as FeedbackFormField | null}
				allowEmail
				lockedType={fieldToEdit?.identity === 'name' || fieldToEdit?.identity === 'email'}
				forceRequired={fieldToEdit?.identity === 'name' || fieldToEdit?.identity === 'email'}
				onSave={(field) => {
					const identity = fieldToEdit?.identity || '';
					const nextField: TestParticipantField = {
						...field,
						type: identity === 'email' ? 'email' : identity === 'name' ? 'text' : (field.type as TestParticipantField['type']),
						required: identity ? true : field.required,
						identity,
						order: fieldToEdit?.order ?? participantFields.length,
					};
					setParticipantFields((current) => {
						if (!fieldToEdit) return [...current, nextField];
						return current.map((item) => (item.fieldId === fieldToEdit.fieldId ? { ...nextField, fieldId: item.fieldId } : item));
					});
					setDirty(true);
				}}
			/>
			<CustomDialog openModal={previewOpen} closeModal={() => { setPreviewOpen(false); setPreviewQuestion(null); }} titleSx={{ paddingTop: '0.5rem' }}>
				<QuestionDialogContentNonEdit question={previewQuestion} singleLessonBeforeSave={lesson} />
			</CustomDialog>
			<CustomDialog openModal={leaveOpen} closeModal={() => setLeaveOpen(false)} title='Unsaved Changes' maxWidth='sm'>
				<DialogContent>
					<Typography variant='body2'>You have unsaved changes. Are you sure you want to leave this page?</Typography>
					<Typography variant='body2' sx={{ mt: '0.75rem' }}>
						If you leave this page, you will lose your unsaved changes.
					</Typography>
				</DialogContent>
				<CustomDialogActions
					onCancel={() => {
						setLeaveOpen(false);
						setNextLocation(null);
					}}
					onSubmit={() => {
						if (nextLocation) {
							setAllowNavigation(true);
							setLeaveOpen(false);
						}
					}}
					submitBtnText='Leave Page'
					cancelBtnText='Stay'
					actionSx={{ margin: '0 0.5rem 0.5rem 0' }}
				/>
			</CustomDialog>
		</DashboardPagesLayout>
	);
};

const ScoreBox = ({
	typeName,
	score,
	question,
	isMobileSize,
	onChange,
}: {
	typeName: string;
	score?: number | { total?: number; perBlank?: number; perMatch?: number };
	question: QuestionInterface;
	isMobileSize: boolean;
	onChange: (score: number | { total: number; perBlank?: number; perMatch?: number }) => void;
}) => {
	const isBlank = typeName === QuestionType.FITB_TYPING || typeName === QuestionType.FITB_DRAG_DROP;
	const isMatch = typeName === QuestionType.MATCHING;
	const per = isBlank
		? (score as { perBlank?: number } | undefined)?.perBlank
		: isMatch
			? (score as { perMatch?: number } | undefined)?.perMatch
			: typeof score === 'number'
				? score
				: typeof score === 'object' && score !== null
					? score.total
					: undefined;
	const count = isBlank ? question.blankValuePairs?.length || 0 : isMatch ? question.matchingPairs?.length || 0 : 0;
	const fieldSx = {
		'width': isMobileSize ? '3rem' : '3.75rem',
		'mb': '-0.15rem',
		'ml': '0.15rem',
		'mr': isBlank || isMatch ? 0 : '0.4rem',
		'& .MuiInputBase-input': {
			textAlign: 'center',
		},
	};
	return (
		<Box sx={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: isBlank || isMatch ? '0.25rem' : 0 }}>
				<CustomTextField
					type='text'
					value={per !== undefined && per !== null ? String(per) : ''}
					required
					size='small'
					sx={fieldSx}
					onKeyDown={(event) => {
						if (
							[8, 9, 27, 13, 46].indexOf(event.keyCode) !== -1 ||
							(event.keyCode === 65 && event.ctrlKey === true) ||
							(event.keyCode >= 35 && event.keyCode <= 39) ||
							(event.keyCode >= 48 && event.keyCode <= 57 && !event.shiftKey) ||
							(event.keyCode >= 96 && event.keyCode <= 105)
						) {
							return;
						}
						event.preventDefault();
					}}
					onChange={(event) => {
						const digits = event.target.value.replace(/[^0-9]/g, '');
						const value = digits === '' ? 0 : parseInt(digits, 10);
						if (isBlank) onChange({ perBlank: value, total: value * count });
						else if (isMatch) onChange({ perMatch: value, total: value * count });
						else onChange(value);
					}}
				/>
				{(isBlank || isMatch) && (
					<Tooltip title={`${isBlank ? 'Points per blank' : 'Points per match'} (Total: ${(per || 0) * count} points)`} placement='top' arrow>
						<InfoOutlined sx={{ fontSize: '0.9rem', mr: '-0.75rem', color: theme.palette.text.secondary, cursor: 'help' }} />
					</Tooltip>
				)}
			</Box>
		</Box>
	);
};

export default AdminTestEditPage;
