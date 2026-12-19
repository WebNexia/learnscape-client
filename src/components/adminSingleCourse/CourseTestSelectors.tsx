import { useContext, useEffect, useState } from 'react';
import { Box, FormControl, InputLabel, MenuItem, Select, Typography } from '@mui/material';
import { OrganisationContext } from '../../contexts/OrganisationContextProvider';
import { MediaQueryContext } from '../../contexts/MediaQueryContextProvider';
import { CourseTestRecord } from '../../interfaces/test';
import { testService } from '../../services/testService';
import CustomCancelButton from '../forms/customButtons/CustomCancelButton';

const CourseTestSelectors = ({ testIds, onChange }: { testIds: string[]; onChange: (testIds: string[]) => void }) => {
	const { orgId } = useContext(OrganisationContext);
	const { isSmallScreen, isRotatedMedium } = useContext(MediaQueryContext);
	const isMobileSize = isSmallScreen || isRotatedMedium;
	const [tests, setTests] = useState<CourseTestRecord[]>([]);

	useEffect(() => {
		if (!orgId) return;
		let cancelled = false;
		void (async () => {
			const response = await testService.list(orgId, true);
			const published = response.data.data || [];
			const extras: CourseTestRecord[] = [];
			for (const id of testIds) {
				if (!id || published.some((test) => test._id === id) || extras.some((test) => test._id === id)) continue;
				try {
					const one = await testService.get(id);
					extras.push({ ...one.data.data, title: `${one.data.data.title} (unpublished)` });
				} catch {
					// The linked test is no longer available. It can be removed on save.
				}
			}
			if (!cancelled) setTests([...published, ...extras]);
		})();
		return () => {
			cancelled = true;
		};
	}, [orgId, testIds.join(',')]);

	const available = tests.filter((test) => !testIds.includes(test._id) && !test.title.endsWith('(unpublished)'));

	return (
		<Box sx={{ display: 'grid', gap: 1.25 }}>
			<Typography variant={isMobileSize ? 'body2' : 'h6'} sx={{ fontSize: isMobileSize ? '0.75rem' : '1rem' }}>
				Course Tests
			</Typography>
			<FormControl sx={{ width: isMobileSize ? '100%' : '18rem' }} size='small'>
				<InputLabel sx={{ fontSize: isMobileSize ? '0.75rem' : '0.85rem' }}>Add a test</InputLabel>
				<Select
					label='Add a test'
					value=''
					sx={{ fontSize: isMobileSize ? '0.75rem' : '0.85rem' }}
					onChange={(event) => {
						const id = String(event.target.value);
						if (id && !testIds.includes(id)) onChange([...testIds, id]);
					}}>
					<MenuItem value='' sx={{ fontSize: isMobileSize ? '0.75rem' : '0.85rem' }}>
						Choose a test
					</MenuItem>
					{available.map((test) => (
						<MenuItem key={test._id} value={test._id} sx={{ fontSize: isMobileSize ? '0.75rem' : '0.85rem' }}>
							{test.title}
						</MenuItem>
					))}
				</Select>
			</FormControl>
			{testIds.map((id) => {
				const test = tests.find((item) => item._id === id);
				return (
					<Box
						key={id}
						sx={{
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'space-between',
							gap: 1,
							px: 1.25,
							py: 0.75,
							border: '1px solid',
							borderColor: 'divider',
							borderRadius: 1,
						}}>
						<Typography sx={{ fontSize: isMobileSize ? '0.75rem' : '0.85rem' }}>{test?.title || 'Test'}</Typography>
						<CustomCancelButton type='button' onClick={() => onChange(testIds.filter((item) => item !== id))}>
							Remove
						</CustomCancelButton>
					</Box>
				);
			})}
		</Box>
	);
};

export default CourseTestSelectors;
