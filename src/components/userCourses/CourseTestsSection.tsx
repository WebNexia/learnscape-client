import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Typography } from '@mui/material';
import CustomSubmitButton from '../forms/customButtons/CustomSubmitButton';
import { CourseTestSlot } from '../../interfaces/test';
import { testService } from '../../services/testService';

const CourseTestsSection = ({ courseId, userCourseId }: { courseId: string; userCourseId: string }) => {
	const navigate = useNavigate();
	const [pre, setPre] = useState<CourseTestSlot | null>(null);
	const [post, setPost] = useState<CourseTestSlot | null>(null);

	useEffect(() => {
		void testService
			.courseSummary(courseId)
			.then((response) => {
				setPre(response.data.data.pre);
				setPost(response.data.data.post);
			})
			.catch(() => {
				setPre(null);
				setPost(null);
			});
	}, [courseId]);

	if (!pre && !post) return null;

	const open = (slot: CourseTestSlot) => {
		if (slot.submission?.resultToken) {
			navigate(`/test/${slot.slug}/r/${slot.submission.resultToken}`);
			return;
		}
		navigate(`/course/${courseId}/userCourseId/${userCourseId}/test/${slot.testId}`);
	};

	const card = (label: string, slot: CourseTestSlot | null) => {
		if (!slot) return null;
		const status = !slot.submission ? 'Start' : slot.submission.resultsReleased ? 'View result' : 'In review';
		return (
			<Box key={label} sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2, minWidth: 220 }}>
				<Typography variant='overline'>{label}</Typography>
				<Typography sx={{ mb: 1 }}>{slot.title}</Typography>
				<CustomSubmitButton type='button' onClick={() => open(slot)}>
					{status}
				</CustomSubmitButton>
			</Box>
		);
	};

	return (
		<Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', width: '85%', mt: '1.5rem' }}>
			{card('Pre-test', pre)}
			{card('Post-test', post)}
		</Box>
	);
};

export default CourseTestsSection;
