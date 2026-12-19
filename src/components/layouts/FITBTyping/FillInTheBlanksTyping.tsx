import React, { useState, useEffect, useContext, useRef } from 'react';
import styled from 'styled-components';
import { Box, Typography, TextField, TextFieldProps, IconButton, Tooltip } from '@mui/material';
import { BlankValuePair, QuizBlankValueOption } from '../../../interfaces/question';
import { sanitizeHtml, validateInputLength } from '../../../utils/sanitizeHtml';
import { useUserCourseLessonData } from '../../../hooks/useUserCourseLessonData';
import { Visibility, VisibilityOff } from '@mui/icons-material';
import { shuffle } from 'lodash';
import { words } from '../../../interfaces/randomWords';
import { QuizQuestionAnswer } from '../../../pages/LessonPage';
import { UserBlankValuePairAnswers } from '../../../interfaces/userQuestion';
import { LessonType } from '../../../interfaces/enums';
import theme from '../../../themes';
import { MediaQueryContext } from '../../../contexts/MediaQueryContextProvider';
import { decode } from 'html-entities';
import WordAssistPopper from '../../userCourses/WordAssistPopper';
import { useWordAssist, wrapWordsForHover } from '../../../hooks/useWordAssist';
import { LEARNER_TEXT_FONT_FAMILY } from '../../../utils/learnerTypography';
import FitbInteractionModeBadge from '../fitb/FitbInteractionModeBadge';
import { getWordBankHint } from '../../../utils/fitbWordBankHint';
import { blankAnswersMatch } from '../../../utils/blankAnswerMatch';

const questionTextColor = theme.palette.primary.main;

const Container = styled(Box)`
	display: flex;
	flex-direction: column;
	align-items: center;
	width: 100%;
	margin-top: 0;
	flex-grow: 1;
`;

const Column = styled(Box)`
	width: 100%;
	flex-grow: 1;
`;

const TextContainer = styled(Box) <{ isMobileSizeSmall: boolean }>`
	display: flex;
	flex-wrap: wrap;
	justify-content: center;
	align-items: baseline;
	text-align: center;
	line-height: ${({ isMobileSizeSmall }) => (isMobileSizeSmall ? 1.7 : 2.5)};
	width: 100%;
	white-space: pre-wrap;
	margin: 0;
	padding: 0;
`;

interface CustomTextFieldProps {
	isCorrect: boolean | null;
	fromQuizQuestionUser: boolean;
	isLessonCompleted: boolean;
	lessonType: string;
	isMobileSizeSmall: boolean;
}

type StyledInputProps = CustomTextFieldProps & TextFieldProps;

const StyledInput = styled(
	({ isCorrect, isLessonCompleted, fromQuizQuestionUser, lessonType, isMobileSizeSmall, ...otherProps }: StyledInputProps) => (
		<TextField {...otherProps} />
	)
)`
	& .MuiOutlinedInput-root {
		background-color: ${({ isCorrect, fromQuizQuestionUser, isLessonCompleted, lessonType }) => {
		if (isLessonCompleted) return isCorrect ? theme.palette.success.main : '#ef5350';

		if (fromQuizQuestionUser || lessonType === LessonType.QUIZ) {
			return '#fff';
		}

		if (isCorrect === true) return theme.palette.success.main;
		if (isCorrect === false) return '#ef5350';
		return '#fff';
	}};
	}

	& .MuiOutlinedInput-input,
	& .MuiInputBase-input,
	& input {
		color: ${({ isLessonCompleted, isCorrect, fromQuizQuestionUser, lessonType }) => {
		if (isLessonCompleted) return '#fff';

		// If it's a quiz question, keep the default text color
		if (fromQuizQuestionUser || lessonType === LessonType.QUIZ) {
			return 'black';
		}

		// If it's a practice question, use white text if correct/incorrect is determined
		if (isCorrect !== null) return '#fff';
		return 'black';
	}};
		font-family: ${LEARNER_TEXT_FONT_FAMILY};
		font-size: ${({ isMobileSizeSmall }) => (isMobileSizeSmall ? '0.75rem' : '0.9rem')};
		height: ${({ isMobileSizeSmall }) => (isMobileSizeSmall ? '0.75rem' : undefined)};
		width: ${({ isMobileSizeSmall }) => (isMobileSizeSmall ? '6rem' : '7.5rem')};
		padding-left: 0.35rem;
		padding-right: 0.35rem;
	}
	margin: 0.1rem 0.25rem;
	min-width: 3rem;
`;

interface FillInTheBlanksTypingProps {
	questionId?: string;
	fromPracticeQuestionUser?: boolean;
	fromQuizQuestionUser?: boolean;
	fromAdminQuestions?: boolean;
	isLessonCompleted?: boolean;
	textWithBlanks: string;
	blankValuePairs: BlankValuePair[];
	quizBlankValueOptions?: QuizBlankValueOption[];
	onComplete?: (allCorrect: boolean) => void;
	displayedQuestionNumber?: number;
	numberOfQuestions?: number;
	userBlankValuePairsAfterSubmission?: UserBlankValuePairAnswers[];
	lessonType?: string | undefined;
	userQuizAnswers?: QuizQuestionAnswer[];
	setAllPairsMatchedFITBTyping?: React.Dispatch<React.SetStateAction<boolean>>;
	setIsLessonCompleted?: React.Dispatch<React.SetStateAction<boolean>>;
	setShowQuestionSelector?: React.Dispatch<React.SetStateAction<boolean>>;
	setUserQuizAnswers?: React.Dispatch<React.SetStateAction<QuizQuestionAnswer[]>>;
	onCorrectMatch?: () => void;
	onWrongMatch?: () => void;
	enableWordAssist?: boolean;
	compactTop?: boolean;
}

const FillInTheBlanksTyping = ({
	questionId,
	fromPracticeQuestionUser,
	fromQuizQuestionUser,
	fromAdminQuestions,
	isLessonCompleted,
	textWithBlanks,
	blankValuePairs,
	quizBlankValueOptions,
	onComplete,
	displayedQuestionNumber,
	numberOfQuestions,
	userBlankValuePairsAfterSubmission,
	lessonType,
	userQuizAnswers,
	setAllPairsMatchedFITBTyping,
	setIsLessonCompleted,
	setShowQuestionSelector,
	setUserQuizAnswers,
	onCorrectMatch,
	onWrongMatch,
	enableWordAssist = true,
	compactTop = false,
}: FillInTheBlanksTypingProps) => {
	const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
	const [inputStatus, setInputStatus] = useState<Record<string, boolean | null>>({});
	const [showHiddenBlankValues, setShowHiddenBlankValues] = useState<boolean>(false);
	const [hints, setHints] = useState<string[]>([]);
	const [textSegments, setTextSegments] = useState<string[]>([]);
	const [hasInteracted, setHasInteracted] = useState(false);
	const hintsInitializedRef = useRef<boolean>(false);
	const previousQuestionIdRef = useRef<string | undefined>(questionId);
	const previousIsLessonCompletedRef = useRef<boolean | undefined>(isLessonCompleted);
	const isReviewMode = Boolean(isLessonCompleted && fromPracticeQuestionUser && lessonType === LessonType.PRACTICE_LESSON);
	const showWordBank = !isLessonCompleted || isReviewMode;
	const revealWordBankValues = showHiddenBlankValues || isReviewMode;
	const showInteractionBadge = !isLessonCompleted;

	const { updateLastQuestion, getLastQuestion } = useUserCourseLessonData();

	// Reset hints initialization when questionId changes
	useEffect(() => {
		if (previousQuestionIdRef.current !== questionId) {
			hintsInitializedRef.current = false;
			previousQuestionIdRef.current = questionId;
		}
	}, [questionId]);

	// Reset hints initialization when isLessonCompleted changes from true to false (practice again mode)
	useEffect(() => {
		if (previousIsLessonCompletedRef.current === true && isLessonCompleted === false && fromPracticeQuestionUser) {
			hintsInitializedRef.current = false;
			// Reset answers to empty
			const initialAnswers: Record<string, string> = {};
			const initialStatus: Record<string, boolean | null> = {};
			blankValuePairs?.forEach((pair) => {
				initialAnswers[pair.id] = '';
				initialStatus[pair.id] = null;
			});
			setUserAnswers(initialAnswers);
			setInputStatus(initialStatus);
			setHasInteracted(false);
		}
		previousIsLessonCompletedRef.current = isLessonCompleted;
	}, [isLessonCompleted, fromPracticeQuestionUser, blankValuePairs]);

	const {
		isRotated,
		isVerySmallScreen,
		isSmallScreen,
		isRotatedMedium,
		isSmallMobileLandscape,
		isSmallMobilePortrait,
		isMobileLandscape,
		isMobilePortrait,
		isTabletPortrait,
		isTabletLandscape,
		isDesktopPortrait,
		isDesktopLandscape,
	} = useContext(MediaQueryContext);
	const isMobileSize = isSmallScreen || isRotatedMedium;
	const isMobileSizeSmall = isVerySmallScreen || isRotated;
	const { anchorEl, activeWord, wordInfo, isLoadingWordInfo, handleWordHover, handleWordTouchStart, handleWordTouchEnd, handleMouseLeave, handlePopperMouseOut } = useWordAssist({
		enabled: enableWordAssist,
		hoverDelayMs: 500,
	});

	useEffect(() => {
		if (isLessonCompleted && userBlankValuePairsAfterSubmission) {
			const submittedAnswers: Record<string, string> = {};
			const status: Record<string, boolean | null> = {};

			userBlankValuePairsAfterSubmission?.forEach((pair) => {
				submittedAnswers[pair.id] = pair.value;
				status[pair.id] = blankAnswersMatch(blankValuePairs?.find((bvp) => bvp.id === pair.id)?.value, pair.value);
			});

			setUserAnswers(submittedAnswers);
			setInputStatus(status);
		} else if (!isLessonCompleted && fromQuizQuestionUser) {
			const initialAnswers: Record<string, string> = {};
			const initialStatus: Record<string, boolean | null> = {};

			userQuizAnswers
				?.find((answer) => answer.questionId === questionId)
				?.userBlankValuePairAnswers?.forEach((pair) => {
					initialAnswers[pair.id] = pair.value;
					initialStatus[pair.id] = true;
				});

			setUserAnswers(initialAnswers);
			setInputStatus(initialStatus);

			// Only set hints once, not on every update
			if (!hintsInitializedRef.current) {
				const randomWords = shuffle(words)?.slice(0, 15) || [];
				const values = quizBlankValueOptions?.map((pair) => pair.value) || [];
				const hintWords = shuffle([...values, ...randomWords]);
				setHints(hintWords);
				hintsInitializedRef.current = true;
			}
		} else if (isLessonCompleted && fromPracticeQuestionUser) {
			// Only populate with correct answers when lesson is completed (review mode)
			const initialAnswers: Record<string, string> = {};
			const initialStatus: Record<string, boolean | null> = {};

			blankValuePairs?.forEach((pair) => {
				initialAnswers[pair.id] = pair.value;
				initialStatus[pair.id] = true;
			});

			setUserAnswers(initialAnswers);
			setInputStatus(initialStatus);

			// Only set hints once, not on every update
			if (!hintsInitializedRef.current) {
				const randomWords = shuffle(words)?.slice(0, 5) || [];
				const values = blankValuePairs?.map((pair) => pair.value) || [];
				const hintWords = shuffle([...values, ...randomWords]);
				setHints(hintWords);
				hintsInitializedRef.current = true;
			}
		} else {
			const initialAnswers: Record<string, string> = {};
			const initialStatus: Record<string, boolean | null> = {};

			blankValuePairs?.forEach((pair) => {
				initialAnswers[pair.id] = '';
				initialStatus[pair.id] = null;
			});

			setUserAnswers(initialAnswers);
			setInputStatus(initialStatus);

			// Only set hints once, not on every update
			if (!hintsInitializedRef.current) {
				const randomWords =
					lessonType === LessonType.QUIZ && !fromAdminQuestions ? shuffle(words)?.slice(0, 15) || [] : shuffle(words)?.slice(0, 5) || [];
				const values =
					lessonType === LessonType.QUIZ && !fromAdminQuestions
						? quizBlankValueOptions?.map((pair) => pair.value) || []
						: blankValuePairs?.map((pair) => pair.value) || [];
				const hintWords = shuffle([...values, ...randomWords]);
				setHints(hintWords);
				hintsInitializedRef.current = true;
			}
		}
	}, [
		blankValuePairs,
		isLessonCompleted,
		userBlankValuePairsAfterSubmission,
		displayedQuestionNumber,
		questionId,
		fromQuizQuestionUser,
		fromPracticeQuestionUser,
		lessonType,
		fromAdminQuestions,
		userQuizAnswers,
		quizBlankValueOptions,
	]);

	useEffect(() => {
		setUserQuizAnswers?.((prevData) => {
			const blankValuePairsWithIds: UserBlankValuePairAnswers[] = blankValuePairs?.map((pair) => ({
				id: pair.id,
				value: '',
			}));

			if (prevData) {
				return prevData?.map((data) => {
					if (data.questionId === questionId) {
						return { ...data, userBlankValuePairAnswers: blankValuePairsWithIds };
					}
					return data;
				});
			}

			return prevData;
		});
	}, []);

	useEffect(() => {
		// Sanitize and split the text
		let sanitizedText = sanitizeHtml(decode(textWithBlanks))
			.replace(/[()]/g, '')
			.replace(/<\/?[^>]+(>|$)/g, '');

		// Split the text by the placeholders
		const segments = sanitizedText.split(/(___\d+___)/g);
		setTextSegments(segments);
	}, [textWithBlanks]);

	useEffect(() => {
		if (hasInteracted && fromPracticeQuestionUser) {
			const allCorrect = blankValuePairs?.every((pair) => blankAnswersMatch(pair.value, userAnswers[pair.id])) || false;
			if (onComplete) onComplete(allCorrect);

			if (setAllPairsMatchedFITBTyping) {
				setAllPairsMatchedFITBTyping(allCorrect);
			}

			if (allCorrect && fromPracticeQuestionUser) {
				if (displayedQuestionNumber && numberOfQuestions) {
					if (displayedQuestionNumber + 1 <= numberOfQuestions && getLastQuestion() <= displayedQuestionNumber) {
						updateLastQuestion(displayedQuestionNumber + 1);
					}
					if (displayedQuestionNumber === numberOfQuestions) {
						if (setIsLessonCompleted) setIsLessonCompleted(true);
						if (setShowQuestionSelector) setShowQuestionSelector(true);
					}
				}
			}
		}
	}, [userAnswers, hasInteracted]);

	const handleChange = (id: string) => (event: React.ChangeEvent<HTMLInputElement>) => {
		if (isLessonCompleted) return;

		setHasInteracted(true);

		const newAnswers = { ...userAnswers };
		const newStatus = { ...inputStatus };
		// Sanitize user input to plain text (strip HTML/script) and enforce max length
		const inputValue = validateInputLength(event.target.value, 50);

		newAnswers[id] = inputValue;

		if (inputValue === '') {
			newStatus[id] = null;
		} else if (blankAnswersMatch(blankValuePairs?.find((pair) => pair.id === id)?.value, inputValue)) {
			newStatus[id] = true;
			// Play success sound only when complete correct word is typed
			if (onCorrectMatch) {
				onCorrectMatch();
			}
		} else {
			newStatus[id] = false;
			// No error sound while typing - only success sound when correct word is complete
		}

		setUserAnswers(newAnswers);
		setInputStatus(newStatus);

		if (!isLessonCompleted && fromQuizQuestionUser) {
			setUserQuizAnswers?.((prevData) => {
				const updatedAnswers = blankValuePairs?.map((pair) => ({
					id: pair.id,
					value: newAnswers[pair.id] || '',
				}));

				if (prevData) {
					return prevData?.map((data) => {
						if (data.questionId === questionId) {
							return { ...data, userBlankValuePairAnswers: updatedAnswers };
						}
						return data;
					});
				}

				return prevData;
			});
		}
	};

	return (
		<Container>
			<Column>
				{showInteractionBadge && <FitbInteractionModeBadge mode='typing' compact={isMobileSize} />}
				<TextContainer
					isMobileSizeSmall={isMobileSizeSmall}
					onMouseOver={handleWordHover}
					onMouseOut={handleMouseLeave}
					onTouchStart={handleWordTouchStart}
					onTouchEnd={handleWordTouchEnd}
					onTouchCancel={handleWordTouchEnd}>
					{textSegments?.map((segment, index) => {
						const match = segment.match(/___(\d+)___/);
						if (match) {
							const blankIndex = parseInt(match[1], 10) - 1;
							const blankId = blankValuePairs[blankIndex]?.id;
							return (
								<StyledInput
									key={`input-${blankId}`}
									variant='outlined'
									size='small'
									value={userAnswers[blankId] || ''}
									onChange={handleChange(blankId)}
									disabled={!!isLessonCompleted}
									isCorrect={inputStatus[blankId]}
									fromQuizQuestionUser={!!fromQuizQuestionUser}
									isLessonCompleted={!!isLessonCompleted}
									lessonType={lessonType!}
									isMobileSizeSmall={isMobileSizeSmall}
									InputProps={{
										inputProps: {
											maxLength: 50,
										},
									}}
								/>
							);
						} else {
							const hoverableSegmentHtml = wrapWordsForHover(segment);
							return (
								<Typography
									key={`text-${index}`}
									variant='body2'
									component='span'
									dangerouslySetInnerHTML={{ __html: hoverableSegmentHtml }}
									sx={{
										fontSize: isMobileSizeSmall ? '0.75rem' : '0.9rem',
										fontFamily: LEARNER_TEXT_FONT_FAMILY,
										color: questionTextColor,
										'&, & *': {
											color: `${questionTextColor} !important`,
											fontFamily: `${LEARNER_TEXT_FONT_FAMILY} !important`,
										},
										'& .pronounceable-word': {
											cursor: enableWordAssist ? 'pointer' : 'default',
											borderRadius: '0.2rem',
											padding: 0,
											margin: 0,
											transition: 'background-color 0.15s ease',
										},
										'& .pronounceable-word:hover': {
											backgroundColor: enableWordAssist ? 'rgba(1, 67, 90, 0.14)' : 'transparent',
										},
									}}
								/>
							);
						}
					})}
				</TextContainer>
				<WordAssistPopper
					open={Boolean(anchorEl) && enableWordAssist}
					anchorEl={anchorEl}
					activeWord={activeWord}
					wordInfo={wordInfo}
					isLoadingWordInfo={isLoadingWordInfo}
					onPopperMouseOut={handlePopperMouseOut}
				/>

				{showWordBank && (
					<Box
						sx={{
							mt: compactTop ? '1.5rem' : '5rem',
							mb: '2rem',
						}}>
						<Box
							sx={{
								display: 'flex',
								flexDirection: 'column',
								minHeight: '3rem',
								boxShadow: '0 10px 24px rgba(0,0,0,0.08)',
								borderRadius: '0.85rem',
								background: 'rgba(255,255,255,0.78)',
								backdropFilter: 'blur(8px)',
								border: '1px solid rgba(1, 67, 90, 0.12)',
								width: '100%',
								padding: '1.75rem 1rem',
							}}>
							<Box sx={{ width: '100%', mb: 1.5 }}>
								<Typography
									variant='h6'
									sx={{
										fontSize: isMobileSizeSmall ? '0.85rem' : '1rem',
										fontWeight: 600,
										color: theme.palette.primary.main,
										fontFamily: LEARNER_TEXT_FONT_FAMILY,
									}}>
									Word bank
								</Typography>
								{(() => {
									const hint = getWordBankHint(blankValuePairs?.length ?? 0);
									return (
										<>
											<Typography
												variant='body2'
												sx={{
													mt: 0.5,
													color: 'text.secondary',
													fontSize: isMobileSizeSmall ? '0.75rem' : '0.85rem',
													fontFamily: LEARNER_TEXT_FONT_FAMILY,
													lineHeight: 1.5,
												}}>
												{hint.en}
											</Typography>
											<Typography
												variant='body2'
												sx={{
													mt: 0.25,
													color: theme.textColor?.primary?.main,
													fontSize: isMobileSizeSmall ? '0.75rem' : '0.85rem',
													fontFamily: LEARNER_TEXT_FONT_FAMILY,
													lineHeight: 1.5,
												}}>
												{hint.tr}
											</Typography>
										</>
									);
								})()}
							</Box>
							<Box
								sx={{
									display: 'flex',
									justifyContent: 'space-between',
									alignItems: 'center',
									width: '100%',
								}}>
								<Box sx={{ display: 'flex', flexWrap: 'wrap' }}>
									{hints?.map((hint, index) => {
										return (
											<Box
												key={index}
												sx={{
													border: '1px solid rgba(1, 67, 90, 0.18)',
													padding: '0.25rem 0.5rem',
													margin: '0.25rem 0.35rem 0.5rem 0.35rem',
													borderRadius: '0.5rem',
													backgroundColor: 'rgba(1, 67, 90, 0.06)',
													boxShadow: '0 2px 6px rgba(0,0,0,0.06)',
												}}>
												{revealWordBankValues ? (
													<Typography
														variant='body2'
														sx={{ fontSize: isMobileSizeSmall ? '0.75rem' : '0.9rem', fontFamily: LEARNER_TEXT_FONT_FAMILY }}>
														{hint}
													</Typography>
												) : (
													<Typography sx={{ fontSize: isMobileSizeSmall ? '0.75rem' : '0.9rem', fontFamily: LEARNER_TEXT_FONT_FAMILY }}>
														*****
													</Typography>
												)}
											</Box>
										);
									})}
								</Box>
								{!isReviewMode && (
									<Box>
										<Tooltip title={showHiddenBlankValues ? 'Hide Possible Answers' : 'See Possible Answers'} placement='top' arrow>
											<IconButton onClick={() => setShowHiddenBlankValues(!showHiddenBlankValues)}>
												{showHiddenBlankValues ? (
													<VisibilityOff fontSize={isMobileSizeSmall ? 'small' : 'medium'} />
												) : (
													<Visibility fontSize={isMobileSizeSmall ? 'small' : 'medium'} />
												)}
											</IconButton>
										</Tooltip>
									</Box>
								)}
							</Box>
						</Box>
					</Box>
				)}

				{isLessonCompleted && lessonType !== LessonType.PRACTICE_LESSON && (
					<Box sx={{ margin: isMobileSize ? '2rem 0 1rem 0' : '3rem 0 1rem 0', width: '100%' }}>
						<Box>
							<Typography variant='h6' sx={{ fontSize: isMobileSize ? '0.85rem' : '1rem' }}>
								Correct Text
							</Typography>
						</Box>
						<Box
							sx={{
								boxShadow: '0 0.1rem 0.4rem 0.2rem rgba(0,0,0,0.3)',
								borderRadius: '0.35rem',
								margin: '0.5rem 0',
								padding: '1rem',
							}}>
							<TextContainer isMobileSizeSmall={isMobileSizeSmall}>
								{textSegments?.map((segment, index) => {
									const match = segment.match(/___(\d+)___/);
									if (match) {
										const blankIndex = parseInt(match[1], 10) - 1;
										const correctValue = blankValuePairs[blankIndex]?.value;
										return (
											<Typography
												key={`correct-${blankIndex}`}
												variant='body2'
												component='span'
												sx={{
													color: 'green',
													fontWeight: 600,
													border: '0.075rem solid green',
													padding: '0.25rem',
													margin: '0 0.15rem',
													borderRadius: '0.35rem',
													fontSize: isMobileSize ? '0.75rem' : '0.9rem',
												}}>
												{correctValue}
											</Typography>
										);
									} else {
										return (
											<Typography
												key={`correct-text-${index}`}
												variant='body2'
												component='span'
												sx={{ fontSize: isMobileSize ? '0.75rem' : '0.9rem' }}>
												{segment}
											</Typography>
										);
									}
								})}
							</TextContainer>
						</Box>
					</Box>
				)}
			</Column>
		</Container>
	);
};

export default FillInTheBlanksTyping;
