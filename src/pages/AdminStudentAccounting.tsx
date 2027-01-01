import {
	Box,
	Checkbox,
	CircularProgress,
	FormControl,
	FormControlLabel,
	MenuItem,
	Select,
	Typography,
} from '@mui/material';
import DashboardPagesLayout from '../components/layouts/dashboardLayout/DashboardPagesLayout';
import AdminPageErrorBoundary from '../components/error/AdminPageErrorBoundary';
import CustomCancelButton from '../components/forms/customButtons/CustomCancelButton';
import CustomSubmitButton from '../components/forms/customButtons/CustomSubmitButton';
import CustomTextField from '../components/forms/customFields/CustomTextField';
import { useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from '@utils/axiosInstance';
import { MediaQueryContext } from '../contexts/MediaQueryContextProvider';
import theme from '../themes';
import { dateFormatter } from '../utils/dateFormatter';

type CourseBalance = {
	courseId: string;
	courseTitle: string;
	currency: string;
	price: number;
	paid: number;
	remaining: number;
	settled: boolean;
	isFree?: boolean;
	priceGbp?: number | null;
	paidGbp?: number | null;
	fxDate?: string | null;
	ownerShareType?: 'percent' | 'fixed' | null;
	ownerShareValue?: number | null;
	dueGbp?: number | null;
	ownerShareCollected?: boolean;
	ownerShareCollectedGbp?: number | null;
	ownerShareNote?: string;
};

type AccountingPayment = {
	_id: string;
	createdAt: string;
	amount: number;
	baseAmount?: number;
	currency: string;
	amountGbp?: number | null;
	fxDate?: string | null;
	status: string;
	isRefunded?: boolean;
	paymentType: string;
	paymentMethodLabel: string;
	manualNote?: string;
	courseTitle?: string;
};

type AccountingResponse = {
	student: {
		_id: string;
		firstName?: string;
		lastName?: string;
		email?: string;
	};
	courses: CourseBalance[];
	payments: AccountingPayment[];
	totalsGbp?: { due: number; collected: number };
};

type CourseDraft = {
	shareType: 'percent' | 'fixed';
	shareValue: string;
	collected: boolean;
	collectedGbp: string;
	note: string;
};

const formatMoney = (amount?: number | null, currency?: string) => {
	if (amount == null || !currency) return '—';
	return `${Number(amount).toLocaleString('tr-TR', { maximumFractionDigits: 2 })} ${currency.toUpperCase()}`;
};

const formatGbp = (amount?: number | null) => {
	if (amount == null) return '—';
	return `£${Number(amount).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const roundToCents = (value: number) => Math.round(value * 100) / 100;

const previewOwnerDueGbp = (course: CourseBalance, draft: CourseDraft) => {
	if (course.isFree) return 0;
	const value = Number(draft.shareValue);
	if (!Number.isFinite(value) || value < 0 || draft.shareValue === '') return course.dueGbp ?? null;
	if (draft.shareType === 'percent') {
		if (course.priceGbp == null) return null;
		return roundToCents(Number(course.priceGbp) * (value / 100));
	}
	return roundToCents(value);
};

const AdminStudentAccounting = () => {
	const { userId } = useParams();
	const navigate = useNavigate();
	const base_url = import.meta.env.VITE_SERVER_BASE_URL;
	const { isSmallScreen, isRotatedMedium } = useContext(MediaQueryContext);
	const isMobileSize = isSmallScreen || isRotatedMedium;

	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [data, setData] = useState<AccountingResponse | null>(null);
	const [drafts, setDrafts] = useState<Record<string, CourseDraft>>({});
	const [freeBusyCourseId, setFreeBusyCourseId] = useState('');
	const [savingCourseId, setSavingCourseId] = useState('');

	const loadAccounting = async (silent = false) => {
		if (!userId) return;
		if (!silent) setLoading(true);
		setError('');
		try {
			const response = await axios.get(`${base_url}/payments/admin/student-accounting/${userId}`);
			const payload = response.data as AccountingResponse;
			setData(payload);
			const nextDrafts: Record<string, CourseDraft> = {};
			(payload.courses || []).forEach((course) => {
				nextDrafts[course.courseId] = {
					shareType: course.ownerShareType === 'fixed' ? 'fixed' : 'percent',
					shareValue: course.ownerShareValue != null ? String(course.ownerShareValue) : '',
					collected: Boolean(course.ownerShareCollected),
					collectedGbp: course.ownerShareCollectedGbp != null ? String(course.ownerShareCollectedGbp) : '',
					note: course.ownerShareNote || '',
				};
			});
			setDrafts(nextDrafts);
		} catch (err: any) {
			setError(err?.response?.data?.message || 'Accounting details could not be loaded.');
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		void loadAccounting();
	}, [userId]);

	const studentName = useMemo(() => {
		const first = data?.student?.firstName || '';
		const last = data?.student?.lastName || '';
		return `${first} ${last}`.trim() || data?.student?.email || 'Student';
	}, [data]);

	const liveDueTotal = useMemo(() => {
		if (!data?.courses) return data?.totalsGbp?.due ?? null;
		return data.courses.reduce((sum, course) => {
			const draft = drafts[course.courseId];
			const due = draft ? previewOwnerDueGbp(course, draft) : course.dueGbp;
			return due == null ? sum : roundToCents(sum + Number(due));
		}, 0);
	}, [data, drafts]);

	const saveCourseFree = async (courseId: string, isFree: boolean) => {
		if (!userId) return;
		setFreeBusyCourseId(courseId);
		setError('');
		try {
			await axios.patch(`${base_url}/payments/admin/student-accounting/${userId}/courses/${courseId}/free`, { isFree });
			await loadAccounting(true);
		} catch (err: any) {
			setError(err?.response?.data?.message || 'Free status could not be updated.');
		} finally {
			setFreeBusyCourseId('');
		}
	};

	const saveCourseAccounting = async (courseId: string) => {
		if (!userId) return;
		const draft = drafts[courseId];
		if (!draft) return;
		setSavingCourseId(courseId);
		setError('');
		try {
			if (draft.shareValue !== '') {
				await axios.patch(
					`${base_url}/payments/admin/student-accounting/${userId}/courses/${courseId}/owner-share-rule`,
					{
						type: draft.shareType,
						value: draft.shareValue,
					}
				);
			}
			await axios.patch(`${base_url}/payments/admin/student-accounting/${userId}/courses/${courseId}/collected`, {
				collected: draft.collected,
				amountGbp: draft.collectedGbp,
				note: draft.note,
			});
			await loadAccounting(true);
		} catch (err: any) {
			setError(err?.response?.data?.message || 'Accounting details could not be saved.');
		} finally {
			setSavingCourseId('');
		}
	};

	return (
		<AdminPageErrorBoundary pageName='Student Accounting'>
			<DashboardPagesLayout pageName='Student Accounting' customSettings={{ justifyContent: 'flex-start' }} showCopyRight={true}>
				<Box sx={{ width: '100%', maxWidth: '1100px', margin: '0 auto', padding: isMobileSize ? '1rem' : '1.5rem' }}>
					<Box sx={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', mb: '1.25rem' }}>
						<Box>
							<Typography sx={{ fontWeight: 700, fontSize: isMobileSize ? '1rem' : '1.2rem' }}>{studentName}</Typography>
							<Typography sx={{ fontSize: isMobileSize ? '0.75rem' : '0.85rem' }}>{data?.student?.email}</Typography>
						</Box>
						<CustomCancelButton type='button' onClick={() => navigate('/admin/users')}>
							Back to users
						</CustomCancelButton>
					</Box>

					{loading ? (
						<Box sx={{ display: 'flex', justifyContent: 'center', py: '4rem' }}>
							<CircularProgress />
						</Box>
					) : (
						<>
							{error && (
								<Typography sx={{ color: 'error.main', mb: '1rem', fontSize: isMobileSize ? '0.75rem' : '0.85rem' }}>{error}</Typography>
							)}

							<Box
								sx={{
									padding: '0.85rem 1rem',
									borderRadius: '0.4rem',
									backgroundColor: theme.bgColor?.adminPaper,
									mb: '1.25rem',
									display: 'inline-block',
								}}>
								<Typography sx={{ fontSize: isMobileSize ? '0.8rem' : '0.9rem' }}>
									To collect: {formatGbp(liveDueTotal)}
								</Typography>
								<Typography sx={{ fontSize: isMobileSize ? '0.8rem' : '0.9rem' }}>
									Collected: {formatGbp(data?.totalsGbp?.collected)}
								</Typography>
							</Box>

							<Typography sx={{ fontWeight: 700, mb: '0.6rem' }}>Courses</Typography>
							{(data?.courses || []).length === 0 ? (
								<Typography sx={{ mb: '1.25rem', fontSize: isMobileSize ? '0.75rem' : '0.85rem' }}>No paid courses found.</Typography>
							) : (
								<Box sx={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', mb: '1.5rem' }}>
									{(data?.courses || []).map((course) => {
										const draft = drafts[course.courseId] || {
											shareType: 'percent' as const,
											shareValue: '',
											collected: false,
											collectedGbp: '',
											note: '',
										};
										const dueGbp = previewOwnerDueGbp(course, draft);
										return (
											<Box
												key={course.courseId}
												sx={{
													padding: '0.9rem',
													borderRadius: '0.4rem',
													boxShadow: '0 0.2rem 0.4rem rgba(0,0,0,0.12)',
													backgroundColor: '#fff',
												}}>
												<Typography sx={{ fontWeight: 700, mb: '0.35rem' }}>{course.courseTitle}</Typography>
												<Typography sx={{ fontSize: isMobileSize ? '0.75rem' : '0.85rem' }}>
													Price: {formatMoney(course.price, course.currency)} · {formatGbp(course.priceGbp)}
												</Typography>
												<Typography sx={{ fontSize: isMobileSize ? '0.75rem' : '0.85rem' }}>
													Paid: {formatMoney(course.paid, course.currency)} · {formatGbp(course.paidGbp)}
												</Typography>
												<Typography sx={{ fontSize: isMobileSize ? '0.75rem' : '0.85rem', mb: '0.35rem' }}>
													Remaining: {course.isFree ? 'Free' : formatMoney(course.remaining, course.currency)}
												</Typography>
												{course.fxDate && (
													<Typography sx={{ fontSize: '0.72rem', mb: '0.5rem' }}>FX date: {course.fxDate}</Typography>
												)}
												<FormControlLabel
													control={
														<Checkbox
															size='small'
															checked={Boolean(course.isFree)}
															disabled={freeBusyCourseId === course.courseId}
															onChange={(event) => void saveCourseFree(course.courseId, event.target.checked)}
														/>
													}
													label={<Typography sx={{ fontSize: isMobileSize ? '0.75rem' : '0.85rem' }}>Free</Typography>}
												/>
												<Box sx={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', mt: '0.5rem' }}>
													<FormControl size='small' sx={{ minWidth: isMobileSize ? '100%' : '140px' }}>
														<Select
															value={draft.shareType}
															onChange={(event) =>
																setDrafts((current) => ({
																	...current,
																	[course.courseId]: { ...draft, shareType: event.target.value as 'percent' | 'fixed' },
																}))
															}>
															<MenuItem value='percent'>Percent</MenuItem>
															<MenuItem value='fixed'>Fixed £</MenuItem>
														</Select>
													</FormControl>
													<CustomTextField
														size='small'
														type='number'
														required={false}
														label={draft.shareType === 'percent' ? 'Owner %' : 'Owner £'}
														value={draft.shareValue}
														onChange={(event) =>
															setDrafts((current) => ({
																...current,
																[course.courseId]: { ...draft, shareValue: event.target.value },
															}))
														}
														sx={{ minWidth: isMobileSize ? '100%' : '140px', marginBottom: 0 }}
													/>
												</Box>
												<Typography sx={{ fontWeight: 700, mt: '0.75rem', fontSize: isMobileSize ? '0.8rem' : '0.9rem' }}>
													To collect: {formatGbp(dueGbp)}
												</Typography>
												<FormControlLabel
													control={
														<Checkbox
															size='small'
															checked={draft.collected}
															onChange={(event) =>
																setDrafts((current) => ({
																	...current,
																	[course.courseId]: {
																		...draft,
																		collected: event.target.checked,
																		collectedGbp:
																			event.target.checked && !draft.collectedGbp && dueGbp != null
																				? String(dueGbp)
																				: draft.collectedGbp,
																	},
																}))
															}
														/>
													}
													label={<Typography sx={{ fontSize: isMobileSize ? '0.75rem' : '0.85rem' }}>Collected</Typography>}
												/>
												<Box sx={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', mt: '0.4rem' }}>
													<CustomTextField
														size='small'
														type='number'
														required={false}
														label='Collected £'
														value={draft.collectedGbp}
														onChange={(event) =>
															setDrafts((current) => ({
																...current,
																[course.courseId]: { ...draft, collectedGbp: event.target.value },
															}))
														}
														sx={{ minWidth: isMobileSize ? '100%' : '160px', marginBottom: 0 }}
													/>
													<CustomTextField
														size='small'
														required={false}
														label='Note'
														value={draft.note}
														onChange={(event) =>
															setDrafts((current) => ({
																...current,
																[course.courseId]: { ...draft, note: event.target.value },
															}))
														}
														sx={{ minWidth: isMobileSize ? '100%' : '220px', marginBottom: 0 }}
													/>
													<CustomSubmitButton
														type='button'
														disabled={savingCourseId === course.courseId}
														onClick={() => void saveCourseAccounting(course.courseId)}>
														{savingCourseId === course.courseId ? 'Saving...' : 'Save'}
													</CustomSubmitButton>
												</Box>
											</Box>
										);
									})}
								</Box>
							)}

							<Typography sx={{ fontWeight: 700, mb: '0.6rem' }}>Payments</Typography>
							{(data?.payments || []).length === 0 ? (
								<Typography sx={{ fontSize: isMobileSize ? '0.75rem' : '0.85rem' }}>No payments recorded for this student.</Typography>
							) : (
								<Box sx={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
									{(data?.payments || []).map((payment) => (
										<Box
											key={payment._id}
											sx={{
												padding: '0.75rem 0.9rem',
												borderRadius: '0.4rem',
												backgroundColor: theme.bgColor?.adminPaper,
											}}>
											<Typography sx={{ fontWeight: 700, fontSize: isMobileSize ? '0.8rem' : '0.9rem' }}>
												{payment.courseTitle || payment.paymentType} · {formatMoney(payment.baseAmount ?? payment.amount, payment.currency)} ·{' '}
												{formatGbp(payment.amountGbp)}
											</Typography>
											<Typography sx={{ fontSize: isMobileSize ? '0.72rem' : '0.8rem' }}>
												{dateFormatter(payment.createdAt)} · {payment.paymentMethodLabel}
												{payment.fxDate ? ` · FX ${payment.fxDate}` : ''}
												{payment.status !== 'succeeded' || payment.isRefunded ? ` · ${payment.isRefunded ? 'refunded' : payment.status}` : ''}
											</Typography>
											{payment.manualNote && (
												<Typography sx={{ fontSize: isMobileSize ? '0.72rem' : '0.8rem' }}>Note: {payment.manualNote}</Typography>
											)}
										</Box>
									))}
								</Box>
							)}
						</>
					)}
				</Box>
			</DashboardPagesLayout>
		</AdminPageErrorBoundary>
	);
};

export default AdminStudentAccounting;
