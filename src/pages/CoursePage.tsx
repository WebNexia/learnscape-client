import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Box, Skeleton, Typography } from '@mui/material';
import { OpenInNew, PlayCircleOutline } from '@mui/icons-material';
import DashboardPagesLayout from '../components/layouts/dashboardLayout/DashboardPagesLayout';
import CoursePageBanner from '../components/layouts/coursePageBanner/CoursePageBanner';
import Chapters from '../components/userCourses/Chapters';
import { UserCourseLessonDataContext, UserCoursesIdsWithCourseIds } from '../contexts/UserCourseLessonDataContextProvider';
import { MediaQueryContext } from '../contexts/MediaQueryContextProvider';
import { UserAuthContext } from '../contexts/UserAuthContextProvider';
import DocumentViewer from '../components/documents/DocumentViewer';
import { getVideoThumbnailUrl } from '../utils/videoUrlUtils';
import { useUserLessonsForCourse } from '../hooks/useUserLessonsForCourse';
import { Roles } from '../interfaces/enums';
import CourseTestsSection from '../components/userCourses/CourseTestsSection';

const CoursePageLoadingState = ({ isMobileSize }: { isMobileSize: boolean }) => (
	<Box sx={{ width: isMobileSize ? '90%' : '85%', mt: '1.75rem', mb: '2rem' }}>
		<Typography
			variant='h6'
			sx={{
				mb: '1rem',
				color: 'text.primary',
				fontSize: isMobileSize ? '1rem' : '1.2rem',
				fontWeight: 600,
			}}>
			Preparing your course content...
		</Typography>

		<Box
			sx={{
				borderRadius: '1rem',
				overflow: 'hidden',
				border: '1px solid',
				borderColor: 'divider',
				backgroundColor: 'background.paper',
				p: isMobileSize ? '1rem' : '1.5rem',
				mb: '1.25rem',
			}}>
			<Skeleton variant='text' width={isMobileSize ? '80%' : '45%'} height={isMobileSize ? 34 : 44} />
			<Skeleton variant='text' width='95%' />
			<Skeleton variant='text' width='88%' />
			<Skeleton variant='rounded' height={isMobileSize ? 44 : 52} width={isMobileSize ? 130 : 180} sx={{ mt: '1rem' }} />
		</Box>

		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
			{Array.from({ length: 3 }).map((_, idx) => (
				<Box
					key={idx}
					sx={{
						borderRadius: '0.75rem',
						border: '1px solid',
						borderColor: 'divider',
						backgroundColor: 'background.paper',
						p: isMobileSize ? '0.65rem' : '0.85rem',
					}}>
					<Skeleton variant='text' width={isMobileSize ? '70%' : '35%'} height={30} />
					<Skeleton variant='rounded' height={isMobileSize ? 48 : 58} sx={{ mt: '0.35rem' }} />
				</Box>
			))}
		</Box>
	</Box>
);

const CoursePage = () => {
	const { userCoursesData, singleCourseUser, isCourseShellLoading } = useContext(UserCourseLessonDataContext);
	const { user } = useContext(UserAuthContext);
	const { courseId } = useParams();
	const presentationMode = user?.role === Roles.PRESENTATION;

	// Parallel userLessons prefetch (course shell cached via useLearnerCourseShell in context).
	useUserLessonsForCourse(courseId || '');

	const { isRotatedMedium, isSmallScreen } = useContext(MediaQueryContext);
	const isMobileSize = isRotatedMedium || isSmallScreen;

	const userCourseData: UserCoursesIdsWithCourseIds[] = userCoursesData || [];

	const currentUserCourse = userCourseData.find((data) => data.courseId === courseId && data.isActive !== false);
	const isCourseCompleted = currentUserCourse?.isCourseCompleted ?? false;
	const currentUserCourseId = currentUserCourse?.userCourseId;

	const isEnrollmentRemoved = useMemo(() => {
		const enrollment = userCourseData.find((data) => data.courseId === courseId);
		return enrollment != null && enrollment.isActive === false;
	}, [userCourseData, courseId]);

	const [isEnrolledStatus, setIsEnrolledStatus] = useState<boolean>(false);
	const [videoThumbnailLoadErrors, setVideoThumbnailLoadErrors] = useState<Record<string, boolean>>({});
	const documentsRef = useRef<HTMLDivElement>(null);
	const activeCourse = singleCourseUser && singleCourseUser._id === courseId ? singleCourseUser : null;
	const shouldShowLoadingState = isCourseShellLoading && !activeCourse;

	const courseMaterials = useMemo(
		() =>
			(activeCourse?.documents ?? []).filter(
				(doc) => doc && doc._id && typeof doc.documentUrl === 'string' && doc.documentUrl.trim() !== ''
			),
		[activeCourse?.documents]
	);
	const hasCourseMaterials = courseMaterials.length > 0 || (activeCourse?.documentIds?.length ?? 0) > 0;

	useEffect(() => {
		setIsEnrolledStatus(
			userCourseData?.some((data) => data.courseId === courseId && data.isActive !== false) || false
		);
	}, [courseId, userCourseData]);

	return (
		<DashboardPagesLayout pageName='Course' customSettings={{ justifyContent: 'flex-start' }} showCopyRight={true}>
			{shouldShowLoadingState && <CoursePageLoadingState isMobileSize={isMobileSize} />}
			{activeCourse && (
				<>
					<CoursePageBanner
						course={activeCourse}
						isEnrolledStatus={isEnrolledStatus}
						isEnrollmentRemoved={isEnrollmentRemoved}
						setIsEnrolledStatus={setIsEnrolledStatus}
						documentsRef={documentsRef}
						fromHomePage={false}
						userCourseId={currentUserCourseId}
						isCourseCompleted={isCourseCompleted}
					/>
					{isEnrolledStatus && currentUserCourseId && <CourseTestsSection courseId={courseId || ''} userCourseId={currentUserCourseId} />}
					<Chapters
						course={activeCourse}
						isEnrolledStatus={isEnrolledStatus}
						staffPreviewMode={presentationMode}
						staffPreviewBasePath={
							presentationMode && courseId && currentUserCourseId
								? `/course/${courseId}/userCourseId/${currentUserCourseId}`
								: undefined
						}
					/>
				</>
			)}
			{isEnrolledStatus && hasCourseMaterials && (
				<Box
					ref={documentsRef}
					sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', margin: '3rem 0 2rem 0', width: isMobileSize ? '90%' : '85%' }}>
					<DocumentViewer
						documents={courseMaterials.length > 0 ? courseMaterials : activeCourse?.documents || []}
						title='Course Materials'
						layout={isMobileSize ? 'list' : 'grid'}
						showTitle={true}
						inlinePDFs={true}
					/>
				</Box>
			)}
			{isEnrolledStatus && activeCourse?.videoURLs && activeCourse.videoURLs.filter((videoURL) => videoURL && videoURL.url && videoURL.url.trim() !== '' && videoURL.title && videoURL.title.trim() !== '').length > 0 && (
				<Box
					sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', margin: '2rem 0 4rem 0', width: isMobileSize ? '90%' : '85%' }}>
					<Typography variant='h5' sx={{ fontSize: isMobileSize ? '0.9rem' : undefined, mb: '1rem' }}>
						Course Videos
					</Typography>
					<Box
						sx={{
							display: 'grid',
							gridTemplateColumns: isMobileSize ? 'repeat(auto-fit, minmax(120px, 140px))' : 'repeat(auto-fit, minmax(200px, 240px))',
							gap: isMobileSize ? '1.5rem' : '1.5rem',
							width: '100%',
							justifyContent: 'center',
						}}>
						{activeCourse.videoURLs
							.filter((videoURL) => videoURL && videoURL.url && videoURL.url.trim() !== '' && videoURL.title && videoURL.title.trim() !== '')
							.map((videoURL, index) => {
								const thumbnailUrl = getVideoThumbnailUrl(videoURL.url);
								const shouldShowThumbnail = !!thumbnailUrl && !videoThumbnailLoadErrors[videoURL.url];

								return (
									<Box
										key={`${videoURL.url}-${index}`}
										component='a'
										href={videoURL.url}
										target='_blank'
										rel='noopener noreferrer'
										sx={{
											display: 'flex',
											flexDirection: 'column',
											width: '100%',
											textDecoration: 'none',
											color: 'inherit',
											borderRadius: '0.75rem',
											overflow: 'hidden',
											border: '1px solid',
											borderColor: 'divider',
											backgroundColor: 'background.paper',
											boxShadow: '0 2px 10px rgba(0, 0, 0, 0.06)',
											transition: 'transform 0.2s ease, box-shadow 0.2s ease',
											'&:hover': {
												transform: 'translateY(-2px)',
												boxShadow: '0 8px 20px rgba(0, 0, 0, 0.1)',
											},
										}}>
										{shouldShowThumbnail ? (
											<Box
												component='img'
												src={thumbnailUrl || undefined}
												alt={videoURL.title}
												onError={() =>
													setVideoThumbnailLoadErrors((prev) => ({
														...prev,
														[videoURL.url]: true,
													}))
												}
												sx={{
													width: '100%',
													aspectRatio: '16 / 9',
													objectFit: 'cover',
													backgroundColor: '#f3f4f6',
												}}
											/>
										) : (
											<Box
												sx={{
													width: '100%',
													aspectRatio: '16 / 9',
													display: 'flex',
													alignItems: 'center',
													justifyContent: 'center',
													flexDirection: 'column',
													gap: '0.4rem',
													background: 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)',
													color: 'white',
												}}>
												<PlayCircleOutline sx={{ fontSize: isMobileSize ? '2rem' : '2.5rem' }} />
											</Box>
										)}
										<Box
											sx={{
												display: 'flex',
												alignItems: 'center',
												justifyContent: 'space-between',
												gap: '0.75rem',
												padding: isMobileSize ? '0.75rem' : '0.9rem',
											}}>
											<Typography
												variant='body2'
												sx={{
													fontSize: isMobileSize ? '0.75rem' : '0.85rem',
													fontWeight: 500,
													lineHeight: 1.5,
													wordBreak: 'break-word',
												}}>
												{videoURL.title}
											</Typography>
											<OpenInNew sx={{ fontSize: isMobileSize ? '1rem' : '1.1rem', color: 'text.secondary', flexShrink: 0 }} />
										</Box>
									</Box>
								);
							})}
					</Box>
				</Box>
			)}
		</DashboardPagesLayout>
	);
};

export default CoursePage;
