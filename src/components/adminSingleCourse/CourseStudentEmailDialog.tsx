import {
	Alert,
	Box,
	Checkbox,
	CircularProgress,
	DialogContent,
	FormControlLabel,
	Chip,
	IconButton,
	Snackbar,
	Typography,
} from '@mui/material';
import { AttachFile, Close } from '@mui/icons-material';
import { useEffect, useMemo, useRef, useState } from 'react';
import axios from '@utils/axiosInstance';
import CustomDialog from '../layouts/dialog/CustomDialog';
import CustomDialogActions from '../layouts/dialog/CustomDialogActions';
import CustomTextField from '../forms/customFields/CustomTextField';
import CustomErrorMessage from '../forms/customFields/CustomErrorMessage';
import CustomSubmitButton from '../forms/customButtons/CustomSubmitButton';
import CustomCancelButton from '../forms/customButtons/CustomCancelButton';
import TinyMceEditor from '../richTextEditor/TinyMceEditor';
import { generateUniqueId } from '../../utils/uniqueIdGenerator';
import { emailEditorScope } from '../../utils/editorImageScopes';
import { deleteAllEditorImagesInScope } from '../../utils/editorImageStorage';

type Recipient = {
	_id: string;
	name: string;
	email: string;
};

type Attachment = {
	filename: string;
	content: string;
	contentType: string;
	size: number;
};

const MAX_ATTACHMENTS = 5;
const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

const fileToBase64 = (file: File): Promise<string> =>
	new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.readAsDataURL(file);
		reader.onload = () => {
			const result = String(reader.result || '');
			resolve(result.split(',')[1] || '');
		};
		reader.onerror = () => reject(reader.error);
	});

const formatFileSize = (bytes: number) => {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${Math.round((bytes / 1024) * 10) / 10} KB`;
	return `${Math.round((bytes / (1024 * 1024)) * 10) / 10} MB`;
};

type CourseStudentEmailDialogProps = {
	open: boolean;
	courseId?: string;
	courseTitle?: string;
	initialSelectedIds: string[];
	onClose: () => void;
	onSent?: () => void;
};

const CourseStudentEmailDialog = ({
	open,
	courseId,
	courseTitle,
	initialSelectedIds,
	onClose,
	onSent,
}: CourseStudentEmailDialogProps) => {
	const [recipients, setRecipients] = useState<Recipient[]>([]);
	const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
	const [search, setSearch] = useState('');
	const [subject, setSubject] = useState('');
	const [loadingRecipients, setLoadingRecipients] = useState(false);
	const [sending, setSending] = useState(false);
	const [previewLoading, setPreviewLoading] = useState(false);
	const [previewOpen, setPreviewOpen] = useState(false);
	const [previewHtml, setPreviewHtml] = useState('');
	const [confirmOpen, setConfirmOpen] = useState(false);
	const [error, setError] = useState('');
	const [successOpen, setSuccessOpen] = useState(false);
	const [attachments, setAttachments] = useState<Attachment[]>([]);
	const editorRef = useRef<any>(null);
	const fileInputRef = useRef<HTMLInputElement>(null);
	const emailSessionScopeRef = useRef(emailEditorScope(generateUniqueId('course-email-')));
	const [emailSessionScope, setEmailSessionScope] = useState(emailSessionScopeRef.current);

	useEffect(() => {
		if (!open) {
			void deleteAllEditorImagesInScope(emailSessionScopeRef.current);
			return;
		}
		const nextScope = emailEditorScope(generateUniqueId('course-email-'));
		emailSessionScopeRef.current = nextScope;
		setEmailSessionScope(nextScope);
		setSearch('');
		setSubject(courseTitle ? `${courseTitle}` : '');
		setError('');
		setPreviewOpen(false);
		setPreviewHtml('');
		setConfirmOpen(false);
		setSuccessOpen(false);
		setAttachments([]);
		editorRef.current?.setContent('');
	}, [open, courseTitle]);

	useEffect(() => {
		if (!open || !courseId) return;
		let cancelled = false;
		const loadRecipients = async () => {
			setLoadingRecipients(true);
			setError('');
			try {
				const response = await axios.get(`/userCourses/course/${courseId}/email-recipients`);
				if (cancelled) return;
				const rows = (response.data?.recipients || []) as Recipient[];
				setRecipients(rows);
				const allowed = new Set(rows.map((row) => row._id));
				const preselected = initialSelectedIds.filter((id) => allowed.has(id));
				setSelectedIds(new Set(preselected));
			} catch (err: any) {
				if (!cancelled) {
					setError(err?.response?.data?.message || 'Students could not be loaded.');
					setRecipients([]);
					setSelectedIds(new Set());
				}
			} finally {
				if (!cancelled) setLoadingRecipients(false);
			}
		};
		void loadRecipients();
		return () => {
			cancelled = true;
		};
	}, [open, courseId, initialSelectedIds]);

	const visibleRecipients = useMemo(() => {
		const term = search.trim().toLowerCase();
		if (!term) return recipients;
		return recipients.filter(
			(row) => row.name.toLowerCase().includes(term) || row.email.toLowerCase().includes(term)
		);
	}, [recipients, search]);

	const allVisibleSelected =
		visibleRecipients.length > 0 && visibleRecipients.every((row) => selectedIds.has(row._id));

	const toggleStudent = (id: string) => {
		setSelectedIds((current) => {
			const next = new Set(current);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			return next;
		});
	};

	const toggleVisible = () => {
		setSelectedIds((current) => {
			const next = new Set(current);
			if (allVisibleSelected) {
				visibleRecipients.forEach((row) => next.delete(row._id));
			} else {
				visibleRecipients.forEach((row) => next.add(row._id));
			}
			return next;
		});
	};

	const editorContent = () => (editorRef.current ? editorRef.current.getContent() : '');

	const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
		const files = event.target.files;
		if (!files?.length) return;
		if (attachments.length + files.length > MAX_ATTACHMENTS) {
			setError(`Maximum ${MAX_ATTACHMENTS} attachments allowed.`);
			event.target.value = '';
			return;
		}

		const nextAttachments: Attachment[] = [];
		for (const file of Array.from(files)) {
			if (file.size > MAX_ATTACHMENT_BYTES) {
				setError(`File "${file.name}" exceeds 10MB size limit.`);
				continue;
			}
			try {
				nextAttachments.push({
					filename: file.name,
					content: await fileToBase64(file),
					contentType: file.type || 'application/octet-stream',
					size: file.size,
				});
			} catch {
				setError(`Failed to process file "${file.name}".`);
			}
		}
		setAttachments((current) => [...current, ...nextAttachments]);
		event.target.value = '';
	};

	const validate = () => {
		if (!selectedIds.size) {
			setError('Select at least one student.');
			return false;
		}
		if (!subject.trim()) {
			setError('Please enter a subject.');
			return false;
		}
		const content = editorContent();
		if (!content || content.trim() === '' || content === '<p><br></p>') {
			setError('Please enter email content.');
			return false;
		}
		return true;
	};

	const handlePreview = async () => {
		setError('');
		if (!subject.trim()) {
			setError('Please enter a subject.');
			return;
		}
		const content = editorContent();
		if (!content || content.trim() === '' || content === '<p><br></p>') {
			setError('Please enter email content.');
			return;
		}
		if (!courseId) return;
		setPreviewLoading(true);
		try {
			const response = await axios.post(`/userCourses/course/${courseId}/email-preview`, {
				subject: subject.trim(),
				body: content,
			});
			setPreviewHtml(response.data?.html || '');
			setPreviewOpen(true);
		} catch (err: any) {
			setError(err?.response?.data?.message || 'Preview could not be built.');
		} finally {
			setPreviewLoading(false);
		}
	};

	const handleSend = async () => {
		if (!courseId) return;
		setSending(true);
		setError('');
		try {
			await axios.post(`/userCourses/course/${courseId}/email`, {
				userIds: Array.from(selectedIds),
				subject: subject.trim(),
				body: editorContent(),
				attachments:
					attachments.length > 0
						? attachments.map((att) => ({
								filename: att.filename,
								content: att.content,
								contentType: att.contentType,
							}))
						: undefined,
			});
			setConfirmOpen(false);
			setSuccessOpen(true);
			onSent?.();
		} catch (err: any) {
			setConfirmOpen(false);
			setError(err?.response?.data?.message || 'Email could not be sent.');
		} finally {
			setSending(false);
		}
	};

	return (
		<>
			<CustomDialog
				openModal={open}
				closeModal={() => !sending && onClose()}
				title='Email students'
				maxWidth='md'
				disableDismiss={sending}>
				<DialogContent sx={{ pt: '0.5rem' }}>
					<Typography sx={{ fontSize: '0.8rem', color: 'text.secondary', mb: 1.5 }}>
						Select students from this course, then write the message. Each student gets a separate email, so they cannot see the other recipients. The message uses the company email template.
					</Typography>
					<CustomTextField
						size='small'
						required={false}
						label='Search students'
						value={search}
						onChange={(event) => setSearch(event.target.value)}
						sx={{ mb: 1 }}
					/>
					<Box
						sx={{
							border: '1px solid #e2e8f0',
							borderRadius: '0.4rem',
							maxHeight: '220px',
							overflowY: 'auto',
							mb: 1.5,
							px: 1,
						}}>
						{loadingRecipients ? (
							<Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
								<CircularProgress size={24} />
							</Box>
						) : recipients.length === 0 ? (
							<Typography sx={{ fontSize: '0.8rem', py: 2, px: 1 }}>No enrolled students with an email address.</Typography>
						) : (
							<>
								<FormControlLabel
									control={<Checkbox size='small' checked={allVisibleSelected} onChange={toggleVisible} />}
									label={
										<Typography sx={{ fontSize: '0.8rem' }}>
											{allVisibleSelected ? 'Clear visible students' : 'Select visible students'}
										</Typography>
									}
								/>
								{visibleRecipients.map((row) => (
									<Box key={row._id} sx={{ display: 'flex', alignItems: 'center' }}>
										<Checkbox
											size='small'
											checked={selectedIds.has(row._id)}
											onChange={() => toggleStudent(row._id)}
										/>
										<Typography sx={{ fontSize: '0.8rem' }}>
											{row.name} · {row.email}
										</Typography>
									</Box>
								))}
							</>
						)}
					</Box>
					<Typography sx={{ fontSize: '0.75rem', color: 'text.secondary', mb: 1.5 }}>
						{selectedIds.size} student{selectedIds.size === 1 ? '' : 's'} selected
					</Typography>
					<CustomTextField
						size='small'
						label='Subject'
						value={subject}
						onChange={(event) => setSubject(event.target.value)}
						InputProps={{ inputProps: { maxLength: 100 } }}
						sx={{ mb: 1.5 }}
					/>
					<TinyMceEditor
						key={emailSessionScope}
						initialValue=''
						height={280}
						editorRef={editorRef}
						imageScopedEntityId={emailSessionScope}
						handleEditorChange={() => setError('')}
					/>
					<Box sx={{ mt: 1.5 }}>
						<input ref={fileInputRef} type='file' multiple hidden onChange={(event) => void handleFileSelect(event)} />
						<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
							<IconButton
								size='small'
								onClick={() => fileInputRef.current?.click()}
								disabled={sending || attachments.length >= MAX_ATTACHMENTS}
								sx={{ color: 'primary.main' }}>
								<AttachFile />
							</IconButton>
							<Typography sx={{ fontSize: '0.8rem', color: 'text.secondary' }}>
								Add attachments (max 5 files, 10MB each)
							</Typography>
						</Box>
						{attachments.length > 0 && (
							<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
								{attachments.map((att, index) => (
									<Chip
										key={`${att.filename}-${index}`}
										label={`${att.filename} (${formatFileSize(att.size)})`}
										onDelete={() => setAttachments((current) => current.filter((_, itemIndex) => itemIndex !== index))}
										deleteIcon={<Close />}
										size='small'
										sx={{ fontSize: '0.75rem' }}
									/>
								))}
							</Box>
						)}
					</Box>
					{error && <CustomErrorMessage sx={{ mt: 1.5 }}>{error}</CustomErrorMessage>}
					<Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1.5, mt: 2 }}>
						<CustomCancelButton type='button' onClick={onClose} disabled={sending || previewLoading}>
							Cancel
						</CustomCancelButton>
						<CustomCancelButton type='button' onClick={() => void handlePreview()} disabled={sending || previewLoading}>
							{previewLoading ? 'Preview…' : 'Preview'}
						</CustomCancelButton>
						<CustomSubmitButton
							type='button'
							disabled={sending || previewLoading}
							onClick={() => {
								setError('');
								if (!validate()) return;
								setConfirmOpen(true);
							}}>
							Send
						</CustomSubmitButton>
					</Box>
				</DialogContent>
			</CustomDialog>

			<CustomDialog
				openModal={confirmOpen}
				closeModal={() => !sending && setConfirmOpen(false)}
				maxWidth='xs'
				title='Send this email?'
				disableDismiss={sending}>
				<DialogContent>
					<Typography variant='body2' sx={{ fontSize: '0.85rem', lineHeight: 1.6 }}>
						Send “{subject}” separately to {selectedIds.size} selected student{selectedIds.size === 1 ? '' : 's'}?
						{attachments.length ? ` ${attachments.length} attachment${attachments.length === 1 ? '' : 's'} will be included.` : ''}
					</Typography>
				</DialogContent>
				<CustomDialogActions
					onCancel={() => setConfirmOpen(false)}
					onSubmit={() => void handleSend()}
					cancelBtnText='Cancel'
					submitBtnText='Send'
					disableCancelBtn={sending}
					disableBtn={sending}
					isSubmitting={sending}
					actionSx={{ margin: '0 0.5rem 0.5rem 0' }}
				/>
			</CustomDialog>

			<CustomDialog openModal={previewOpen} closeModal={() => setPreviewOpen(false)} maxWidth='md'>
				<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 3, pt: 2, pb: 0 }}>
					<Typography sx={{ fontSize: { xs: '0.85rem', sm: '1.25rem' }, fontWeight: 500 }}>Email preview</Typography>
					<CustomCancelButton type='button' onClick={() => setPreviewOpen(false)}>
						Close
					</CustomCancelButton>
				</Box>
				<DialogContent>
					<Typography variant='body2' sx={{ fontSize: '0.8rem', mb: 1.5 }}>
						Subject: {subject}
					</Typography>
					<Box sx={{ height: '70vh', bgcolor: '#f1f5f9', borderRadius: '8px', overflow: 'hidden' }}>
						<iframe title='Email preview' sandbox='' srcDoc={previewHtml} style={{ width: '100%', height: '100%', border: 0, background: '#f1f5f9' }} />
					</Box>
				</DialogContent>
			</CustomDialog>

			<Snackbar
				open={successOpen}
				autoHideDuration={2500}
				onClose={() => {
					setSuccessOpen(false);
					onClose();
				}}
				anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
				<Alert severity='success' variant='filled' sx={{ width: '100%', color: '#fff' }}>
					Email sent successfully!
				</Alert>
			</Snackbar>
		</>
	);
};

export default CourseStudentEmailDialog;
