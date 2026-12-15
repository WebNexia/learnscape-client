import { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Box, DialogContent, Snackbar, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { ContentCopy, Delete, Edit, FactCheck, Visibility } from '@mui/icons-material';
import DashboardPagesLayout from '../components/layouts/dashboardLayout/DashboardPagesLayout';
import CustomDialog from '../components/layouts/dialog/CustomDialog';
import CustomDialogActions from '../components/layouts/dialog/CustomDialogActions';
import CustomTextField from '../components/forms/customFields/CustomTextField';
import CustomSubmitButton from '../components/forms/customButtons/CustomSubmitButton';
import CustomActionBtn from '../components/layouts/table/CustomActionBtn';
import { OrganisationContext } from '../contexts/OrganisationContextProvider';
import { useAuth } from '../hooks/useAuth';
import { CourseTestRecord } from '../interfaces/test';
import { plainQuestionText, testErrorMessage, testService } from '../services/testService';

const AdminTests = () => {
	const navigate = useNavigate();
	const { orgId } = useContext(OrganisationContext);
	const { isInstructor } = useAuth();
	const basePath = isInstructor ? '/instructor' : '/admin';
	const [tests, setTests] = useState<CourseTestRecord[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [createOpen, setCreateOpen] = useState(false);
	const [title, setTitle] = useState('');
	const [description, setDescription] = useState('');
	const [creating, setCreating] = useState(false);
	const [deleteTarget, setDeleteTarget] = useState<CourseTestRecord | null>(null);
	const [deleting, setDeleting] = useState(false);
	const [notice, setNotice] = useState('');

	const load = async () => {
		if (!orgId) return;
		setLoading(true);
		try {
			const response = await testService.list(orgId);
			setTests(response.data.data || []);
			setError('');
		} catch (loadError) {
			setError(testErrorMessage(loadError, 'Tests could not be loaded.'));
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		void load();
	}, [orgId]);

	const createTest = async () => {
		setCreating(true);
		try {
			const response = await testService.create(title.trim(), description.trim());
			navigate(`${basePath}/test-edit/test/${response.data.data._id}`);
		} catch (createError) {
			setNotice(testErrorMessage(createError, 'The test could not be created.'));
			setCreating(false);
		}
	};

	const copyLink = async (slug: string) => {
		await navigator.clipboard.writeText(`${window.location.origin}/test/${slug}`);
		setNotice('Public link copied.');
	};

	const remove = async () => {
		if (!deleteTarget) return;
		setDeleting(true);
		try {
			await testService.remove(deleteTarget._id);
			setTests((current) => current.filter((test) => test._id !== deleteTarget._id));
			setDeleteTarget(null);
		} catch (deleteError) {
			setNotice(testErrorMessage(deleteError));
		} finally {
			setDeleting(false);
		}
	};

	return (
		<DashboardPagesLayout pageName='Tests' customSettings={{ justifyContent: 'flex-start' }} showCopyRight={true}>
			<Box sx={{ width: '92%', mt: '1.5rem' }}>
				<Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, gap: 2 }}>
					<Typography sx={{ maxWidth: 640 }}>
						Tests are separate from lessons. Publish one, then attach it to a course as a pre-test or post-test, or share its link on its own.
					</Typography>
					<CustomSubmitButton type='button' onClick={() => setCreateOpen(true)}>
						New test
					</CustomSubmitButton>
				</Box>
				{error && <Alert severity='error'>{error}</Alert>}
				{loading ? (
					<Typography>Loading tests...</Typography>
				) : (
					<Table size='small'>
						<TableHead>
							<TableRow>
								<TableCell>Title</TableCell>
								<TableCell>Status</TableCell>
								<TableCell>Created by</TableCell>
								<TableCell align='right'>Questions</TableCell>
								<TableCell align='right'>Actions</TableCell>
							</TableRow>
						</TableHead>
						<TableBody>
							{tests.map((test) => (
								<TableRow key={test._id} hover>
									<TableCell>{test.title}</TableCell>
									<TableCell>{test.isPublished ? 'Published' : 'Draft'}</TableCell>
									<TableCell>{test.createdByName || '—'}</TableCell>
									<TableCell align='right'>{test.questionCount || 0}</TableCell>
									<TableCell align='right'>
										<CustomActionBtn
											title={test.canEdit ? 'Edit' : 'View'}
											icon={test.canEdit ? <Edit fontSize='small' /> : <Visibility fontSize='small' />}
											onClick={() => navigate(`${basePath}/test-edit/test/${test._id}`)}
										/>
										{test.canGrade && (
											<CustomActionBtn
												title='Submissions'
												icon={<FactCheck fontSize='small' />}
												onClick={() => navigate(`${basePath}/test-submissions/test/${test._id}`)}
											/>
										)}
										{test.isPublished && (
											<CustomActionBtn title='Copy public link' icon={<ContentCopy fontSize='small' />} onClick={() => void copyLink(test.slug)} />
										)}
										{test.canEdit && (
											<CustomActionBtn title='Delete' icon={<Delete fontSize='small' />} onClick={() => setDeleteTarget(test)} />
										)}
									</TableCell>
								</TableRow>
							))}
							{tests.length === 0 && (
								<TableRow>
									<TableCell colSpan={5}>No tests yet.</TableCell>
								</TableRow>
							)}
						</TableBody>
					</Table>
				)}
			</Box>
			<CustomDialog openModal={createOpen} closeModal={() => setCreateOpen(false)} title='New test' maxWidth='sm'>
				<DialogContent>
					<Box sx={{ display: 'grid', gap: 2, pt: 1 }}>
						<CustomTextField label='Title' value={title} onChange={(event) => setTitle(event.target.value)} fullWidth />
						<CustomTextField
							label='Description'
							value={description}
							required={false}
							onChange={(event) => setDescription(event.target.value)}
							fullWidth
							multiline
							rows={3}
							helperText='Staff only. Students do not see this.'
						/>
					</Box>
				</DialogContent>
				<CustomDialogActions
					onCancel={() => setCreateOpen(false)}
					onSubmit={() => void createTest()}
					submitBtnText='Create'
					disableBtn={creating || title.trim().length < 2}
					isSubmitting={creating}
				/>
			</CustomDialog>
			<CustomDialog openModal={!!deleteTarget} closeModal={() => setDeleteTarget(null)} title='Delete test' maxWidth='xs'>
				<DialogContent>
					<Typography variant='body2' sx={{ lineHeight: 1.7 }}>
						Delete {deleteTarget ? plainQuestionText(deleteTarget.title) : 'this test'}? This also removes its submissions. A test still attached to a course cannot be deleted.
					</Typography>
				</DialogContent>
				<CustomDialogActions
					onCancel={() => setDeleteTarget(null)}
					onDelete={() => void remove()}
					deleteBtn
					deleteBtnText='Delete'
					disableBtn={deleting}
					isDeleting={deleting}
				/>
			</CustomDialog>
			<Snackbar open={!!notice} autoHideDuration={4000} onClose={() => setNotice('')}>
				<Alert severity='info' onClose={() => setNotice('')}>
					{notice}
				</Alert>
			</Snackbar>
		</DashboardPagesLayout>
	);
};

export default AdminTests;
