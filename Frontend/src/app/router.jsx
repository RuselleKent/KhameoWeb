import { createBrowserRouter } from 'react-router-dom';
import App from './App';
import ErrorPage from './ErrorPage';
import RedirectIfAuthenticated from './RedirectIfAuthenticated';
import RequireAuth from './RequireAuth';
import RequireOnboarded from './RequireOnboarded';
import LandingPage from '../features/landing/LandingPage';
import WelcomePage from '../features/auth/pages/WelcomePage';
import LoginPage from '../features/auth/pages/LoginPage';
import LoginVerifyPage from '../features/auth/pages/LoginVerifyPage';
import SignupPage from '../features/auth/pages/SignupPage';
import VerifyEmailPage from '../features/auth/pages/VerifyEmailPage';
import ForgotPasswordPage from '../features/auth/pages/ForgotPasswordPage';
import ResetPasswordPage from '../features/auth/pages/ResetPasswordPage';
import GoogleDonePage from '../features/auth/pages/GoogleDonePage';
import { PrivacyPage, TermsPage } from '../features/legal/LegalPages';
import HostApplicationRoot from '../features/onboarding/HostApplicationRoot';
import OnboardingRoot from '../features/onboarding/OnboardingRoot';
import OnboardingLayout from '../features/onboarding/components/OnboardingLayout';
import ConsentPage from '../features/onboarding/pages/ConsentPage';
import ChoosePathPage from '../features/onboarding/pages/ChoosePathPage';
import RequireNotSubmitted from '../features/onboarding/components/RequireNotSubmitted';
import RequirePath from '../features/onboarding/components/RequirePath';
import TourPage from '../features/onboarding/pages/TourPage';
import RecordingConsentPage from '../features/onboarding/pages/RecordingConsentPage';
import TwoFactorPage from '../features/onboarding/pages/TwoFactorPage';
import GoalsPage from '../features/onboarding/pages/personal/GoalsPage';
import ProfilePage from '../features/onboarding/pages/personal/ProfilePage';
import ReadyPage from '../features/onboarding/pages/personal/ReadyPage';
import MemberInvitePage from '../features/onboarding/pages/member/InvitePage';
import MemberProfilePage from '../features/onboarding/pages/member/ProfilePage';
import MemberReadyPage from '../features/onboarding/pages/member/ReadyPage';
import CoachInvitePage from '../features/onboarding/pages/coach/InvitePage';
import CoachProfilePage from '../features/onboarding/pages/coach/ProfilePage';
import CoachReadyPage from '../features/onboarding/pages/coach/ReadyPage';
import HostTypePage from '../features/onboarding/pages/host/HostTypePage';
import SchoolEmailPage from '../features/onboarding/pages/host/SchoolEmailPage';
import RoleProofPage from '../features/onboarding/pages/host/RoleProofPage';
import CommunityProofPage from '../features/onboarding/pages/host/CommunityProofPage';
import HostStatusPage from '../features/onboarding/pages/host/HostStatusPage';
import HostSubmittedPage from '../features/onboarding/pages/host/SubmittedPage';
import HostProfilePage from '../features/onboarding/pages/host/ProfilePage';
import HostReadyPage from '../features/onboarding/pages/host/ReadyPage';
import HomePage from '../features/home/pages/HomePage';
import LibraryPage from '../features/library/pages/LibraryPage';
import AnalyticsPage from '../features/analytics/pages/AnalyticsPage';
import MyProfilePage from '../features/profile/pages/ProfilePage';
import PracticeHome from '../features/practice/pages/PracticeHome';
import PracticeMicCheck from '../features/practice/pages/PracticeMicCheck';
import PracticeEvaluating from '../features/practice/pages/PracticeEvaluating';
import PracticePartReport from '../features/practice/pages/PracticePartReport';
import PracticeRecord from '../features/practice/pages/PracticeRecord';
import PracticeReport from '../features/practice/pages/PracticeReport';
import PracticeSaved from '../features/practice/pages/PracticeSaved';
import PracticeSetupLayout from '../features/practice/setup/SetupLayout';
import PracticeBasicsStep from '../features/practice/setup/steps/BasicsStep';
import PracticeContentStep from '../features/practice/setup/steps/ContentStep';
import PracticeCriteriaStep from '../features/practice/setup/steps/CriteriaStep';
import PracticeReviewStep from '../features/practice/setup/steps/ReviewStep';
import RehearsalHome from '../features/rehearsal/pages/RehearsalHome';
import JoinRehearsal from '../features/rehearsal/pages/JoinRehearsal';
import NewRehearsal from '../features/rehearsal/pages/NewRehearsal';
import RehearsalHistory from '../features/rehearsal/pages/RehearsalHistory';
import RehearsalLobby from '../features/rehearsal/pages/RehearsalLobby';
import MicTest from '../features/rehearsal/pages/MicTest';
import SetupLayout from '../features/rehearsal/setup/SetupLayout';
import BasicsStep from '../features/rehearsal/setup/steps/BasicsStep';
import CriteriaSetupStep from '../features/rehearsal/setup/steps/CriteriaSetupStep';
import DeliveryStep from '../features/rehearsal/setup/steps/DeliveryStep';
import ContentStep from '../features/rehearsal/setup/steps/ContentStep';
import ReviewStep from '../features/rehearsal/setup/steps/ReviewStep';
import MicCheckPage from '../features/rehearsal/setup/MicCheckPage';
import AppLayout from '../components/layout/AppLayout';
import ComingSoonPage from '../components/layout/ComingSoonPage';
import GroupsPage from '../features/groups/pages/GroupsPage';
import GroupLayout from '../features/groups/components/GroupLayout';
import CreateGroupBasics from '../features/groups/pages/create/CreateGroupBasics';
import CreateGroupRules from '../features/groups/pages/create/CreateGroupRules';
import GroupLaunch from '../features/groups/pages/create/GroupLaunch';
import GroupHome from '../features/groups/pages/dashboard/GroupHome';
import MembersAndHosts from '../features/groups/pages/dashboard/MembersAndHosts';
import GroupUnits from '../features/groups/pages/dashboard/GroupUnits';
import GroupActivities from '../features/groups/pages/dashboard/GroupActivities';
import GroupAnnouncements from '../features/groups/pages/dashboard/GroupAnnouncements';
import GroupAnalytics from '../features/groups/pages/dashboard/GroupAnalytics';
import GroupSettings from '../features/groups/pages/dashboard/GroupSettings';
import UnitDetail from '../features/groups/pages/dashboard/UnitDetail';
import CreateActivity from '../features/groups/pages/activity/CreateActivity';
import HostActivityDetail from '../features/groups/pages/dashboard/HostActivityDetail';
import GroupFeed from '../features/groups/pages/member/GroupFeed';
import MemberActivities from '../features/groups/pages/member/MemberActivities';
import MySubmissions from '../features/groups/pages/member/MySubmissions';
import SubmissionDetail from '../features/groups/pages/member/SubmissionDetail';
import RoleSwitch from '../features/groups/components/RoleSwitch';
import CoHostUnits from '../features/groups/pages/dashboard/CoHostUnits';
import StaffMembers from '../features/groups/pages/dashboard/StaffMembers';
import EvaluateSubmission from '../features/groups/pages/coach/EvaluateSubmission';
import UnitActivities from '../features/groups/pages/member/UnitActivities';
import UnitActivityDetail from '../features/groups/pages/member/UnitActivityDetail';
import UnitLeaderboard from '../features/groups/pages/member/UnitLeaderboard';
import UnitAnnouncements from '../features/groups/pages/member/UnitAnnouncements';
import UnitProgress from '../features/groups/pages/member/UnitProgress';
import PublicHostActivities from '../features/groups/pages/public-host/PublicHostActivities';
import PublicHostMembers from '../features/groups/pages/public-host/PublicHostMembers';
import PublicHostAnalytics from '../features/groups/pages/public-host/PublicHostAnalytics';
import PublicHostSettings from '../features/groups/pages/public-host/PublicHostSettings';
import PublicHostReviewActivity from '../features/groups/pages/public-host/PublicHostReviewActivity';
import PublicHostActivitySlots from '../features/groups/pages/public-host/PublicHostActivitySlots';
import PublicHostJoinRequests from '../features/groups/pages/public-host/PublicHostJoinRequests';
import PublicHostMemberDetail from '../features/groups/pages/public-host/PublicHostMemberDetail';
import PublicHostWelcomeScreen from '../features/groups/pages/public-host/PublicHostWelcomeScreen';
import PublicHostAccessSettings from '../features/groups/pages/public-host/PublicHostAccessSettings';
import PublicCoachActivities from '../features/groups/pages/public-coach/PublicCoachActivities';
import PublicCoachMembers from '../features/groups/pages/public-coach/PublicCoachMembers';
import PublicActivityEditor from '../features/groups/pages/public-coach/PublicActivityEditor';
import PrivateWelcomeScreen from '../features/groups/pages/private-host/PrivateWelcomeScreen';
import PrivateAccessSettings from '../features/groups/pages/private-host/PrivateAccessSettings';
import PrivateDangerZone from '../features/groups/pages/private-host/PrivateDangerZone';
import PrivateHistory from '../features/groups/pages/private-host/PrivateHistory';
import SettingsLayout from '../features/settings/components/SettingsLayout';
import ProfileSettings from '../features/settings/pages/ProfileSettings';
import RoleSettings from '../features/settings/pages/RoleSettings';
import AccountSettings from '../features/settings/pages/AccountSettings';
import GroupAccessSettings from '../features/settings/pages/GroupAccessSettings';
import NotificationSettings from '../features/settings/pages/NotificationSettings';

// The member and coach paths have the same steps: invite code, profile, ready, tour.
function invitePathRoutes(pathId, invitePage, profilePage, readyPage) {
  return {
    path: pathId,
    element: <RequirePath pathId={pathId} />,
    children: [
      {
        index: true,
        element: invitePage,
        handle: {
          step: 2,
          totalSteps: 4,
          // Same as "Not yet".
          skip: {
            to: '/onboarding/personal/profile',
            clear: { path: 'personal', startedAs: pathId },
            hidden: (answers) => Boolean(answers.joined[pathId]),
          },
        },
      },
      { path: 'profile', element: profilePage, handle: { step: 3, totalSteps: 4 } },
      { path: 'ready', element: readyPage, handle: { step: 4, totalSteps: 4, wide: true, afterOnboarding: true } },
      {
        path: 'tour',
        element: <TourPage readyTo={`/onboarding/${pathId}/ready`} />,
        handle: { step: 4, totalSteps: 4, afterOnboarding: true },
      },
    ],
  };
}

// Redirect rules: docs/api-auth.md → "Session and redirect rules".
export const router = createBrowserRouter([
  // The Google popup lands here (docs/api-auth.md section 9). Outside App, so the popup doesn't load
  // the session or get redirected by the guards.
  { path: '/auth/google/done', element: <GoogleDonePage />, errorElement: <ErrorPage /> },
  {
    path: '/',
    element: <App />,
    errorElement: <ErrorPage />,
    children: [
      // Open to everyone, signed in or not (linked from sign-up, which opens them in a new tab).
      { path: 'terms', element: <TermsPage /> },
      { path: 'privacy', element: <PrivacyPage /> },
      // Public: signed-in users are sent on to their next step (verify email, consent, onboarding or /home).
      {
        element: <RedirectIfAuthenticated />,
        children: [
          { index: true, element: <LandingPage /> },
          { path: 'welcome', element: <WelcomePage /> },
          { path: 'login', element: <LoginPage /> },
          { path: 'login/verify', element: <LoginVerifyPage /> },
          { path: 'signup', element: <SignupPage /> },
          { path: 'verify-email', element: <VerifyEmailPage /> },
          { path: 'forgot-password', element: <ForgotPasswordPage /> },
          { path: 'reset-password', element: <ResetPasswordPage /> },
        ],
      },
      // Signed in with a verified email.
      {
        element: <RequireAuth />,
        children: [
          {
            path: 'onboarding',
            element: <OnboardingRoot />,
            children: [
              // Full-page screens with the auth split panel.
              // Also asked again after onboarding when there's no consent (nextStepFor), so it stays open then.
              { path: 'consent', element: <ConsentPage />, handle: { afterOnboarding: true } },
              { path: 'host/two-factor', element: <TwoFactorPage /> },
              {
                element: <OnboardingLayout />,
                children: [
                  { index: true, element: <ChoosePathPage />, handle: { step: 1, totalSteps: 4 } },
                  {
                    path: 'personal',
                    element: <RequirePath pathId="personal" />,
                    children: [
                      {
                        index: true,
                        element: <GoalsPage />,
                        handle: {
                          step: 2,
                          totalSteps: 4,
                          skip: { to: '/onboarding/personal/profile', clear: { goals: [] } },
                        },
                      },
                      { path: 'profile', element: <ProfilePage />, handle: { step: 3, totalSteps: 4 } },
                      {
                        path: 'ready',
                        element: <ReadyPage />,
                        handle: { step: 4, totalSteps: 4, wide: true, afterOnboarding: true },
                      },
                      {
                        path: 'tour',
                        element: <TourPage readyTo="/onboarding/personal/ready" />,
                        handle: { step: 4, totalSteps: 4, afterOnboarding: true },
                      },
                    ],
                  },
                  invitePathRoutes('member', <MemberInvitePage />, <MemberProfilePage />, <MemberReadyPage />),
                  invitePathRoutes('coach', <CoachInvitePage />, <CoachProfilePage />, <CoachReadyPage />),
                  {
                    path: 'host',
                    element: <RequirePath pathId="host" />,
                    children: [
                      {
                        element: <RequireNotSubmitted />,
                        children: [
                          { index: true, element: <HostTypePage />, handle: { step: 2, totalSteps: 4 } },
                          { path: 'school-email', element: <SchoolEmailPage />, handle: { step: 2, totalSteps: 4 } },
                          // host/two-factor (above) comes between these.
                          { path: 'role-proof', element: <RoleProofPage />, handle: { step: 2, totalSteps: 4 } },
                          {
                            path: 'community-proof',
                            element: <CommunityProofPage />,
                            handle: { step: 2, totalSteps: 4 },
                          },
                        ],
                      },
                      { path: 'submitted', element: <HostSubmittedPage />, handle: { step: 2, totalSteps: 4 } },
                      { path: 'profile', element: <HostProfilePage />, handle: { step: 3, totalSteps: 4 } },
                      {
                        path: 'ready',
                        element: <HostReadyPage />,
                        handle: { step: 4, totalSteps: 4, wide: true, afterOnboarding: true },
                      },
                      {
                        path: 'tour',
                        element: <TourPage readyTo="/onboarding/host/ready" />,
                        handle: { step: 4, totalSteps: 4, afterOnboarding: true },
                      },
                    ],
                  },
                ],
              },
            ],
          },
          // Onboarding finished.
          {
            element: <RequireOnboarded />,
            children: [
              // Pages with the sidebar.
              {
                element: <AppLayout />,
                children: [
                  { path: 'home', element: <HomePage /> },
                  { path: 'groups', element: <GroupsPage /> },
                  // "Create group": basics, then rules (which creates it), then launch for a public group.
                  { path: 'groups/new', element: <CreateGroupBasics /> },
                  { path: 'groups/new/rules', element: <CreateGroupRules /> },
                  // A public group's launch requirements: 20 members before it's listed in Explore.
                  // Outside GroupLayout so it reads as the last step of "Create group".
                  { path: 'groups/:groupId/launch', element: <GroupLaunch /> },
                  // The Groups page with the "Join a group" pop-up open (invite links can add ?code=).
                  { path: 'groups/join', element: <GroupsPage joining /> },
                  // The Groups page on its Explore tab: public groups you can ask to join.
                  { path: 'groups/explore', element: <GroupsPage exploring /> },
                  // "New activity" wizard. Outside GroupLayout so it has no banner or tabs.
                  { path: 'groups/:groupId/activities/new', element: <CreateActivity /> },
                  // The same wizard, editing a scheduled activity.
                  { path: 'groups/:groupId/activities/:activityId/setup', element: <CreateActivity /> },
                  // Grading one submission (Coach, Co-Host or Primary Host). Also outside GroupLayout (full width, own breadcrumb).
                  { path: 'groups/:groupId/review/:submissionId', element: <EvaluateSubmission /> },
                  // One group's dashboard: GroupLayout shows the banner and tabs, each tab is its own page.
                  {
                    path: 'groups/:groupId',
                    element: <GroupLayout />,
                    children: [
                      // First tab: a different page for each role (GroupHome picks).
                      { index: true, element: <GroupHome />, handle: { crumb: 'Overview' } },
                      {
                        path: 'members',
                        element: (
                          <RoleSwitch
                            host={<MembersAndHosts />}
                            cohost={<StaffMembers />}
                            coach={<StaffMembers />}
                            publicHost={<PublicHostMembers />}
                            publicCohost={<PublicHostMembers viewOnly />}
                            publicCoach={<PublicCoachMembers />}
                          />
                        ),
                        handle: { crumb: 'Members & hosts' },
                      },
                      // Public group Primary Host: people waiting to join through the invite link.
                      {
                        path: 'members/requests',
                        element: <PublicHostJoinRequests />,
                        handle: { crumb: 'Members / Join requests' },
                      },
                      // Public group: one member's page (it sets "Members / <name>"). The Co-Host sees it view only.
                      {
                        path: 'members/:memberId',
                        element: <PublicHostMemberDetail />,
                        handle: { crumb: 'Members' },
                      },
                      // RoleSwitch shows each role its own page on the same link; `host` is the fallback.
                      {
                        path: 'units',
                        element: <RoleSwitch host={<GroupUnits />} cohost={<CoHostUnits />} />,
                        handle: { crumb: 'Units' },
                      },
                      { path: 'units/:unitId', element: <UnitDetail />, handle: { crumb: 'Units' } },
                      {
                        path: 'activities',
                        element: (
                          <RoleSwitch
                            host={<GroupActivities />}
                            cohost={<GroupActivities />}
                            coach={<GroupActivities />}
                            unitMember={<UnitActivities />}
                            member={<MemberActivities />}
                            publicHost={<PublicHostActivities />}
                            publicCohost={<PublicHostActivities />}
                            publicCoach={<PublicCoachActivities />}
                          />
                        ),
                        handle: { crumb: 'Activities' },
                      },
                      // Public group (Coach, Primary Host, Co-Host): write a new activity or edit a draft, inside the tabs.
                      { path: 'activities/compose', element: <PublicActivityEditor />, handle: { crumb: 'Activities' } },
                      {
                        path: 'activities/:activityId/edit',
                        element: <PublicActivityEditor />,
                        handle: { crumb: 'Activities' },
                      },
                      // One activity: the staff's page or a private-group Member's (each sets "Activities / <title>").
                      // In a public group an activity opens on its slot board.
                      {
                        path: 'activities/:activityId',
                        element: (
                          <RoleSwitch
                            host={<HostActivityDetail />}
                            cohost={<HostActivityDetail />}
                            coach={<HostActivityDetail />}
                            unitMember={<UnitActivityDetail />}
                            member={<MemberActivities />}
                            publicHost={<PublicHostActivitySlots />}
                            publicCohost={<PublicHostActivitySlots />}
                            publicCoach={<PublicHostActivitySlots />}
                          />
                        ),
                        handle: { crumb: 'Activities' },
                      },
                      // Public group Primary Host and Co-Host: publish a Coach's activity, and one activity's slot board.
                      {
                        path: 'activities/:activityId/review',
                        element: <PublicHostReviewActivity />,
                        handle: { crumb: 'Activities / Ready to publish' },
                      },
                      {
                        path: 'activities/:activityId/slots',
                        element: <PublicHostActivitySlots />,
                        handle: { crumb: 'Activities / Slots' },
                      },
                      {
                        path: 'announcements',
                        element: (
                          <RoleSwitch
                            host={<GroupAnnouncements />}
                            cohost={<GroupAnnouncements />}
                            coach={<UnitAnnouncements />}
                            unitMember={<UnitAnnouncements />}
                          />
                        ),
                        handle: { crumb: 'Announcements' },
                      },
                      { path: 'leaderboard', element: <UnitLeaderboard />, handle: { crumb: 'Leaderboard' } },
                      { path: 'progress', element: <UnitProgress />, handle: { crumb: 'My progress' } },
                      {
                        path: 'analytics',
                        element: (
                          <RoleSwitch
                            host={<GroupAnalytics />}
                            cohost={<GroupAnalytics />}
                            coach={<GroupAnalytics />}
                            publicHost={<PublicHostAnalytics />}
                            publicCohost={<PublicHostAnalytics />}
                          />
                        ),
                        handle: { crumb: 'Analytics' },
                      },
                      {
                        path: 'settings',
                        element: <RoleSwitch host={<GroupSettings />} publicHost={<PublicHostSettings />} />,
                        handle: { crumb: 'Settings / Group profile' },
                      },
                      // The other Settings pages (Group profile is `settings` above): the private group's
                      // Primary Host (`host`) and the public group's Primary Host each get their own.
                      {
                        path: 'settings/welcome',
                        element: <RoleSwitch host={<PrivateWelcomeScreen />} publicHost={<PublicHostWelcomeScreen />} />,
                        handle: { crumb: 'Settings / Welcome screen' },
                      },
                      {
                        path: 'settings/access',
                        element: <RoleSwitch host={<PrivateAccessSettings />} publicHost={<PublicHostAccessSettings />} />,
                        handle: { crumb: 'Settings / Access' },
                      },
                      // Private group Primary Host: Danger zone and All history.
                      { path: 'settings/danger', element: <PrivateDangerZone />, handle: { crumb: 'Settings / Danger zone' } },
                      { path: 'settings/history', element: <PrivateHistory />, handle: { crumb: 'Settings / All history' } },
                      // Public group tabs (everyone in a public group shares the Feed).
                      { path: 'feed', element: <GroupFeed />, handle: { crumb: 'Feed' } },
                      { path: 'submissions', element: <MySubmissions />, handle: { crumb: 'My submissions' } },
                      {
                        path: 'submissions/:submissionId',
                        element: <SubmissionDetail />,
                        handle: { crumb: 'My submissions' },
                      },
                    ],
                  },
                  // Solo Practice home; /practice/templates opens it with the Template Library side panel.
                  { path: 'practice', element: <PracticeHome /> },
                  { path: 'practice/templates', element: <PracticeHome templatesOpen /> },
                  // New session (?template= starts from a template, ?draft= resumes a saved setup): five steps,
                  // each its own page. Delivery is the same screen as Live Rehearsal's setup.
                  {
                    path: 'practice/new/setup',
                    element: <PracticeSetupLayout />,
                    children: [
                      { index: true, element: <PracticeBasicsStep /> },
                      { path: 'criteria', element: <PracticeCriteriaStep /> },
                      { path: 'delivery', element: <DeliveryStep /> },
                      { path: 'content', element: <PracticeContentStep /> },
                      { path: 'review', element: <PracticeReviewStep /> },
                    ],
                  },
                  // The microphone test after "Start now" (also /practice/demo-visual/mic-check, -memorized, -question).
                  // "Practice again" on a report opens it with "Focus your next rehearsal" from that report.
                  { path: 'practice/:sessionId/mic-check', element: <PracticeMicCheck /> },
                  // The recording room after "Start recording" (Visual outlines, Memorized script or Practice question).
                  { path: 'practice/:sessionId/record', element: <PracticeRecord /> },
                  // After "Finish": Recording saved (preview, send or discard), Evaluating (or failed), then the
                  // report: overall, and one page per section or question (:part is 1, 2, 3…).
                  { path: 'practice/:sessionId/saved', element: <PracticeSaved /> },
                  { path: 'practice/:sessionId/evaluating', element: <PracticeEvaluating /> },
                  { path: 'practice/:sessionId/report', element: <PracticeReport /> },
                  { path: 'practice/:sessionId/report/:part', element: <PracticePartReport /> },
                  // FRONTEND ONLY: not built yet. New and edited templates, the full history, and comparing two attempts.
                  { path: 'practice/templates/new', element: <ComingSoonPage title="New template" /> },
                  { path: 'practice/templates/:templateId/edit', element: <ComingSoonPage title="Edit template" /> },
                  { path: 'practice/history', element: <ComingSoonPage title="Practice history" /> },
                  { path: 'practice/compare', element: <ComingSoonPage title="Compare attempts" /> },
                  { path: 'library', element: <LibraryPage /> },
                  // FRONTEND ONLY: not built yet. Archived sessions, and one session's report
                  // (?tab=transcript, listen or compare picks the part to open).
                  { path: 'library/archived', element: <ComingSoonPage title="Archived sessions" /> },
                  { path: 'library/:sessionId', element: <ComingSoonPage title="Session report" /> },
                  // Live Rehearsal: home, join with a code, new session, history, and one session's lobby and mic test.
                  { path: 'rehearsal', element: <RehearsalHome /> },
                  { path: 'rehearsal/join', element: <JoinRehearsal /> },
                  { path: 'rehearsal/new', element: <NewRehearsal /> },
                  { path: 'rehearsal/history', element: <RehearsalHistory /> },
                  { path: 'rehearsal/:sessionId/lobby', element: <RehearsalLobby /> },
                  { path: 'rehearsal/:sessionId/mic-test', element: <MicTest /> },
                  // New rehearsal → Start from scratch (or ?template=): five steps, each its own page,
                  // then the microphone test for that session.
                  {
                    path: 'rehearsal/new/setup',
                    element: <SetupLayout />,
                    children: [
                      { index: true, element: <BasicsStep /> },
                      { path: 'criteria', element: <CriteriaSetupStep /> },
                      { path: 'delivery', element: <DeliveryStep /> },
                      { path: 'content', element: <ContentStep /> },
                      { path: 'review', element: <ReviewStep /> },
                    ],
                  },
                  { path: 'rehearsal/:sessionId/start', element: <MicCheckPage /> },
                  // FRONTEND ONLY: not built yet. The rehearsal room (recording).
                  { path: 'rehearsal/:sessionId/live', element: <ComingSoonPage title="Rehearsal room" /> },
                  // Personal analytics (?range=7d|30d|all&source=…). Group results stay in each group's Analytics tab.
                  { path: 'analytics', element: <AnalyticsPage /> },
                  { path: 'analytics', element: <ComingSoonPage title="Analytics" /> },
                  // Your profile, from the profile card at the top right: photo, names, bio and leaderboard medals.
                  // Editing it stays in Settings.
                  { path: 'profile', element: <MyProfilePage /> },
                  // Account settings: SettingsLayout shows the title, menu and account summary; each section is its own page.
                  {
                    path: 'settings',
                    element: <SettingsLayout />,
                    children: [
                      { index: true, element: <ProfileSettings /> },
                      { path: 'roles', element: <RoleSettings /> },
                      { path: 'account', element: <AccountSettings /> },
                      { path: 'groups', element: <GroupAccessSettings /> },
                      { path: 'notifications', element: <NotificationSettings /> },
                    ],
                  },
                  { path: 'notifications', element: <ComingSoonPage title="Notifications" /> },
                ],
              },
              // Opened by record buttons when there is no recording consent (useRecordingGate).
              { path: 'recording-consent', element: <RecordingConsentPage /> },
              // Apply (or reapply) as a Host later; the same pages as in onboarding.
              {
                element: <HostApplicationRoot />,
                children: [
                  { path: 'host-application/two-factor', element: <TwoFactorPage /> },
                  {
                    element: <OnboardingLayout />,
                    children: [
                      { path: 'host-status', element: <HostStatusPage /> },
                      {
                        path: 'host-application',
                        element: <RequireNotSubmitted />,
                        children: [
                          { index: true, element: <HostTypePage /> },
                          { path: 'school-email', element: <SchoolEmailPage /> },
                          { path: 'role-proof', element: <RoleProofPage /> },
                          { path: 'community-proof', element: <CommunityProofPage /> },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
]);