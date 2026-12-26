import { createContext, ReactNode, useEffect, useState, useRef } from 'react';
import { useQueryClient, useQuery } from 'react-query';
import axios from '@utils/axiosInstance';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth, bindFirebaseClientToImpersonation, impersonationAuth } from '../firebase';
import {
	ensureImpersonationPersistence,
	impersonationAuthReady,
	isImpersonationSessionActive,
	isImpersonationStartInProgress,
	markImpersonationAuthReady,
	setImpersonationSessionActive,
	setImpersonationStartInProgress,
	signInImpersonation,
	signOutImpersonation,
} from '../utils/impersonationSession';
import { User } from '../interfaces/user';
import { Roles, isLearnerRole } from '../interfaces/enums';
import { useNavigate, useLocation } from 'react-router-dom';
import { UserCoursesIdsWithCourseIds } from './UserCourseLessonDataContextProvider';
import { shouldFetchLearnerEnrollmentList } from '../utils/learnerEnrollmentDataRoutes';
import { resetWordAssistPreference } from '../utils/wordAssistPreference';
import {
	clearLearnerSessionId,
	shouldForceNewLearnerSession,
	getLearnerSessionId,
} from '../utils/learnerSession';
import { registerLearnerSessionOnServer } from '../utils/registerLearnerSession';
import LearnerSessionSupersededDialog from '../components/auth/LearnerSessionSupersededDialog';

interface UserAuthContextTypes {
	user?: User | undefined;
	userId: string;
	firebaseUserId: string;
	isAuthReady: boolean;
	setUser: React.Dispatch<React.SetStateAction<User | undefined>>;
	setUserId: React.Dispatch<React.SetStateAction<string>>;
	fetchUserData: (userId: string, skipIfSignup?: boolean) => Promise<void>;
	signOut: () => Promise<void>;
	setSkipFetchDuringSignup: (skip: boolean) => void;
	userCourseData: UserCoursesIdsWithCourseIds[] | undefined;
	isImpersonating: boolean;
	startImpersonation: (customToken: string) => Promise<void>;
	stopImpersonation: () => Promise<void>;
}

export interface UserAuthContextProviderProps {
	children: ReactNode;
}

export const UserAuthContext = createContext<UserAuthContextTypes>({
	user: undefined,
	userId: '',
	firebaseUserId: '',
	isAuthReady: false,
	setUser: () => {},
	setUserId: () => {},
	fetchUserData: async () => {},
	signOut: async () => {},
	setSkipFetchDuringSignup: () => {},
	userCourseData: undefined,
	isImpersonating: false,
	startImpersonation: async () => {},
	stopImpersonation: async () => {},
});

const UserAuthContextProvider = (props: UserAuthContextProviderProps) => {
	const base_url = import.meta.env.VITE_SERVER_BASE_URL;
	const navigate = useNavigate();
	const { pathname } = useLocation();

	const [user, setUser] = useState<User>();
	const [userId, setUserId] = useState<string>('');
	const [firebaseUserId, setFirebaseUserId] = useState<string>('');
	const [isAuthReady, setIsAuthReady] = useState(false);
	const [isImpersonating, setIsImpersonating] = useState(false);
	const [userCourseData, setUserCourseData] = useState<UserCoursesIdsWithCourseIds[] | undefined>(undefined);
	const skipFetchDuringSignupRef = useRef<boolean>(false);
	const isFetchingUserDataRef = useRef<boolean>(false);
	const fetchUserDataInFlightRef = useRef<Promise<void> | null>(null);
	const isLoginInProgressRef = useRef<boolean>(false);
	const lastAuthHandlerUidRef = useRef<string | null>(null);
	const lastAuthHandlerAtRef = useRef<number>(0);
	const queryClient = useQueryClient();
	const fetchUserDataRef = useRef<(firebaseUserId: string, skipIfSignup?: boolean) => Promise<void>>(async () => {});
	const stopImpersonationRef = useRef(false);

	// Custom function to update ref
	const setSkipFetchDuringSignupWithRef = (skip: boolean) => {
		skipFetchDuringSignupRef.current = skip;
	};

	// Navigation logic - only redirect on initial login, not on page refresh
	useEffect(() => {
		// Only navigate if we're on the auth page or root (initial login)
		const currentPath = window.location.pathname;
		const isOnAuthPage = currentPath === '/auth' || currentPath === '/';

		if (!user || !isOnAuthPage) return;

		// Admin, owner, and super-admin all go to admin dashboard
		const hasAdminAccess = user.role === Roles.ADMIN || user.role === Roles.OWNER || user.role === Roles.SUPER_ADMIN;
		if (hasAdminAccess) {
			navigate('/admin/dashboard', { replace: true });
		} else if (isLearnerRole(user.role)) {
			navigate('/courses', { replace: true });
		} else if (user.role === Roles.INSTRUCTOR) {
			navigate('/instructor/dashboard', { replace: true });
		}
	}, [user, navigate]);

	useEffect(() => {
		const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
			await Promise.race([
				impersonationAuthReady,
				new Promise((resolve) => setTimeout(resolve, 4000)),
			]);
			// A restored impersonation session owns the UI. The owner stays signed in underneath it.
			if (isImpersonationSessionActive()) {
				return;
			}

			if (currentUser) {
				// Block unverified email/password sessions from becoming an app login.
				// (Verification link flow uses oobCode and does not need a persisted session.)
				try {
					await currentUser.reload();
				} catch {
					/* reload optional; fall through to emailVerified check */
				}
				if (!currentUser.emailVerified) {
					// Signup creates an unverified Firebase user briefly; do not sign them out
					// until Auth.tsx finishes Mongo create + verification email + its own signOut.
					if (skipFetchDuringSignupRef.current) {
						setIsAuthReady(true);
						return;
					}
					await signOut(auth);
					localStorage.removeItem('sessionTimestamp');
					clearLearnerSessionId();
					resetWordAssistPreference();
					setUser(undefined);
					setUserId('');
					setFirebaseUserId('');
					setIsAuthReady(true);
					return;
				}

				const now = Date.now();
				if (
					lastAuthHandlerUidRef.current === currentUser.uid &&
					now - lastAuthHandlerAtRef.current < 500
				) {
					return;
				}
				lastAuthHandlerUidRef.current = currentUser.uid;
				lastAuthHandlerAtRef.current = now;
				let sessionTimestamp = localStorage.getItem('sessionTimestamp');
				const currentTime = Date.now();
				const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000; // 7 days in milliseconds

				// If no timestamp, set it now (first login or after clearing storage)
				if (!sessionTimestamp) {
					localStorage.setItem('sessionTimestamp', currentTime.toString());
					sessionTimestamp = currentTime.toString();
					resetWordAssistPreference();
				}

				// Now check expiry
				if (currentTime - parseInt(sessionTimestamp) > SESSION_DURATION) {
					await signOut(auth);
					localStorage.removeItem('sessionTimestamp');
					clearLearnerSessionId();
					resetWordAssistPreference();
					console.warn('Session expired');
					window.location.href = '/auth';
					return;
				}

				setFirebaseUserId(currentUser.uid);
				isLoginInProgressRef.current = true;
				try {
					// Only fetch user data if we don't already have it for this Firebase user
					if (!user || user.firebaseUserId !== currentUser.uid) {
						await fetchUserDataRef.current(currentUser.uid, skipFetchDuringSignupRef.current);
					}
				} catch (error) {
					console.error('Failed to fetch user data:', error);
				} finally {
					// Reset login in progress flag after a delay
					setTimeout(() => {
						isLoginInProgressRef.current = false;
					}, 500);
					setIsAuthReady(true);
				}
			} else {
				lastAuthHandlerUidRef.current = null;
				lastAuthHandlerAtRef.current = 0;
				// Only clear user state if we're not in the middle of a login process
				if (!isLoginInProgressRef.current && !isFetchingUserDataRef.current) {
					setUser(undefined);
					setUserId('');
					setFirebaseUserId('');
				}
				setIsAuthReady(true);
			}
		});

		return () => unsubscribe();
	}, []); // Remove skipFetchDuringSignup from dependencies since we're using ref

	const learnerNeedsEnrollmentList =
		isLearnerRole(user?.role) && shouldFetchLearnerEnrollmentList(pathname);

	// React Query for userCourseData (learners: defer until routes that need enrollments — lighter sign-in)
	const { data: userCourseDataFromQuery } = useQuery<UserCoursesIdsWithCourseIds[]>(
		['userCourseData', userId],
		async () => {
			if (!userId) return [];
			const response = await axios.get(`${base_url}/usercourses/user/${userId}`);

			return response.data.response || [];
		},
		{
			enabled: !!userId && learnerNeedsEnrollmentList,
			staleTime: 5 * 60 * 1000, // 5 minutes
			cacheTime: 10 * 60 * 1000, // 10 minutes
			refetchOnWindowFocus: false,
		}
	);

	// Sync React Query enrollment list into context; clear when logged out or data cleared
	useEffect(() => {
		if (userCourseDataFromQuery !== undefined) {
			setUserCourseData(userCourseDataFromQuery);
		} else if (!userId) {
			setUserCourseData(undefined);
		}
	}, [userCourseDataFromQuery, userId]);

	const fetchUserData = async (firebaseUserId: string, skipIfSignup?: boolean) => {
		// Skip fetching if signup is in progress
		if (skipIfSignup || skipFetchDuringSignupRef.current) {
			return;
		}

		// Skip fetching if we already have the user data for this Firebase ID AND userId is set
		if (user && user.firebaseUserId === firebaseUserId && userId && !shouldForceNewLearnerSession()) {
			return;
		}

		if (fetchUserDataInFlightRef.current) {
			return fetchUserDataInFlightRef.current;
		}

		const fetchPromise = (async () => {
		isFetchingUserDataRef.current = true;

		try {
			const maxAttempts = 3;
			let lastError: unknown;

			for (let attempt = 1; attempt <= maxAttempts; attempt++) {
				try {
					const responseUserData = await axios.get(`${base_url}/users/${firebaseUserId}`);
					const userData = responseUserData.data.data[0];

					if (userData && userData._id) {
						// Impersonation must not replace the learner's single-device session.
						if (
							!isImpersonationSessionActive() &&
							isLearnerRole(userData.role) &&
							(shouldForceNewLearnerSession() || !getLearnerSessionId())
						) {
							await registerLearnerSessionOnServer();
						}

						setUser(userData);
						setUserId(userData._id);
						queryClient.setQueryData('userData', userData);
						return;
					}

					throw new Error('Invalid user data received');
				} catch (error: unknown) {
					lastError = error;
					const axiosError = error as { code?: string; response?: { status?: number; data?: unknown } };
					const isRetryable =
						!axiosError.response ||
						axiosError.code === 'ERR_NETWORK' ||
						axiosError.code === 'ECONNABORTED' ||
						axiosError.response?.status === 401 ||
						axiosError.response?.status === 503;

					console.error(`❌ Failed to fetch user data (attempt ${attempt}/${maxAttempts}):`, error);
					console.error('❌ Error response:', axiosError.response?.data);
					console.error('❌ Error status:', axiosError.response?.status);

					if (!isRetryable || attempt === maxAttempts) {
						break;
					}

					await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
				}
			}

			throw lastError instanceof Error ? lastError : new Error('Failed to fetch user data');
		} finally {
			isFetchingUserDataRef.current = false;
		}
		})();

		fetchUserDataInFlightRef.current = fetchPromise;

		try {
			await fetchPromise;
		} finally {
			if (fetchUserDataInFlightRef.current === fetchPromise) {
				fetchUserDataInFlightRef.current = null;
			}
		}
	};

	fetchUserDataRef.current = fetchUserData;

	useEffect(() => {
		let unsubscribe = () => {};
		let cancelled = false;

		(async () => {
			try {
				await ensureImpersonationPersistence();
			} catch (error) {
				console.error('Impersonation auth persistence failed:', error);
			}
			if (cancelled) {
				markImpersonationAuthReady();
				return;
			}

			unsubscribe = onAuthStateChanged(impersonationAuth, async (impersonatedUser) => {
				const restoredSession = !!impersonatedUser && !isImpersonationStartInProgress();
				if (restoredSession) {
					setImpersonationSessionActive(true);
					setIsImpersonating(true);
					bindFirebaseClientToImpersonation(true);
				} else if (!isImpersonationStartInProgress()) {
					bindFirebaseClientToImpersonation(false);
				}
				markImpersonationAuthReady();
				if (!restoredSession) return;

				try {
					await fetchUserDataRef.current(impersonatedUser.uid);
				} catch (error) {
					console.error('Failed to open impersonated account:', error);
					await signOutImpersonation().catch(() => undefined);
					setIsImpersonating(false);
					const owner = auth.currentUser;
					if (owner) {
						await fetchUserDataRef.current(owner.uid);
					}
				} finally {
					setIsAuthReady(true);
				}
			});
		})();

		return () => {
			cancelled = true;
			unsubscribe();
		};
	}, []);

	const startImpersonation = async (customToken: string) => {
		setImpersonationStartInProgress(true);
		try {
			const impersonatedUser = await signInImpersonation(customToken);
			setIsImpersonating(true);
			queryClient.clear();
			setUserCourseData(undefined);
			await fetchUserData(impersonatedUser.uid);
			navigate('/courses', { replace: true });
		} catch (error) {
			setImpersonationSessionActive(false);
			setIsImpersonating(false);
			await signOutImpersonation().catch(() => undefined);
			const owner = auth.currentUser;
			if (owner) {
				await fetchUserData(owner.uid).catch(() => undefined);
			}
			throw error;
		} finally {
			setImpersonationStartInProgress(false);
		}
	};

	const stopImpersonation = async () => {
		if (stopImpersonationRef.current) return;
		stopImpersonationRef.current = true;
		try {
			await signOutImpersonation();
			setIsImpersonating(false);
			queryClient.clear();
			setUserCourseData(undefined);
			const owner = auth.currentUser;
			if (owner) {
				await fetchUserData(owner.uid);
				navigate('/admin/users', { replace: true });
			} else {
				navigate('/auth', { replace: true });
			}
		} finally {
			stopImpersonationRef.current = false;
		}
	};

	const signOutUser = async () => {
		setImpersonationSessionActive(false);
		setIsImpersonating(false);
		await signOutImpersonation().catch(() => undefined);
		await signOut(auth);
		localStorage.removeItem('sessionTimestamp');
		clearLearnerSessionId();
		resetWordAssistPreference();
		sessionStorage.removeItem('activeChatId');
		setUser(undefined);
		setUserId('');
		setFirebaseUserId('');
		setUserCourseData(undefined);
		queryClient.clear();
	};

	return (
		<UserAuthContext.Provider
			value={{
				user,
				userId,
				firebaseUserId,
				isAuthReady,
				setUser,
				setUserId,
				fetchUserData,
				signOut: signOutUser,
				setSkipFetchDuringSignup: setSkipFetchDuringSignupWithRef,
				userCourseData,
				isImpersonating,
				startImpersonation,
				stopImpersonation,
			}}>
			<LearnerSessionSupersededDialog />
			{props.children}
		</UserAuthContext.Provider>
	);
};

export default UserAuthContextProvider;
