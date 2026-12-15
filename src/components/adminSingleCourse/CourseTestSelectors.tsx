import { useContext, useEffect, useState } from 'react';
import { Box, FormControl, InputLabel, MenuItem, Select, Typography } from '@mui/material';
import { OrganisationContext } from '../../contexts/OrganisationContextProvider';
import { CourseTestRecord } from '../../interfaces/test';
import { testService } from '../../services/testService';

const CourseTestSelectors = ({
	preTestId,
	postTestId,
	onChange,
}: {
	preTestId: string;
	postTestId: string;
	onChange: (field: 'preTestId' | 'postTestId', value: string) => void;
}) => {
	const { orgId } = useContext(OrganisationContext);
	const [tests, setTests] = useState<CourseTestRecord[]>([]);

	useEffect(() => {
		if (!orgId) return;
		let cancelled = false;
		void (async () => {
			const response = await testService.list(orgId, true);
			const published = response.data.data || [];
			const extras: CourseTestRecord[] = [];
			for (const id of [preTestId, postTestId]) {
				if (!id || published.some((test) => test._id === id) || extras.some((test) => test._id === id)) continue;
				try {
					const one = await testService.get(id);
					extras.push({ ...one.data.data, title: `${one.data.data.title} (unpublished)` });
				} catch {
					// The linked test is no longer available. The select can be cleared on save.
				}
			}
			if (!cancelled) setTests([...published, ...extras]);
		})();
		return () => {
			cancelled = true;
		};
	}, [orgId, preTestId, postTestId]);

	const select = (field: 'preTestId' | 'postTestId', label: string, value: string) => (
		<FormControl fullWidth>
			<InputLabel>{label}</InputLabel>
			<Select label={label} value={value} onChange={(event) => onChange(field, String(event.target.value))}>
				<MenuItem value=''>None</MenuItem>
				{tests.map((test) => (
					<MenuItem
						key={test._id}
						value={test._id}
						disabled={
							(field === 'preTestId' ? test._id === postTestId : test._id === preTestId) ||
							(test.title.endsWith('(unpublished)') && test._id !== value)
						}>
						{test.title}
					</MenuItem>
				))}
			</Select>
		</FormControl>
	);

	return (
		<Box sx={{ display: 'grid', gap: 1.5 }}>
			<Typography variant='h6'>Pre-test and post-test</Typography>
			<Typography variant='body2'>
				These open on their own page. The same published test can be used on more than one course. Students see the result only after an instructor submits the grade and comment.
			</Typography>
			{select('preTestId', 'Pre-test', preTestId)}
			{select('postTestId', 'Post-test', postTestId)}
		</Box>
	);
};

export default CourseTestSelectors;
