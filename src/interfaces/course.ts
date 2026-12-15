import { ChapterLessonData } from '../pages/AdminCourseEditPage';
import { Document } from './document';

/** evergreen: start lessons right after enroll. cohort: lessons stay locked until course startingDate. */
export type CourseAccessTiming = 'evergreen' | 'cohort';

export const COURSE_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
export type CourseLevel = (typeof COURSE_LEVELS)[number];

/**
 * Ownership proof sent with landing page enrollment, which runs without a session.
 * The server accepts the account email for free courses and a Stripe payment
 * reference for paid ones.
 */
export interface CourseEnrollmentProof {
	email?: string;
	paymentIntentId?: string;
	/** 100% promo — enrolls without Stripe like a free course */
	promoCodeId?: string;
	firstName?: string;
	lastName?: string;
	phone?: string;
	countryCode?: string;
	/** Course group subdocument id. The server writes the current group name from this. */
	groupId?: string;
}

/** Public LP course-detail welcome modal. Missing flags fall back to video-only when a URL exists. */
export interface CourseIntroModal {
	showVideo: boolean;
	showContent: boolean;
	title: string;
	body: string;
}

/** Public LP detail: optional heading, rich HTML body, and/or featured image. */
export interface CourseLandingPageSection {
	title: string;
	body: string;
	/** Optional featured image shown on the public LP (sections can be image-only). */
	imageUrl?: string;
	/** Client-only list key; not sent to the API. */
	rowKey?: string;
}

export interface BaseCourse {
	_id: string;
	title: string;
	description: string;
	prices: Price[];
	/** Empty means 4% is added at checkout. 0 means no processing fee. */
	processingFeePercent?: number | null;
	/** Display-only list / "normal" prices. Checkout still uses `prices`. */
	originalPrices?: Price[];
	imageUrl: string;
	/** Landing page course detail: optional intro/trailer video (YouTube / Vimeo URL). */
	introVideoUrl?: string;
	/** LP course-detail welcome modal: video and/or designed info (timetable, notes). */
	introModal?: CourseIntroModal;
	/** Optional blocks below banner on public LP course detail (title + HTML body). */
	landingPageSections?: CourseLandingPageSection[];
	isActive: boolean;
	isArchived: boolean;
	createdAt: string;
	updatedAt: string;
	isExpired: boolean;
	capacity?: number | null;
	isCapacityFull?: boolean;
	isRegistrationClosedByAdmin?: boolean;
	/** Admin override: treat the course as full and open the waitlist. */
	isMarkedFullByAdmin?: boolean;
	/** Hide selling/list prices on the public course banner. */
	hidePrices?: boolean;
	/** Hidden from LP and regular learners; only test-learner accounts can take the course. */
	isTestCourse?: boolean;
	/** Listed nowhere on the landing site; the detail URL still works when published. */
	isDetailPageOnly?: boolean;
	showTestimonials?: boolean;
	activeEnrollmentCount?: number;
	clonedFromId?: string;
	clonedFromTitle?: string;
	cohortOfCourseId?: string;
	versionNote?: string;
	createdBy?: string;
	createdByName?: string;
	createdByImageUrl?: string;
	createdByRole?: string;
	updatedByName?: string;
	updatedByImageUrl?: string;
	updatedByRole?: string;
	publishedAt: string | null;
	instructor: Instructor;
	courseManagement: CourseManagement;
	/** Defaults to evergreen when omitted (legacy API payloads). */
	courseAccessTiming?: CourseAccessTiming;
	/** CEFR levels. Empty or omitted means the course has no level set. */
	levels?: CourseLevel[];
}

export interface Course extends BaseCourse {
	lessonCount: number;
	startingDate: Date;
	format: string;
	durationWeeks: number;
	durationHours: number;
}

export interface FilteredCourse extends BaseCourse {
	chapterIds: any;
}

export interface UserCourseByUserId extends BaseCourse {
	chapterIds: string[];
}

export interface CourseGroup {
	_id?: string;
	name: string;
	capacity?: number;
	description?: string;
	enrolledCount?: number;
	remainingSeats?: number | null;
	isFull?: boolean;
}

export interface SingleCourse extends BaseCourse {
	startingDate: Date | null;
	format: string;
	durationWeeks: number | null;
	durationHours: number | null;
	/** Points added for each completed lesson that is not a quiz. */
	lessonCompletionPoints?: number;
	chapterIds: string[];
	chapters: ChapterLessonData[];
	/** null or omitted: all chapters are open. N: learners can enter only the first N chapters. */
	openThroughChapterCount?: number | null;
	/** Total lessons in course outline (learner courses list includes this when chapters are omitted) */
	lessonCount?: number;
	orgId: string;
	documentIds: string[];
	/** Published test shown above the chapter list. Empty when the course has no pre-test. */
	preTestId?: string | null;
	/** Published test shown above the chapter list. Empty when the course has no post-test. */
	postTestId?: string | null;
	documents: Document[];
	firstLessonId: string;
	groups?: CourseGroup[];
	videoURLs?: { url: string; title: string }[];
}

export interface Price {
	currency: 'gbp' | 'usd' | 'eur' | 'try';
	amount: string;
}

export interface Instructor {
	name: string;
	userId: string;
	imageUrl: string;
	email: string;
	bio: string;
	expertise: string[];
	title: string;
	linkedInUrl: string;
	website: string;
}

export interface CourseManagement {
	isExternal: boolean;
	externalProvider?: string;
	externalUrl?: string;
	externalNotes?: string;
}

export interface ArchivedCourse extends SingleCourse {
	archivedAt: string;
	archivedBy: string;
	archivedByName: string;
}
