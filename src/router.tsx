import { createBrowserRouter, Outlet, Navigate } from "react-router-dom";
import App from "./App";
import React from "react";
import AdminRouteGuard from "./components/guards/AdminRouteGuard";
import LearnerRouteGuard from "./components/guards/LearnerRouteGuard";
import InstructorRouteGuard from "./components/guards/InstructorRouteGuard";
import PaymentsRouteGuard from "./components/guards/PaymentsRouteGuard";
import OwnerRouteGuard from "./components/guards/OwnerRouteGuard";
import AdminQuizSubmissionsContextProvider from "./contexts/AdminQuizSubmissionsContextProvider";
import LearnerQuizSubmissionsContextProvider from "./contexts/LearnerQuizSubmissionsContextProvider";
import LandingPageUpcomingPublicEventsContextProvider from "./contexts/LandingPageUpcomingPublicEventsContextProvider";
import LandingPageLatestCoursesContextProvider from "./contexts/LandingPageLatestCoursesContextProvider";
import LandingPageLatestDocumentsContextProvider from "./contexts/LandingPageLatestDocumentsContextProvider";
import AllPublicCoursesContextProvider from "./contexts/AllPublicCoursesContextProvider";
import LandingPageResourcesContextProvider from "./contexts/LandingPageResourcesContextProvider";
import LandingPageConsultationsContextProvider from "./contexts/LandingPageConsultationsContextProvider";
import InquiriesContextProvider from "./contexts/InquiriesContextProvider";
import AdminPublicEventsContextProvider from "./contexts/AdminPublicEventsContextProvider";
import UsersContextProvider from "./contexts/UsersContextProvider";
import LessonsContextProvider from "./contexts/LessonsContextProvider";
import QuestionsContextProvider from "./contexts/QuestionsContextProvider";
import DocumentsContextProvider from "./contexts/DocumentsContextProvider";
import { RecycleBinQuestionsProvider } from "./contexts/RecycleBinQuestionsContextProvider";
import { RecycleBinDocumentsProvider } from "./contexts/RecycleBinDocumentsContextProvider";
import ResourcesContextProvider from "./contexts/ResourcesContextProvider";
import FeedbackFormsContextProvider from "./contexts/FeedbackFormsContextProvider";
import SubscriptionsContextProvider from "./contexts/SubscriptionsContextProvider";
import PromoCodesContextProvider from "./contexts/PromoCodesContextProvider";
import PaymentsContextProvider from "./contexts/PaymentsContextProvider";
import EventsContextProvider from "./contexts/EventsContextProvider";
import CommunityContextProvider from "./contexts/CommunityContextProvider";
import CommunityMessagesContextProvider from "./contexts/CommunityMessagesContextProvider";
import ConsultationsContextProvider from "./contexts/ConsultationsContextProvider";
// Context providers are now centralized in App.tsx

// Lazy load pages
const Auth = React.lazy(() => import("./pages/Auth"));
const LandingPage = React.lazy(() => import("./pages/LandingPage"));
const LandingPageResources = React.lazy(
  () => import("./pages/LandingPageResources"),
);
const LandingPageDocument = React.lazy(
  () => import("./pages/LandingPageDocument"),
);
const LandingPageCourse = React.lazy(() => import("./pages/LandingPageCourse"));
const LandingPageCoursePayment = React.lazy(
  () => import("./pages/LandingPageCoursePayment"),
);
const LandingPageCourses = React.lazy(
  () => import("./pages/LandingPageCourses"),
);
const LandingPageConsultations = React.lazy(
  () => import("./pages/LandingPageConsultations"),
);
const LandingPageCart = React.lazy(() => import("./pages/LandingPageCart"));
const CheckoutReturn = React.lazy(() => import("./pages/CheckoutReturn"));
const PaymentShortLinkPage = React.lazy(
  () => import("./pages/PaymentShortLinkPage"),
);
const LevelTest = React.lazy(() => import("./pages/LevelTest"));
const LevelTestCampaignPage = React.lazy(
  () => import("./pages/LevelTestCampaignPage"),
);
const AboutUs = React.lazy(() => import("./pages/AboutUs"));
const ContactUs = React.lazy(() => import("./pages/ContactUs"));
const CookiePolicy = React.lazy(() => import("./pages/CookiePolicy"));
const PrivacyPolicy = React.lazy(() => import("./pages/PrivacyPolicy"));
const UserAgreement = React.lazy(() => import("./pages/UserAgreement"));
const Dashboard = React.lazy(() => import("./pages/Dashboard"));
const Courses = React.lazy(() => import("./pages/Courses"));
const Submissions = React.lazy(() => import("./pages/Submissions"));
const SubmissionFeedbackDetails = React.lazy(
  () => import("./pages/SubmissionFeedbackDetails"),
);
const Calendar = React.lazy(() => import("./pages/Calendar"));
const Messages = React.lazy(() => import("./pages/Messages"));
const Community = React.lazy(() => import("./pages/Community"));
const CommunityTopicPage = React.lazy(
  () => import("./pages/CommunityTopicPage"),
);
const Settings = React.lazy(() => import("./pages/Settings"));
const AdminSetup = React.lazy(() => import("./pages/AdminSetup"));
const ZoomMeetingPage = React.lazy(() => import("./pages/ZoomMeetingPage"));
const EventRecordingPage = React.lazy(
  () => import("./pages/EventRecordingPage"),
);
const CoursePage = React.lazy(() => import("./pages/CoursePage"));
const LessonPage = React.lazy(() => import("./pages/LessonPage"));
const AdminCourseEditPage = React.lazy(
  () => import("./pages/AdminCourseEditPage"),
);
const AdminCourseAnalytics = React.lazy(
  () => import("./pages/AdminCourseAnalytics"),
);
const AdminCourses = React.lazy(() => import("./pages/AdminCourses"));
const StaffCoursePreviewPage = React.lazy(
  () => import("./pages/StaffCoursePreviewPage"),
);
const StaffLessonPreviewPage = React.lazy(
  () => import("./pages/StaffLessonPreviewPage"),
);
const CourseRoster = React.lazy(() => import("./pages/CourseRoster"));
const AdminLessons = React.lazy(() => import("./pages/AdminLessons"));
const AdminLessonEditPage = React.lazy(
  () => import("./pages/AdminLessonEditPage"),
);
const AdminDashboard = React.lazy(() => import("./pages/AdminDashboard"));
const InstructorDashboard = React.lazy(
  () => import("./pages/InstructorDashboard"),
);
const AdminQuestions = React.lazy(() => import("./pages/AdminQuestions"));
const AdminUsers = React.lazy(() => import("./pages/AdminUsers"));
const AdminStudentAccounting = React.lazy(() => import("./pages/AdminStudentAccounting"));
const AdminDocuments = React.lazy(() => import("./pages/AdminDocuments"));
const AdminConsultations = React.lazy(
  () => import("./pages/AdminConsultations"),
);
const AdminClubs = React.lazy(() => import("./pages/AdminClubs"));
const AdminClubDetail = React.lazy(() => import("./pages/AdminClubDetail"));
const AdminClubTickets = React.lazy(() => import("./pages/AdminClubTickets"));
const LandingPageClubs = React.lazy(() => import("./pages/LandingPageClubs"));
const LandingPageClub = React.lazy(() => import("./pages/LandingPageClub"));
const LandingPageClubTicket = React.lazy(
  () => import("./pages/LandingPageClubTicket"),
);
const LandingPageClubPayment = React.lazy(
  () => import("./pages/LandingPageClubPayment"),
);
const LandingPageConsultation = React.lazy(
  () => import("./pages/LandingPageConsultation"),
);
const AdminConsultationEditPage = React.lazy(
  () => import("./pages/AdminConsultationEditPage"),
);
const AdminConsultationSlots = React.lazy(
  () => import("./pages/AdminConsultationSlots"),
);
const AdminConsultationAppointments = React.lazy(
  () => import("./pages/AdminConsultationAppointments"),
);
const Resources = React.lazy(() => import("./pages/Resources"));
const ResourceItems = React.lazy(() => import("./pages/ResourceItems"));
const AdminCheckoutsFeedback = React.lazy(
  () => import("./pages/AdminCheckoutsFeedback"),
);
const AdminQuizSubmissions = React.lazy(
  () => import("./pages/AdminQuizSubmissions"),
);
const AdminQuizSubmissionCheck = React.lazy(
  () => import("./pages/AdminQuizSubmissionCheck"),
);
const AdminPayments = React.lazy(() => import("./pages/AdminPayments"));
const AdminSiteAnalytics = React.lazy(() => import("./pages/AdminSiteAnalytics"));
const AdminInquiries = React.lazy(() => import("./pages/AdminInquiries"));
const AdminLevelTestCampaigns = React.lazy(
  () => import("./pages/AdminLevelTestCampaigns"),
);
const AdminTests = React.lazy(() => import("./pages/AdminTests"));
const AdminTestEditPage = React.lazy(() => import("./pages/AdminTestEditPage"));
const AdminTestSubmissions = React.lazy(() => import("./pages/AdminTestSubmissions"));
const AdminTestSubmissionCheck = React.lazy(() => import("./pages/AdminTestSubmissionCheck"));
const TakeTestPage = React.lazy(() => import("./pages/TakeTestPage"));
const TestResultPage = React.lazy(() => import("./pages/TestResultPage"));
const SpeakingTestCampaignPage = React.lazy(
  () => import("./pages/SpeakingTestCampaignPage"),
);
const AdminRecycleBin = React.lazy(() => import("./pages/AdminRecycleBin"));
const AdminPublicEvents = React.lazy(() => import("./pages/AdminPublicEvents"));
const AdminCourseFeedbackForms = React.lazy(
  () => import("./pages/AdminCourseFeedbackForms"),
);
const AdminForms = React.lazy(() => import("./pages/AdminForms"));
const AdminFeedbackFormTemplates = React.lazy(
  () => import("./pages/AdminFeedbackFormTemplates"),
);
const FeedbackFormSubmissions = React.lazy(
  () => import("./pages/FeedbackFormSubmissions"),
);
const PublicFeedbackFormPage = React.lazy(
  () => import("./pages/PublicFeedbackFormPage"),
);
const CourseAnalytics = React.lazy(() => import("./pages/CourseAnalytics"));
const PasswordResetPage = React.lazy(() => import("./pages/ResetPasswordPage"));
const VerifyEmailPage = React.lazy(() => import("./pages/VerifyEmailPage"));
const ConfirmEmailChangePage = React.lazy(
  () => import("./pages/ConfirmEmailChangePage"),
);
const RecoverEmailPage = React.lazy(() => import("./pages/RecoverEmailPage"));
const HandleAuthResetPassword = React.lazy(
  () => import("./pages/HandleAuthResetPassword"),
);
const CertificateVerificationPage = React.lazy(
  () => import("./pages/CertificateVerificationPage"),
);
const RateLimitError = React.lazy(() => import("./pages/RateLimitError"));
const NotFound = React.lazy(() => import("./pages/NotFound"));

// Wrapper to provide setUserRole to Auth
const AuthWrapper = () => {
  return <Auth />;
};

export const router = createBrowserRouter([
  {
    path: "/",
    element: <App />, // App is the layout
    children: [
      { path: "rate-limit-error", element: <RateLimitError /> },
      {
        path: "",
        element: (
          <LandingPageUpcomingPublicEventsContextProvider>
            <LandingPageLatestCoursesContextProvider>
              <LandingPageLatestDocumentsContextProvider>
                <LandingPage />
              </LandingPageLatestDocumentsContextProvider>
            </LandingPageLatestCoursesContextProvider>
          </LandingPageUpcomingPublicEventsContextProvider>
        ),
      },
      {
        path: "qa-test",
        element: (
          <LandingPageUpcomingPublicEventsContextProvider>
            <LandingPageLatestCoursesContextProvider>
              <LandingPageLatestDocumentsContextProvider>
                <LandingPage />
              </LandingPageLatestDocumentsContextProvider>
            </LandingPageLatestCoursesContextProvider>
          </LandingPageUpcomingPublicEventsContextProvider>
        ),
      },
      {
        path: "landing-page-resources",
        element: (
          <LandingPageResourcesContextProvider>
            <LandingPageResources />
          </LandingPageResourcesContextProvider>
        ),
      },
      { path: "level-test", element: <LevelTest /> },
      { path: "test/:slug/r/:token", element: <TestResultPage /> },
      { path: "test/:slug", element: <TakeTestPage mode="public" /> },
      { path: "level-test/c/:slug", element: <LevelTestCampaignPage /> },
      { path: "speaking-test/c/:slug", element: <SpeakingTestCampaignPage /> },
      { path: "seviye-testi", element: <Navigate to="/level-test" replace /> },
      {
        path: "landing-page-document/:name/:documentId",
        element: <LandingPageDocument />,
      },
      {
        path: "landing-page-course/:title/:courseId/payment",
        element: (
          <AllPublicCoursesContextProvider>
            <LandingPageCoursePayment />
          </AllPublicCoursesContextProvider>
        ),
      },
      {
        path: "landing-page-course/:title/:courseId/qa-test",
        element: (
          <AllPublicCoursesContextProvider>
            <LandingPageCourse />
          </AllPublicCoursesContextProvider>
        ),
      },
      {
        path: "landing-page-course/:title/:courseId",
        element: (
          <AllPublicCoursesContextProvider>
            <LandingPageCourse />
          </AllPublicCoursesContextProvider>
        ),
      },
      {
        path: "landing-page-courses/qa-test",
        element: (
          <AllPublicCoursesContextProvider>
            <LandingPageCourses />
          </AllPublicCoursesContextProvider>
        ),
      },
      {
        path: "landing-page-courses",
        element: (
          <AllPublicCoursesContextProvider>
            <LandingPageCourses />
          </AllPublicCoursesContextProvider>
        ),
      },
      {
        path: "landing-page-consultations",
        element: <Outlet />,
        children: [
          {
            index: true,
            element: (
              <LandingPageConsultationsContextProvider>
                <LandingPageConsultations />
              </LandingPageConsultationsContextProvider>
            ),
          },
          {
            path: "checkout",
            element: <Navigate to="/landing-page-cart" replace />,
          },
        ],
      },
      {
        path: "landing-page-consultations/:name/:consultationId",
        element: <LandingPageConsultation />,
      },
      {
        path: "landing-page-clubs/qa-test",
        element: <LandingPageClubs />,
      },
      {
        path: "landing-page-clubs",
        element: <LandingPageClubs />,
      },
      {
        path: "landing-page-clubs/ticket/qa-test",
        element: <LandingPageClubTicket />,
      },
      {
        path: "landing-page-clubs/ticket",
        element: <LandingPageClubTicket />,
      },
      {
        path: "landing-page-clubs/:name/:clubId/payment/qa-test",
        element: <LandingPageClubPayment />,
      },
      {
        path: "landing-page-clubs/:name/:clubId/payment",
        element: <LandingPageClubPayment />,
      },
      {
        path: "landing-page-clubs/:name/:clubId/qa-test",
        element: <LandingPageClub />,
      },
      {
        path: "landing-page-clubs/:name/:clubId",
        element: <LandingPageClub />,
      },
      {
        path: "landing-page-cart",
        element: <LandingPageCart />,
      },
      {
        path: "checkout/return",
        element: <CheckoutReturn />,
      },
      {
        path: "pay/:code",
        element: <PaymentShortLinkPage />,
      },
      { path: "auth", element: <AuthWrapper /> },
      { path: "reset-password", element: <PasswordResetPage /> },
      { path: "verify-email", element: <VerifyEmailPage /> },
      { path: "confirm-email-change", element: <ConfirmEmailChangePage /> },
      { path: "recover-email", element: <RecoverEmailPage /> },
      { path: "handle-auth-reset", element: <HandleAuthResetPassword /> },
      {
        path: "courses/certificates/verify/:certificateId",
        element: <CertificateVerificationPage />,
      },
      { path: "zoom-meeting/:eventId", element: <ZoomMeetingPage /> },
      {
        path: "event-recording/:eventId/:recordingId?",
        element: <EventRecordingPage />,
      }, // recordingId optional for YouTube recordings
      { path: "about-us", element: <AboutUs /> },
      { path: "contact-us", element: <ContactUs /> },
      { path: "cookie-policy", element: <CookiePolicy /> },
      { path: "privacy-policy", element: <PrivacyPolicy /> },
      { path: "terms", element: <UserAgreement /> },
      {
        path: "admin/dashboard",
        element: (
          <AdminRouteGuard>
            <AdminDashboard />
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/users",
        element: (
          <AdminRouteGuard>
            <UsersContextProvider>
              <AdminUsers />
            </UsersContextProvider>
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/users/:userId/accounting",
        element: (
          <OwnerRouteGuard>
            <AdminStudentAccounting />
          </OwnerRouteGuard>
        ),
      },
      {
        path: "admin/courses",
        element: (
          <AdminRouteGuard>
            <AdminCourses />
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/course-preview/course/:courseId",
        element: (
          <AdminRouteGuard>
            <StaffCoursePreviewPage />
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/course-preview/course/:courseId/lesson/:lessonId",
        element: (
          <AdminRouteGuard>
            <StaffLessonPreviewPage />
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/course-edit/course/:courseId",
        element: (
          <AdminRouteGuard>
            <LessonsContextProvider fetchOnMount={false}>
              <DocumentsContextProvider fetchOnMount={false}>
                <AdminCourseEditPage />
              </DocumentsContextProvider>
            </LessonsContextProvider>
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/course-roster/course/:courseId",
        element: (
          <AdminRouteGuard>
            <CourseRoster />
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/course-analytics/course/:courseId",
        element: (
          <AdminRouteGuard>
            <AdminCourseAnalytics />
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/tests",
        element: (
          <AdminRouteGuard>
            <AdminTests />
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/test-edit/test/:testId",
        element: (
          <AdminRouteGuard>
            <QuestionsContextProvider fetchOnMount={false}>
              <DocumentsContextProvider fetchOnMount={false}>
                <AdminTestEditPage />
              </DocumentsContextProvider>
            </QuestionsContextProvider>
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/test-submissions/test/:testId",
        element: (
          <AdminRouteGuard>
            <AdminTestSubmissions />
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/check-test/submission/:submissionId",
        element: (
          <AdminRouteGuard>
            <AdminTestSubmissionCheck />
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/lessons",
        element: (
          <AdminRouteGuard>
            <LessonsContextProvider>
              <QuestionsContextProvider>
                <DocumentsContextProvider>
                  <AdminLessons />
                </DocumentsContextProvider>
              </QuestionsContextProvider>
            </LessonsContextProvider>
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/lesson-edit/lesson/:lessonId",
        element: (
          <AdminRouteGuard>
            <LessonsContextProvider fetchOnMount={false}>
              <QuestionsContextProvider fetchOnMount={false}>
                <DocumentsContextProvider fetchOnMount={false}>
                  <AdminLessonEditPage />
                </DocumentsContextProvider>
              </QuestionsContextProvider>
            </LessonsContextProvider>
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/questions",
        element: (
          <AdminRouteGuard>
            <QuestionsContextProvider>
              <AdminQuestions />
            </QuestionsContextProvider>
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/feedbacks",
        element: (
          <AdminRouteGuard>
            <AdminCheckoutsFeedback />
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/documents",
        element: (
          <AdminRouteGuard>
            <DocumentsContextProvider>
              <AdminDocuments />
            </DocumentsContextProvider>
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/consultations",
        element: (
          <AdminRouteGuard>
            <ConsultationsContextProvider>
              <AdminConsultations />
            </ConsultationsContextProvider>
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/clubs",
        element: (
          <AdminRouteGuard>
            <AdminClubs />
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/clubs/tickets",
        element: (
          <AdminRouteGuard>
            <AdminClubTickets />
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/clubs/:id",
        element: (
          <AdminRouteGuard>
            <AdminClubDetail />
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/consultation-edit/consultation/:consultationId",
        element: (
          <AdminRouteGuard>
            <AdminConsultationEditPage />
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/consultation-slots/consultation/:consultationId",
        element: (
          <AdminRouteGuard>
            <AdminConsultationSlots />
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/consultation-appointments/consultation/:consultationId",
        element: (
          <AdminRouteGuard>
            <AdminConsultationAppointments />
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/resources",
        element: (
          <AdminRouteGuard>
            <ResourcesContextProvider>
              <Outlet />
            </ResourcesContextProvider>
          </AdminRouteGuard>
        ),
        children: [
          { index: true, element: <Resources /> },
          { path: "folder/:folderId", element: <ResourceItems /> },
        ],
      },
      {
        path: "admin/submissions",
        element: (
          <AdminRouteGuard>
            <AdminQuizSubmissionsContextProvider>
              <AdminQuizSubmissions />
            </AdminQuizSubmissionsContextProvider>
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/check-submission/submission/:submissionId/lesson/:lessonId/userlesson/:userLessonId",
        element: (
          <AdminRouteGuard>
            <QuestionsContextProvider fetchOnMount={false}>
              <AdminQuizSubmissionCheck />
            </QuestionsContextProvider>
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/payments/analytics",
        element: (
          <OwnerRouteGuard>
            <AdminSiteAnalytics />
          </OwnerRouteGuard>
        ),
      },
      {
        path: "admin/payments",
        element: (
          <PaymentsRouteGuard>
            <PaymentsContextProvider>
              <SubscriptionsContextProvider>
                <PromoCodesContextProvider>
                  <AdminPayments />
                </PromoCodesContextProvider>
              </SubscriptionsContextProvider>
            </PaymentsContextProvider>
          </PaymentsRouteGuard>
        ),
      },
      {
        path: "admin/calendar",
        element: (
          <AdminRouteGuard>
            <EventsContextProvider>
              <Calendar />
            </EventsContextProvider>
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/messages",
        element: (
          <AdminRouteGuard>
            <Messages />
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/community",
        element: (
          <AdminRouteGuard>
            <CommunityContextProvider>
              <Community />
            </CommunityContextProvider>
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/community/topic/:topicId",
        element: (
          <AdminRouteGuard>
            <CommunityMessagesContextProvider>
              <CommunityTopicPage />
            </CommunityMessagesContextProvider>
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/settings",
        element: (
          <AdminRouteGuard>
            <Settings />
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/setup",
        element: (
          <AdminRouteGuard>
            <AdminSetup />
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/inquiries",
        element: (
          <AdminRouteGuard>
            <InquiriesContextProvider>
              <AdminInquiries />
            </InquiriesContextProvider>
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/level-test",
        element: (
          <AdminRouteGuard>
            <AdminLevelTestCampaigns />
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/recycle-bin",
        element: (
          <AdminRouteGuard>
            <RecycleBinQuestionsProvider>
              <RecycleBinDocumentsProvider>
                <QuestionsContextProvider fetchOnMount={false}>
                  <DocumentsContextProvider fetchOnMount={false}>
                    <AdminRecycleBin />
                  </DocumentsContextProvider>
                </QuestionsContextProvider>
              </RecycleBinDocumentsProvider>
            </RecycleBinQuestionsProvider>
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/calendar/public-events",
        element: (
          <AdminRouteGuard>
            <AdminPublicEventsContextProvider>
              <AdminPublicEvents />
            </AdminPublicEventsContextProvider>
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/course/:courseId/forms",
        element: (
          <AdminRouteGuard>
            <FeedbackFormsContextProvider>
              <AdminCourseFeedbackForms />
            </FeedbackFormsContextProvider>
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/forms",
        element: (
          <AdminRouteGuard>
            <FeedbackFormsContextProvider>
              <AdminForms />
            </FeedbackFormsContextProvider>
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/form-templates",
        element: (
          <AdminRouteGuard>
            <FeedbackFormsContextProvider>
              <AdminFeedbackFormTemplates />
            </FeedbackFormsContextProvider>
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/course/:courseId/forms/:formId/submissions",
        element: (
          <AdminRouteGuard>
            <FeedbackFormsContextProvider>
              <React.Suspense>
                <FeedbackFormSubmissions />
              </React.Suspense>
            </FeedbackFormsContextProvider>
          </AdminRouteGuard>
        ),
      },
      {
        path: "admin/forms/:formId/submissions",
        element: (
          <AdminRouteGuard>
            <FeedbackFormsContextProvider>
              <React.Suspense>
                <FeedbackFormSubmissions />
              </React.Suspense>
            </FeedbackFormsContextProvider>
          </AdminRouteGuard>
        ),
      },
      // Instructor Routes
      {
        path: "instructor/dashboard",
        element: (
          <InstructorRouteGuard>
            <InstructorDashboard />
          </InstructorRouteGuard>
        ),
      },
      {
        path: "instructor/courses",
        element: (
          <InstructorRouteGuard>
            <AdminCourses />
          </InstructorRouteGuard>
        ),
      },
      {
        path: "instructor/course-preview/course/:courseId",
        element: (
          <InstructorRouteGuard>
            <StaffCoursePreviewPage />
          </InstructorRouteGuard>
        ),
      },
      {
        path: "instructor/course-preview/course/:courseId/lesson/:lessonId",
        element: (
          <InstructorRouteGuard>
            <StaffLessonPreviewPage />
          </InstructorRouteGuard>
        ),
      },
      {
        path: "instructor/course-edit/course/:courseId",
        element: (
          <InstructorRouteGuard>
            <LessonsContextProvider fetchOnMount={false}>
              <DocumentsContextProvider fetchOnMount={false}>
                <AdminCourseEditPage />
              </DocumentsContextProvider>
            </LessonsContextProvider>
          </InstructorRouteGuard>
        ),
      },
      {
        path: "instructor/course-roster/course/:courseId",
        element: (
          <InstructorRouteGuard>
            <CourseRoster />
          </InstructorRouteGuard>
        ),
      },
      {
        path: "instructor/course-analytics/course/:courseId",
        element: (
          <InstructorRouteGuard>
            <AdminCourseAnalytics />
          </InstructorRouteGuard>
        ),
      },
      {
        path: "instructor/tests",
        element: (
          <InstructorRouteGuard>
            <AdminTests />
          </InstructorRouteGuard>
        ),
      },
      {
        path: "instructor/test-edit/test/:testId",
        element: (
          <InstructorRouteGuard>
            <QuestionsContextProvider fetchOnMount={false}>
              <DocumentsContextProvider fetchOnMount={false}>
                <AdminTestEditPage />
              </DocumentsContextProvider>
            </QuestionsContextProvider>
          </InstructorRouteGuard>
        ),
      },
      {
        path: "instructor/test-submissions/test/:testId",
        element: (
          <InstructorRouteGuard>
            <AdminTestSubmissions />
          </InstructorRouteGuard>
        ),
      },
      {
        path: "instructor/check-test/submission/:submissionId",
        element: (
          <InstructorRouteGuard>
            <AdminTestSubmissionCheck />
          </InstructorRouteGuard>
        ),
      },
      {
        path: "instructor/lessons",
        element: (
          <InstructorRouteGuard>
            <LessonsContextProvider>
              <QuestionsContextProvider>
                <DocumentsContextProvider>
                  <AdminLessons />
                </DocumentsContextProvider>
              </QuestionsContextProvider>
            </LessonsContextProvider>
          </InstructorRouteGuard>
        ),
      },
      {
        path: "instructor/lesson-edit/lesson/:lessonId",
        element: (
          <InstructorRouteGuard>
            <LessonsContextProvider fetchOnMount={false}>
              <QuestionsContextProvider fetchOnMount={false}>
                <DocumentsContextProvider fetchOnMount={false}>
                  <AdminLessonEditPage />
                </DocumentsContextProvider>
              </QuestionsContextProvider>
            </LessonsContextProvider>
          </InstructorRouteGuard>
        ),
      },
      {
        path: "instructor/questions",
        element: (
          <InstructorRouteGuard>
            <QuestionsContextProvider>
              <AdminQuestions />
            </QuestionsContextProvider>
          </InstructorRouteGuard>
        ),
      },
      {
        path: "instructor/documents",
        element: (
          <InstructorRouteGuard>
            <DocumentsContextProvider>
              <AdminDocuments />
            </DocumentsContextProvider>
          </InstructorRouteGuard>
        ),
      },
      {
        path: "instructor/resources",
        element: (
          <InstructorRouteGuard>
            <ResourcesContextProvider>
              <Outlet />
            </ResourcesContextProvider>
          </InstructorRouteGuard>
        ),
        children: [
          { index: true, element: <Resources /> },
          { path: "folder/:folderId", element: <ResourceItems /> },
        ],
      },
      {
        path: "instructor/submissions",
        element: (
          <InstructorRouteGuard>
            <AdminQuizSubmissionsContextProvider>
              <AdminQuizSubmissions />
            </AdminQuizSubmissionsContextProvider>
          </InstructorRouteGuard>
        ),
      },
      {
        path: "instructor/check-submission/submission/:submissionId/lesson/:lessonId/userlesson/:userLessonId",
        element: (
          <InstructorRouteGuard>
            <QuestionsContextProvider fetchOnMount={false}>
              <AdminQuizSubmissionCheck />
            </QuestionsContextProvider>
          </InstructorRouteGuard>
        ),
      },
      {
        path: "instructor/feedbacks",
        element: (
          <InstructorRouteGuard>
            <AdminCheckoutsFeedback />
          </InstructorRouteGuard>
        ),
      },
      {
        path: "instructor/calendar",
        element: (
          <InstructorRouteGuard>
            <EventsContextProvider>
              <Calendar />
            </EventsContextProvider>
          </InstructorRouteGuard>
        ),
      },
      {
        path: "instructor/messages",
        element: (
          <InstructorRouteGuard>
            <Messages />
          </InstructorRouteGuard>
        ),
      },
      {
        path: "instructor/community",
        element: (
          <InstructorRouteGuard>
            <CommunityContextProvider>
              <Community />
            </CommunityContextProvider>
          </InstructorRouteGuard>
        ),
      },
      {
        path: "instructor/community/topic/:topicId",
        element: (
          <InstructorRouteGuard>
            <CommunityMessagesContextProvider>
              <CommunityTopicPage />
            </CommunityMessagesContextProvider>
          </InstructorRouteGuard>
        ),
      },
      {
        path: "instructor/settings",
        element: (
          <InstructorRouteGuard>
            <Settings />
          </InstructorRouteGuard>
        ),
      },
      {
        path: "instructor/course/:courseId/forms",
        element: (
          <InstructorRouteGuard>
            <FeedbackFormsContextProvider>
              <AdminCourseFeedbackForms />
            </FeedbackFormsContextProvider>
          </InstructorRouteGuard>
        ),
      },
      {
        path: "instructor/forms",
        element: (
          <InstructorRouteGuard>
            <FeedbackFormsContextProvider>
              <AdminForms />
            </FeedbackFormsContextProvider>
          </InstructorRouteGuard>
        ),
      },
      {
        path: "instructor/form-templates",
        element: (
          <InstructorRouteGuard>
            <FeedbackFormsContextProvider>
              <AdminFeedbackFormTemplates />
            </FeedbackFormsContextProvider>
          </InstructorRouteGuard>
        ),
      },
      {
        path: "instructor/course/:courseId/forms/:formId/submissions",
        element: (
          <InstructorRouteGuard>
            <FeedbackFormsContextProvider>
              <React.Suspense>
                <FeedbackFormSubmissions />
              </React.Suspense>
            </FeedbackFormsContextProvider>
          </InstructorRouteGuard>
        ),
      },
      {
        path: "instructor/forms/:formId/submissions",
        element: (
          <InstructorRouteGuard>
            <FeedbackFormsContextProvider>
              <React.Suspense>
                <FeedbackFormSubmissions />
              </React.Suspense>
            </FeedbackFormsContextProvider>
          </InstructorRouteGuard>
        ),
      },
      // Learner Routes
      {
        path: "dashboard",
        element: (
          <LearnerRouteGuard>
            <Dashboard />
          </LearnerRouteGuard>
        ),
      },
      {
        path: "courses",
        element: (
          <LearnerRouteGuard>
            <Courses />
          </LearnerRouteGuard>
        ),
      },
      {
        path: "resources",
        element: (
          <LearnerRouteGuard>
            <ResourcesContextProvider>
              <Outlet />
            </ResourcesContextProvider>
          </LearnerRouteGuard>
        ),
        children: [
          { index: true, element: <Resources /> },
          { path: "folder/:folderId", element: <ResourceItems /> },
        ],
      },
      {
        path: "submissions",
        element: (
          <LearnerRouteGuard>
            <LearnerQuizSubmissionsContextProvider>
              <Submissions />
            </LearnerQuizSubmissionsContextProvider>
          </LearnerRouteGuard>
        ),
      },
      {
        path: "submission-feedback/submission/:submissionId/lesson/:lessonId/userlesson/:userLessonId",
        element: (
          <LearnerRouteGuard>
            <SubmissionFeedbackDetails />
          </LearnerRouteGuard>
        ),
      },
      {
        path: "course/:courseId/userCourseId/:userCourseId",
        element: (
          <LearnerRouteGuard>
            <CoursePage />
          </LearnerRouteGuard>
        ),
      },
      {
        path: "course/:courseId/userCourseId/:userCourseId/test/:testId",
        element: (
          <LearnerRouteGuard>
            <TakeTestPage mode="course" />
          </LearnerRouteGuard>
        ),
      },
      {
        path: "course/:courseId/userCourseId/:userCourseId/lesson/:lessonId/",
        element: (
          <LearnerRouteGuard>
            <LessonPage />
          </LearnerRouteGuard>
        ),
      },
      {
        path: "course/:courseId/userCourseId/:userCourseId/analytics",
        element: (
          <LearnerRouteGuard>
            <CourseAnalytics />
          </LearnerRouteGuard>
        ),
      },
      {
        path: "calendar",
        element: (
          <LearnerRouteGuard>
            <EventsContextProvider>
              <Calendar />
            </EventsContextProvider>
          </LearnerRouteGuard>
        ),
      },
      {
        path: "messages",
        element: (
          <LearnerRouteGuard>
            <Messages />
          </LearnerRouteGuard>
        ),
      },
      {
        path: "community",
        element: (
          <LearnerRouteGuard>
            <CommunityContextProvider>
              <Community />
            </CommunityContextProvider>
          </LearnerRouteGuard>
        ),
      },
      {
        path: "community/topic/:topicId",
        element: (
          <LearnerRouteGuard>
            <CommunityMessagesContextProvider>
              <CommunityTopicPage />
            </CommunityMessagesContextProvider>
          </LearnerRouteGuard>
        ),
      },
      {
        path: "settings",
        element: (
          <LearnerRouteGuard>
            <Settings />
          </LearnerRouteGuard>
        ),
      },
      // Public Feedback Form Route (no authentication required)
      {
        path: "form/:formId",
        element: (
          <React.Suspense>
            <PublicFeedbackFormPage />
          </React.Suspense>
        ),
      },
      // Legacy public form URLs (publicLink slug)
      {
        path: "feedback-form/:formId",
        element: (
          <React.Suspense>
            <PublicFeedbackFormPage />
          </React.Suspense>
        ),
      },
      // Catch-all route for 404 errors - must be last
      {
        path: "*",
        element: <NotFound />,
      },
    ],
  },
]);
