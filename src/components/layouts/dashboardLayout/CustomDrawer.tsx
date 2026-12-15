import { Box, Drawer, Typography } from '@mui/material';
import theme from '../../../themes';
import SidebarBtn from './SidebarBtn';
import SidebarGroupedMenu from './SidebarGroupedMenu';
import { useNavigate } from 'react-router-dom';
import { useContext, useState } from 'react';
import { UserAuthContext } from '../../../contexts/UserAuthContextProvider';
import { MediaQueryContext } from '../../../contexts/MediaQueryContextProvider';
import { PageName, Roles, isLearnerRole } from '../../../interfaces/enums';
import {
	AssignmentIndRounded,
	Ballot,
	CalendarMonth,
	CreditCard,
	Email,
	FilePresent,
	Folder,
	ForumOutlined,
	Groups,
	LibraryAddCheck,
	LibraryBooks,
	PeopleAltOutlined,
	QuizOutlined,
	FactCheck,
	Settings,
	VideoCall,
	Insights,
	AssessmentOutlined,
} from '@mui/icons-material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import { useAuth } from '../../../hooks/useAuth';

interface CustomDrawerProps {
	isDrawerOpen: boolean;
	setIsDrawerOpen: React.Dispatch<React.SetStateAction<boolean>>;
	hasUnreadMessages: boolean;
}

const CustomDrawer = ({ isDrawerOpen, setIsDrawerOpen, hasUnreadMessages }: CustomDrawerProps) => {
	const navigate = useNavigate();
	const { user } = useContext(UserAuthContext);
	const { hasAdminAccess, canAccessPayments, canAccessAnalytics } = useAuth();
	const { isMobilePortrait } = useContext(MediaQueryContext);

	const currentPage = window.location.pathname?.includes('admin')
		? window.location.pathname?.split('/')?.[2]?.charAt(0)?.toUpperCase() + window.location.pathname?.split('/')?.[2]?.slice(1)
		: window.location.pathname?.split?.('/')?.[1]?.charAt?.(0)?.toUpperCase?.() + window.location.pathname?.split?.('/')?.[1]?.slice(1);

	const [selectedPage, setSelectedPage] = useState<string>(currentPage);

	const navigateWithPage = (pageName: string, path: string) => {
		setSelectedPage(pageName);
		navigate(path);
		setIsDrawerOpen(false); // Close drawer after navigation
	};
	return (
		<Drawer
			open={isDrawerOpen}
			onClose={() => setIsDrawerOpen(false)}
			variant='temporary'
			anchor='left'
			ModalProps={{
				keepMounted: true, // Better mobile performance
			}}
			PaperProps={{
				sx: {
					width: '8.5rem',
					backgroundColor: hasAdminAccess
						? theme.bgColor?.adminSidebar
						: user?.role === Roles.INSTRUCTOR
							? theme.bgColor?.instructorSidebar
							: theme.bgColor?.learnerSidebar,
					touchAction: 'pan-y', // Enable touch scrolling on iOS
					WebkitTapHighlightColor: 'transparent', // Remove iOS tap highlight
				},
			}}>
			<Box
				sx={{
					display: 'flex',
					flexDirection: 'column',
					justifyContent: 'flex-start',
					alignItems: 'center',
					width: '100%',
					minHeight: '100vh',
					position: 'relative',
				}}>
				<Box
					sx={{
						display: 'flex',
						alignItems: 'center',
						height: '1rem',
						marginBottom: '0.25rem',
					}}>
				</Box>
				<Box
					sx={{
						flexGrow: 1,
						overflowY: isMobilePortrait && isLearnerRole(user?.role) ? 'hidden' : 'auto',
						width: '100%',
						overflowX: 'hidden',
						height: isMobilePortrait && isLearnerRole(user?.role) ? 'auto' : '50vh',
					}}>
					<Box
						sx={{
							display: 'flex',
							flexDirection: 'column',
							alignItems: 'center',
							marginBottom: '0.5rem',
							width: '8.5rem',
						}}>
						<img
							src={user?.imageUrl || 'https://img.sportsbookreview.com/images/avatars/default-avatar.jpg'}
							alt='user_profile_pic'
							style={{
								height: '4rem',
								width: '4rem',
								borderRadius: '50%',
								marginBottom: '0.5rem',
								objectFit: 'cover',
							}}
						/>
						<Typography variant='body2' sx={{ color: theme.textColor?.common.main }}>
							{user?.username}
						</Typography>
						<Box
							sx={{
								display: 'flex',
								flexDirection: 'column',
								justifyContent: 'flex-start',
								alignItems: 'stretch',
								width: '100%',
								marginTop: '1rem',
							}}>
							{hasAdminAccess && (
								<>
									<SidebarBtn
										btnText='Dashboard'
										IconName={DashboardIcon}
										onClick={() => navigateWithPage(PageName.ADMIN_DASHBOARD, `/admin/dashboard`)}
										active={selectedPage === PageName.ADMIN_DASHBOARD}
									/>
									<SidebarBtn
										btnText='Users'
										IconName={PeopleAltOutlined}
										onClick={() => navigateWithPage(PageName.ADMIN_USERS, `/admin/users`)}
										active={selectedPage === PageName.ADMIN_USERS}
									/>
									<SidebarGroupedMenu
										mainBtnText='Courses'
										mainIconName={LibraryBooks}
										mainPath='/admin/courses'
										mainIsActive={
											(selectedPage === PageName.ADMIN_COURSES ||
												(window.location.pathname?.includes('/admin/course') && window.location.pathname?.includes('/forms'))) &&
											selectedPage !== PageName.ADMIN_LESSONS &&
											!window.location.pathname?.includes('/admin/lesson-edit') &&
											selectedPage !== PageName.ADMIN_QUESTIONS &&
											selectedPage !== PageName.ADMIN_DOCUMENTS &&
											selectedPage !== PageName.ADMIN_QUIZ_SUBMISSIONS
										}
										subMenuItems={[
											{
												btnText: 'Courses',
												IconName: LibraryBooks,
												path: '/admin/courses',
												isActive:
													(selectedPage === PageName.ADMIN_COURSES ||
														(window.location.pathname?.includes('/admin/course') && window.location.pathname?.includes('/forms'))) &&
													selectedPage !== PageName.ADMIN_QUIZ_SUBMISSIONS,
											},
											{
												btnText: 'Lessons',
												IconName: AssignmentIndRounded,
												path: '/admin/lessons',
												isActive: selectedPage === PageName.ADMIN_LESSONS,
											},
											{
												btnText: 'Questions',
												IconName: QuizOutlined,
												path: '/admin/questions',
												isActive: selectedPage === PageName.ADMIN_QUESTIONS,
											},
											{
												btnText: 'Documents',
												IconName: FilePresent,
												path: '/admin/documents',
												isActive: selectedPage === PageName.ADMIN_DOCUMENTS,
											},
											{
												btnText: 'Submissions',
												IconName: LibraryAddCheck,
												path: '/admin/submissions',
												isActive: selectedPage === PageName.ADMIN_QUIZ_SUBMISSIONS,
											},
											{
												btnText: 'Tests',
												IconName: FactCheck,
												path: '/admin/tests',
												isActive:
													selectedPage === PageName.ADMIN_TESTS ||
													window.location.pathname.includes('/admin/tests') ||
													window.location.pathname.includes('/admin/test-edit') ||
													window.location.pathname.includes('/admin/test-submissions') ||
													window.location.pathname.includes('/admin/check-test'),
											},
										]}
										onNavigate={(path) => {
											const pageName = path.includes('tests')
												? PageName.ADMIN_TESTS
												: path.includes('submissions')
												? PageName.ADMIN_QUIZ_SUBMISSIONS
												: path.includes('courses')
													? PageName.ADMIN_COURSES
													: path.includes('lessons')
														? PageName.ADMIN_LESSONS
														: path.includes('questions')
															? PageName.ADMIN_QUESTIONS
															: path.includes('documents')
																? PageName.ADMIN_DOCUMENTS
																: '';
											navigateWithPage(pageName, path);
										}}
									/>
									{(selectedPage === PageName.ADMIN_LESSONS || window.location.pathname?.includes('/admin/lesson-edit')) && (
										<SidebarBtn
											btnText='Lessons'
											IconName={AssignmentIndRounded}
											onClick={() => navigateWithPage(PageName.ADMIN_LESSONS, `/admin/lessons`)}
											active={selectedPage === PageName.ADMIN_LESSONS}
										/>
									)}
									{selectedPage === PageName.ADMIN_QUESTIONS && (
										<SidebarBtn
											btnText='Questions'
											IconName={QuizOutlined}
											onClick={() => navigateWithPage(PageName.ADMIN_QUESTIONS, `/admin/questions`)}
											active={selectedPage === PageName.ADMIN_QUESTIONS}
										/>
									)}
									{selectedPage === PageName.ADMIN_DOCUMENTS && (
										<SidebarBtn
											btnText='Documents'
											IconName={FilePresent}
											onClick={() => navigateWithPage(PageName.ADMIN_DOCUMENTS, `/admin/documents`)}
											active={selectedPage === PageName.ADMIN_DOCUMENTS}
										/>
									)}
									{selectedPage === PageName.ADMIN_QUIZ_SUBMISSIONS && (
										<SidebarBtn
											btnText='Submissions'
											IconName={LibraryAddCheck}
											onClick={() => navigateWithPage(PageName.ADMIN_QUIZ_SUBMISSIONS, `/admin/submissions`)}
											active={selectedPage === PageName.ADMIN_QUIZ_SUBMISSIONS}
										/>
									)}
									{(selectedPage === PageName.ADMIN_TESTS ||
										window.location.pathname.includes('/admin/tests') ||
										window.location.pathname.includes('/admin/test-edit') ||
										window.location.pathname.includes('/admin/test-submissions') ||
										window.location.pathname.includes('/admin/check-test')) && (
										<SidebarBtn
											btnText='Tests'
											IconName={FactCheck}
											onClick={() => navigateWithPage(PageName.ADMIN_TESTS, `/admin/tests`)}
											active
										/>
									)}
									<SidebarBtn
										btnText='Calendar'
										IconName={CalendarMonth}
										onClick={() => navigateWithPage(PageName.CALENDAR, `/admin/calendar`)}
										active={selectedPage === PageName.CALENDAR}
									/>
									<SidebarBtn
										btnText='Messages'
										IconName={Email}
										onClick={() => navigateWithPage(PageName.ADMIN_MESSAGES, `/admin/messages`)}
										active={selectedPage === PageName.ADMIN_MESSAGES}
										hasUnreadMessages={hasUnreadMessages}
									/>
									<SidebarBtn
										btnText='Community'
										IconName={Groups}
										onClick={() => navigateWithPage(PageName.ADMIN_COMMUNITY, `/admin/community`)}
										active={selectedPage === PageName.ADMIN_COMMUNITY}
									/>
									<SidebarBtn
										btnText='Resources'
										IconName={Folder}
										onClick={() => navigateWithPage('Resources', `/admin/resources`)}
										active={window.location.pathname?.includes('/admin/resources')}
									/>
									<SidebarBtn
										btnText='Forms'
										IconName={Ballot}
										onClick={() => navigateWithPage(PageName.ADMIN_FORMS, `/admin/forms`)}
										active={selectedPage === PageName.ADMIN_FORMS && !window.location.pathname?.includes('/admin/course')}
									/>
									<SidebarBtn
										btnText='Level Test'
										IconName={AssessmentOutlined}
										onClick={() => navigateWithPage(PageName.ADMIN_LEVEL_TEST, `/admin/level-test`)}
										active={
											selectedPage === PageName.ADMIN_LEVEL_TEST ||
											window.location.pathname?.includes('/admin/level-test')
										}
									/>
									<SidebarBtn
										btnText='Consultancy'
										IconName={VideoCall}
										onClick={() => navigateWithPage(PageName.ADMIN_CONSULTATIONS, `/admin/consultations`)}
										active={selectedPage === PageName.ADMIN_CONSULTATIONS || window.location.pathname?.includes('/admin/consultations')}
									/>
									<SidebarBtn
										btnText='Clubs'
										IconName={ForumOutlined}
										onClick={() => navigateWithPage('Clubs', `/admin/clubs`)}
										active={selectedPage === 'Clubs' || window.location.pathname?.includes('/admin/clubs')}
									/>
									{canAccessPayments && (
										canAccessAnalytics ? (
											<SidebarGroupedMenu
												mainBtnText='Payments'
												mainIconName={CreditCard}
												mainPath='/admin/payments'
												mainIsActive={selectedPage === PageName.ADMIN_PAYMENTS || selectedPage === PageName.ADMIN_ANALYTICS || window.location.pathname?.includes('/admin/payments')}
												subMenuItems={[
													{
														btnText: 'Payments',
														IconName: CreditCard,
														path: '/admin/payments',
														isActive: selectedPage === PageName.ADMIN_PAYMENTS && !window.location.pathname?.includes('/analytics'),
													},
													{
														btnText: 'Analytics',
														IconName: Insights,
														path: '/admin/payments/analytics',
														isActive: selectedPage === PageName.ADMIN_ANALYTICS || window.location.pathname?.includes('/admin/payments/analytics'),
													},
												]}
												onNavigate={(path) => {
													const pageName = path.includes('analytics') ? PageName.ADMIN_ANALYTICS : PageName.ADMIN_PAYMENTS;
													navigateWithPage(pageName, path);
												}}
											/>
										) : (
											<SidebarBtn
												btnText='Payments'
												IconName={CreditCard}
												onClick={() => navigateWithPage(PageName.ADMIN_PAYMENTS, `/admin/payments`)}
												active={selectedPage === PageName.ADMIN_PAYMENTS}
											/>
										)
									)}
								</>
							)}
							{isLearnerRole(user?.role) && (
								<>
									<SidebarBtn
										btnText='Dashboard'
										IconName={DashboardIcon}
										onClick={() => navigateWithPage(PageName.DASHBOARD, `/dashboard`)}
										active={selectedPage === PageName.DASHBOARD}
									/>
									<SidebarBtn
										btnText='Courses'
										IconName={LibraryBooks}
										onClick={() => navigateWithPage(PageName.COURSES, `/courses`)}
										active={selectedPage === PageName.COURSES}
									/>
									<SidebarBtn
										btnText='Submissions'
										IconName={LibraryAddCheck}
										onClick={() => navigateWithPage(PageName.SUBMISSIONS, `/submissions`)}
										active={selectedPage === PageName.SUBMISSIONS}
									/>
									<SidebarBtn
										btnText='Calendar'
										IconName={CalendarMonth}
										onClick={() => navigateWithPage(PageName.CALENDAR, `/calendar`)}
										active={selectedPage === PageName.CALENDAR}
									/>
									<SidebarBtn
										btnText='Messages'
										IconName={Email}
										onClick={() => navigateWithPage(PageName.MESSAGES, `/messages`)}
										active={selectedPage === PageName.MESSAGES}
										hasUnreadMessages={hasUnreadMessages}
									/>
									<SidebarBtn
										btnText='Community'
										IconName={Groups}
										onClick={() => navigateWithPage(PageName.COMMUNITY, `/community`)}
										active={selectedPage === PageName.COMMUNITY}
									/>
									<SidebarBtn
										btnText='Resources'
										IconName={Folder}
										onClick={() => navigateWithPage('Resources', `/resources`)}
										active={window.location.pathname?.includes('/resources')}
									/>
									<SidebarBtn
										btnText='Settings'
										IconName={Settings}
										onClick={() => navigateWithPage(PageName.SETTINGS, `/settings`)}
										active={selectedPage === PageName.SETTINGS}
									/>
								</>
							)}
							{user?.role === Roles.INSTRUCTOR && (
								<>
									<SidebarBtn
										btnText='Dashboard'
										IconName={DashboardIcon}
										onClick={() => navigateWithPage(PageName.INSTRUCTOR_DASHBOARD, `/instructor/dashboard`)}
										active={selectedPage === PageName.INSTRUCTOR_DASHBOARD}
									/>
									<SidebarGroupedMenu
										mainBtnText='Courses'
										mainIconName={LibraryBooks}
										mainPath='/instructor/courses'
										mainIsActive={
											(selectedPage === PageName.INSTRUCTOR_COURSES ||
												(window.location.pathname?.includes('/instructor/course') && window.location.pathname?.includes('/forms'))) &&
											selectedPage !== PageName.INSTRUCTOR_LESSONS &&
											!window.location.pathname?.includes('/instructor/lesson-edit') &&
											selectedPage !== PageName.INSTRUCTOR_QUESTIONS &&
											selectedPage !== PageName.INSTRUCTOR_DOCUMENTS &&
											selectedPage !== PageName.INSTRUCTOR_SUBMISSIONS
										}
										subMenuItems={[
											{
												btnText: 'Courses',
												IconName: LibraryBooks,
												path: '/instructor/courses',
												isActive:
													(selectedPage === PageName.INSTRUCTOR_COURSES ||
														(window.location.pathname?.includes('/instructor/course') && window.location.pathname?.includes('/forms'))) &&
													selectedPage !== PageName.INSTRUCTOR_SUBMISSIONS,
											},
											{
												btnText: 'Lessons',
												IconName: AssignmentIndRounded,
												path: '/instructor/lessons',
												isActive: selectedPage === PageName.INSTRUCTOR_LESSONS,
											},
											{
												btnText: 'Questions',
												IconName: QuizOutlined,
												path: '/instructor/questions',
												isActive: selectedPage === PageName.INSTRUCTOR_QUESTIONS,
											},
											{
												btnText: 'Documents',
												IconName: FilePresent,
												path: '/instructor/documents',
												isActive: selectedPage === PageName.INSTRUCTOR_DOCUMENTS,
											},
											{
												btnText: 'Submissions',
												IconName: LibraryAddCheck,
												path: '/instructor/submissions',
												isActive: selectedPage === PageName.INSTRUCTOR_SUBMISSIONS,
											},
											{
												btnText: 'Tests',
												IconName: FactCheck,
												path: '/instructor/tests',
												isActive:
													selectedPage === PageName.INSTRUCTOR_TESTS ||
													window.location.pathname.includes('/instructor/tests') ||
													window.location.pathname.includes('/instructor/test-edit') ||
													window.location.pathname.includes('/instructor/test-submissions') ||
													window.location.pathname.includes('/instructor/check-test'),
											},
										]}
										onNavigate={(path) => {
											const pageName = path.includes('tests')
												? PageName.INSTRUCTOR_TESTS
												: path.includes('submissions')
												? PageName.INSTRUCTOR_SUBMISSIONS
												: path.includes('courses')
													? PageName.INSTRUCTOR_COURSES
													: path.includes('lessons')
														? PageName.INSTRUCTOR_LESSONS
														: path.includes('questions')
															? PageName.INSTRUCTOR_QUESTIONS
															: path.includes('documents')
																? PageName.INSTRUCTOR_DOCUMENTS
																: '';
											navigateWithPage(pageName, path);
										}}
									/>

									{(selectedPage === PageName.INSTRUCTOR_LESSONS || window.location.pathname?.includes('/instructor/lesson-edit')) && (
										<SidebarBtn
											btnText='Lessons'
											IconName={AssignmentIndRounded}
											onClick={() => navigateWithPage(PageName.INSTRUCTOR_LESSONS, `/instructor/lessons`)}
											active={selectedPage === PageName.INSTRUCTOR_LESSONS}
										/>
									)}
									{selectedPage === PageName.INSTRUCTOR_QUESTIONS && (
										<SidebarBtn
											btnText='Questions'
											IconName={QuizOutlined}
											onClick={() => navigateWithPage(PageName.INSTRUCTOR_QUESTIONS, `/instructor/questions`)}
											active={selectedPage === PageName.INSTRUCTOR_QUESTIONS}
										/>
									)}
									{selectedPage === PageName.INSTRUCTOR_DOCUMENTS && (
										<SidebarBtn
											btnText='Documents'
											IconName={FilePresent}
											onClick={() => navigateWithPage(PageName.INSTRUCTOR_DOCUMENTS, `/instructor/documents`)}
											active={selectedPage === PageName.INSTRUCTOR_DOCUMENTS}
										/>
									)}
									{selectedPage === PageName.INSTRUCTOR_SUBMISSIONS && (
										<SidebarBtn
											btnText='Submissions'
											IconName={LibraryAddCheck}
											onClick={() => navigateWithPage(PageName.INSTRUCTOR_SUBMISSIONS, `/instructor/submissions`)}
											active={selectedPage === PageName.INSTRUCTOR_SUBMISSIONS}
										/>
									)}
									{(selectedPage === PageName.INSTRUCTOR_TESTS ||
										window.location.pathname.includes('/instructor/tests') ||
										window.location.pathname.includes('/instructor/test-edit') ||
										window.location.pathname.includes('/instructor/test-submissions') ||
										window.location.pathname.includes('/instructor/check-test')) && (
										<SidebarBtn
											btnText='Tests'
											IconName={FactCheck}
											onClick={() => navigateWithPage(PageName.INSTRUCTOR_TESTS, `/instructor/tests`)}
											active
										/>
									)}
									<SidebarBtn
										btnText='Forms'
										IconName={Ballot}
										onClick={() => navigateWithPage(PageName.INSTRUCTOR_FORMS, `/instructor/forms`)}
										active={selectedPage === PageName.INSTRUCTOR_FORMS && !window.location.pathname?.includes('/instructor/course')}
									/>
									<SidebarBtn
										btnText='Calendar'
										IconName={CalendarMonth}
										onClick={() => navigateWithPage(PageName.INSTRUCTOR_EVENTS, `/instructor/calendar`)}
										active={selectedPage === PageName.INSTRUCTOR_EVENTS}
									/>
									<SidebarBtn
										btnText='Messages'
										IconName={Email}
										onClick={() => navigateWithPage(PageName.INSTRUCTOR_MESSAGES, `/instructor/messages`)}
										active={selectedPage === PageName.INSTRUCTOR_MESSAGES}
									/>
									<SidebarBtn
										btnText='Community'
										IconName={Groups}
										onClick={() => navigateWithPage(PageName.INSTRUCTOR_COMMUNITY, `/instructor/community`)}
										active={selectedPage === PageName.INSTRUCTOR_COMMUNITY}
									/>
									<SidebarBtn
										btnText='Resources'
										IconName={Folder}
										onClick={() => navigateWithPage('Resources', `/instructor/resources`)}
										active={window.location.pathname?.includes('/instructor/resources')}
									/>
									<SidebarBtn
										btnText='Settings'
										IconName={Settings}
										onClick={() => navigateWithPage(PageName.INSTRUCTOR_SETTINGS, `/instructor/settings`)}
										active={selectedPage === PageName.INSTRUCTOR_SETTINGS || window.location.pathname?.includes('/instructor/settings')}
									/>
								</>
							)}
						</Box>
					</Box>
				</Box>
			</Box>
		</Drawer>
	);
};

export default CustomDrawer;
