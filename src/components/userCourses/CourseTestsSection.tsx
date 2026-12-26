import { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Typography } from '@mui/material';
import CustomSubmitButton from '../forms/customButtons/CustomSubmitButton';
import { CourseTestSlot } from '../../interfaces/test';
import { testService } from '../../services/testService';
import { MediaQueryContext } from '../../contexts/MediaQueryContextProvider';

const CourseTestsSection = ({
	courseId,
	userCourseId,
	preview = false,
}: {
	courseId: string;
	userCourseId: string;
	preview?: boolean;
}) => {
	const navigate = useNavigate();
	const { isSmallScreen, isRotatedMedium } = useContext(MediaQueryContext);
	const isMobileSize = isSmallScreen || isRotatedMedium;
	const [tests, setTests] = useState<CourseTestSlot[]>([]);
	const [error, setError] = useState('');

	useEffect(() => {
		if (!courseId) return;
		void testService
			.courseSummary(courseId)
			.then((response) => {
				setTests(response.data.data.tests || []);
				setError('');
			})
			.catch(() => {
				setTests([]);
				setError('Course tests could not be loaded.');
			});
	}, [courseId]);

	if (!tests.length && !error) return null;

	const openTest = (slot: CourseTestSlot) => {
		if (preview) {
			navigate(`/test/${slot.slug}`);
			return;
		}
		navigate(`/course/${courseId}/userCourseId/${userCourseId}/test/${slot.testId}`);
	};

	return (
		<Box sx={{ width: isMobileSize ? '90%' : '85%', mt: '0.65rem', mb: '1.75rem' }}>
			<Typography variant='h6' sx={{ mb: 1, fontSize: '1rem', textAlign: 'center' }}>
				Course tests
			</Typography>
			{error && <Typography sx={{ color: 'error.main', mb: 1, textAlign: 'center' }}>{error}</Typography>}
			<Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', justifyContent: 'center' }}>
				{tests.map((slot) => {
					const released = slot.submission?.resultsReleased === true && Boolean(slot.submission.resultToken);
					const resultPath = released ? `/test/${slot.slug}/r/${slot.submission?.resultToken}` : '';
					const startLabel = preview ? 'Open Test' : slot.submission ? 'In review' : 'Start';
					return (
						<Box
							key={slot.testId}
							sx={{
								p: 2,
								border: '1px solid',
								borderColor: 'divider',
								borderRadius: 2,
								minWidth: 220,
								maxWidth: 420,
								backgroundColor: '#fff',
								textAlign: 'center',
							}}>
							<Typography sx={{ mb: 1, fontWeight: 600 }}>{slot.title}</Typography>
							<Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', justifyContent: 'center' }}>
								{(!released || preview) && (
									<CustomSubmitButton type='button' onClick={() => openTest(slot)}>
										{startLabel}
									</CustomSubmitButton>
								)}
								{resultPath && (
									<CustomSubmitButton type='button' onClick={() => navigate(resultPath)}>
										See Result
									</CustomSubmitButton>
								)}
							</Box>
						</Box>
					);
				})}
			</Box>
		</Box>
	);
};

export default CourseTestsSection;
