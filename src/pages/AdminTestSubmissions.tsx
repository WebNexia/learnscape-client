import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert, Box, Button, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { KeyboardBackspaceOutlined } from '@mui/icons-material';
import DashboardPagesLayout from '../components/layouts/dashboardLayout/DashboardPagesLayout';
import CustomSubmitButton from '../components/forms/customButtons/CustomSubmitButton';
import { useAuth } from '../hooks/useAuth';
import theme from '../themes';
import { testErrorMessage, testService } from '../services/testService';

interface SubmissionRow {
	_id: string;
	participantName: string;
	participantEmail: string;
	createdAt: string;
	resultsReleased: boolean;
	scoreRaw: number | null;
	scoreMax: number | null;
}

const AdminTestSubmissions = () => {
	const { testId } = useParams();
	const navigate = useNavigate();
	const { isInstructor } = useAuth();
	const basePath = isInstructor ? '/instructor' : '/admin';
	const [rows, setRows] = useState<SubmissionRow[]>([]);
	const [testTitle, setTestTitle] = useState('');
	const [error, setError] = useState('');

	useEffect(() => {
		if (!testId) return;
		void Promise.all([testService.get(testId), testService.submissions(testId)])
			.then(([testResponse, submissionsResponse]) => {
				setTestTitle(testResponse.data.data.title || '');
				setRows(submissionsResponse.data.data || []);
				setError('');
			})
			.catch((loadError) => setError(testErrorMessage(loadError, 'Submissions could not be loaded.')));
	}, [testId]);

	return (
		<DashboardPagesLayout pageName='Test submissions' customSettings={{ justifyContent: 'flex-start' }} showCopyRight={true}>
			<Box sx={{ width: '92%', mt: '1.5rem' }}>
				<Button
					variant='text'
					startIcon={<KeyboardBackspaceOutlined fontSize='small' />}
					onClick={() => testId && navigate(`${basePath}/test-edit/test/${testId}`)}
					sx={{
						'color': theme.textColor?.primary.main,
						'textTransform': 'inherit',
						'fontFamily': theme.fontFamily?.main,
						'mb': 1,
						':hover': { backgroundColor: 'transparent', textDecoration: 'underline' },
					}}>
					Back to test
				</Button>
				{testTitle && (
					<Typography variant='h6' sx={{ mb: 2, fontSize: '1.05rem' }}>
						{testTitle}
					</Typography>
				)}
				{error && <Alert severity='error'>{error}</Alert>}
				<Table size='small'>
					<TableHead>
						<TableRow>
							<TableCell>Name</TableCell>
							<TableCell>Email</TableCell>
							<TableCell>Submitted</TableCell>
							<TableCell>Status</TableCell>
							<TableCell align='right'>Score</TableCell>
							<TableCell />
						</TableRow>
					</TableHead>
					<TableBody>
						{rows.map((row) => (
							<TableRow key={row._id}>
								<TableCell>{row.participantName}</TableCell>
								<TableCell>{row.participantEmail}</TableCell>
								<TableCell>{new Date(row.createdAt).toLocaleString()}</TableCell>
								<TableCell>{row.resultsReleased ? 'Sent' : 'Waiting'}</TableCell>
								<TableCell align='right'>{row.resultsReleased ? `${row.scoreRaw ?? 0} / ${row.scoreMax ?? 0}` : '—'}</TableCell>
								<TableCell align='right'>
									<CustomSubmitButton type='button' onClick={() => navigate(`${basePath}/check-test/submission/${row._id}`)}>
										{row.resultsReleased ? 'View' : 'Grade'}
									</CustomSubmitButton>
								</TableCell>
							</TableRow>
						))}
						{!error && rows.length === 0 && (
							<TableRow>
								<TableCell colSpan={6}>No submissions yet.</TableCell>
							</TableRow>
						)}
					</TableBody>
				</Table>
				<Typography variant='body2' sx={{ mt: 2 }}>
					Students see the score, correct answers, and your comments only after you submit the final grade.
				</Typography>
			</Box>
		</DashboardPagesLayout>
	);
};

export default AdminTestSubmissions;
