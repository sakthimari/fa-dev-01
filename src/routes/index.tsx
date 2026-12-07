import { lazy } from 'react'
import { Navigate, type RouteProps } from 'react-router-dom'

//demo pages
const HomeDemo = lazy(() => import('@/app/(social)/feed/(container)/home/page'))
const HomeClassic = lazy(() => import('@/app/(plain)/classic/page'))
const HomePost = lazy(() => import('@/app/(social)/(with-topbar)/posts/page'))
const HomeVideo = lazy(() => import('@/app/(social)/feed/(no-container)/videos/page'))
const HomeEvent = lazy(() => import('@/app/(plain)/event/page'))
const LandingPage = lazy(() => import('@/app/(plain)/landing/page'))

//debug pages
const PopulateCognitoIdsPage = lazy(() => import('@/app/(social)/test/populate-cognito-ids/page'))
const TestNewProfileCreation = lazy(() => import('@/app/(social)/test/delete-recreate-simulation/page'))
const TestCognitoProfileCreation = lazy(() => import('@/components/TestCognitoProfileCreation'))
const QuickProfileTest = lazy(() => import('@/components/QuickProfileTest'))
const AppDownloadPage = lazy(() => import('@/app/(plain)/download/page'))


//pages
const Albums = lazy(() => import('@/app/(social)/feed/(container)/albums/page'))
const Celebration = lazy(() => import('@/app/(social)/feed/(container)/celebration/page'))
const Messaging = lazy(() => import('@/app/(social)/(with-topbar)/messaging/page'))
const Events = lazy(() => import('@/app/(social)/feed/(container)/events/page'))
const Events2 = lazy(() => import('@/app/(social)/(with-topbar)/events/page'))
const EventDetails = lazy(() => import('@/app/(social)/feed/(container)/events/[eventId]/page'))
const EventDetails2 = lazy(() => import('@/app/(plain)/events/details/page'))
const Groups = lazy(() => import('@/app/(social)/feed/(container)/groups/page'))
const GroupDetails = lazy(() => import('@/app/(social)/feed/(container)/groups/[groupId]/page'))
const FamilyMemberProfile = lazy(() => import('@/app/(social)/feed/(container)/family/[memberId]/page'))
const PostVideos = lazy(() => import('@/app/(social)/feed/(container)/post-videos/page'))
const PostVideoDetails = lazy(() => import('@/app/(social)/feed/(container)/post-videos/details/page'))
const PostDetails = lazy(() => import('@/app/(social)/(with-topbar)/feed/post-details/page'))
const VideoDetails = lazy(() => import('@/app/(social)/feed/(no-container)/videos/details/page'))
const Blogs = lazy(() => import('@/app/(social)/(with-topbar)/blogs/page'))
const BlogDetails = lazy(() => import('@/app/(social)/(with-topbar)/blogs/[blogId]/page'))

//profile pages
const ProfileFeed = lazy(() => import('@/app/(social)/profile/feed/page'))
const ProfileAbout = lazy(() => import('@/app/(social)/profile/about/page'))
const ProfileConnections = lazy(() => import('@/app/(social)/profile/connections/page'))
const ProfileMedia = lazy(() => import('@/app/(social)/profile/media/page'))
const ProfileVideos = lazy(() => import('@/app/(social)/profile/videos/page'))
const ProfileEvents = lazy(() => import('@/app/(social)/profile/events/page'))
const ProfileActivity = lazy(() => import('@/app/(social)/profile/activity/page'))
const ProfileEdit = lazy(() => import('@/app/(social)/profile/edit/page'))

//account pages
const CreatePage = lazy(() => import('@/app/(social)/feed/(container)/create-page/page'))
const AccountSetting = lazy(() => import('@/app/(social)/settings/account/page'))
const AccountNotifications = lazy(() => import('@/app/(social)/settings/notification/page'))
const AccountPrivacy = lazy(() => import('@/app/(social)/settings/privacy/page'))
const AccountCommunication = lazy(() => import('@/app/(social)/settings/communication/page'))
const AccountMessaging = lazy(() => import('@/app/(social)/settings/messaging/page'))
const AccountClose = lazy(() => import('@/app/(social)/settings/close-account/page'))
const HelpPage = lazy(() => import('@/app/(social)/help/page'))
const HelpDetails = lazy(() => import('@/app/(social)/help/details/page'))
const NotificationPage = lazy(() => import('@/app/(social)/(with-topbar)/notifications/page'))
const Friends = lazy(() => import('@/app/(social)/friends/page'))

//auth routes
const SignIn = lazy(() => import('@/app/(plain)/(authentication)/auth/sign-in/page'))
const SignUp = lazy(() => import('@/app/(plain)/(authentication)/auth/sign-up/page'))
const ForgotPass = lazy(() => import('@/app/(plain)/(authentication)/auth/forgot-pass/page'))
const SignInAdvance = lazy(() => import('@/app/(plain)/(authentication)/auth-advance/sign-in/page'))
const SignUpAdvance = lazy(() => import('@/app/(plain)/(authentication)/auth-advance/sign-up/page'))
const ForgotPassAdvance = lazy(() => import('@/app/(plain)/(authentication)/auth-advance/forgot-pass/page'))

//invitation routes
const AcceptInvitation = lazy(() => import('@/app/(social)/invitation/accept/page'))
const DeclineInvitation = lazy(() => import('@/app/(social)/invitation/decline/page'))

//modern auth routes
const ModernSignIn = lazy(() => import('@/app/(plain)/(authentication)/modern-auth/sign-in/page'))
const ModernSignUp = lazy(() => import('@/app/(plain)/(authentication)/modern-auth/sign-up/page'))
const ModernForgotPassword = lazy(() => import('@/app/(plain)/(authentication)/modern-auth/forgot-password/page'))

//legal pages
const TermsOfService = lazy(() => import('@/app/(plain)/terms/page'))
const PrivacyPolicy = lazy(() => import('@/app/(plain)/privacy/page'))

const NotFoundPage = lazy(() => import('@/app/(social)/(with-topbar)/not-found/page'))
const OfflinePage = lazy(() => import('@/app/(plain)/offline/page'))
const PrivacyAndTermPage = lazy(() => import('@/app/(social)/(with-topbar)/privacy-terms/page'))


export type RoutesProps = {
  path: RouteProps['path']
  name: string
  element: RouteProps['element']
  exact?: boolean
}

const initialRoutes: RoutesProps[] = [
  {
    path: '/',
    name: 'root',
    element: <Navigate to="/feed/home" />,
  },
  {
    path: '/test',
    name: 'test',
    element: <div style={{padding: '20px', fontSize: '18px', color: 'blue'}}>Test Route Working! This confirms routing is functional.</div>,
  },
]

// feed with container
const generalRoutes: RoutesProps[] = [
  {
    path: '/feed/home',
    name: 'Demo Home',
    element: <HomeDemo />,
  },
  {
    path: '/feed/albums',
    name: 'Albums',
    element: <Albums />,
  },
  {
    path: '/feed/celebration',
    name: 'Celebration',
    element: <Celebration />,
  },
  {
    path: '/feed/events',
    name: 'Events',
    element: <Events />,
  },
  {
    path: '/feed/events/:eventId',
    name: 'Events',
    element: <EventDetails />,
  },
  {
    path: '/feed/groups',
    name: 'Groups',
    element: <Groups />,
  },
  {
    path: '/feed/groups/:groupId',
    name: 'Group Details',
    element: <GroupDetails />,
  },
  {
    path: '/feed/family/:memberId',
    name: 'Family Member Profile',
    element: <FamilyMemberProfile />,
  },
  {
    path: '/feed/post-videos',
    name: 'Post Videos',
    element: <PostVideos />,
  },
  {
    path: '/feed/post-videos/details',
    name: 'Post Video Details',
    element: <PostVideoDetails />,
  },
  {
    path: '/feed/create-page',
    name: 'Create Page',
    element: <CreatePage />,
  },
  {
    path: '/test/populate-cognito-ids',
    name: 'Populate Cognito IDs',
    element: <PopulateCognitoIdsPage />,
  },
  {
    path: '/test/delete-recreate-simulation',
    name: 'Delete & Recreate Simulation',
    element: <TestNewProfileCreation />,
  },
  {
    path: '/test/cognito-profile-creation',
    name: 'Test Cognito Profile Creation',
    element: <TestCognitoProfileCreation />,
  },
  {
    path: '/test/quick-profile',
    name: 'Quick Profile Test',
    element: <QuickProfileTest />,
  },
]

//plain routes
const otherRoutes: RoutesProps[] = [
  {
    path: '/classic',
    name: 'Home Classic',
    element: <HomeClassic />,
  },
  {
    path: '/event',
    name: 'Home Event',
    element: <HomeEvent />,
  },
  {
    path: '/landing',
    name: 'Home Landing',
    element: <LandingPage />,
  },
  {
    path: '/download',
    name: 'Home Download',
    element: <AppDownloadPage />,
  },
  {
    path: '/events/details',
    name: 'Event Details 2',
    element: <EventDetails2 />,
  },
  {
    path: '/feed/videos',
    name: 'Home Video',
    element: <HomeVideo />,
  },
  {
    path: '/feed/videos/details',
    name: 'Video Details',
    element: <VideoDetails />,
  },
  {
    path: '/help',
    name: 'Help',
    element: <HelpPage />,
  },
  {
    path: '/help/details',
    name: 'Help Details',
    element: <HelpDetails />,
  },
  {
    path: '/offline',
    name: 'Offline',
    element: <OfflinePage />,
  },
]

export const settingPagesRoutes:RoutesProps[]=[
  {
    path: '/settings/account',
    name: 'Account Settings',
    element: <AccountSetting />,
  },
  {
    path: '/settings/notification',
    name: 'Account Notification',
    element: <AccountNotifications />,
  },
  {
    path: '/settings/communication',
    name: 'Account Notification',
    element: <AccountCommunication />,
  },
  {
    path: '/settings/messaging',
    name: 'Account Messaging',
    element: <AccountMessaging />,
  },
  {
    path: '/settings/close-account',
    name: 'Account Close',
    element: <AccountClose />,
  },
  {
    path: '/settings/privacy',
    name: 'Account Privacy',
    element: <AccountPrivacy />,
  },
]

//social pages with topbar
export  const socialWithTopbarRoutes: RoutesProps[] = [
  {
    path: '/posts',
    name: 'Home Posts',
    element: <HomePost />,
  },
  {
    path: '/messaging',
    name: 'Messaging',
    element: <Messaging />,
  },
  {
    path: '/notifications',
    name: 'Notification',
    element: <NotificationPage />,
  },
  {
    path: '/friends',
    name: 'Family',
    element: <Friends />,
  },
  {
    path: '/events',
    name: 'Events',
    element: <Events2 />,
  },
  {
    path: '/feed/post-details',
    name: 'Post Details',
    element: <PostDetails />,
  },
  {
    path: '/blogs',
    name: 'Blogs',
    element: <Blogs />,
  },
  {
    path: '/blogs/:blogId',
    name: 'Blog Details',
    element: <BlogDetails />,
  },
  {
    path: '/invitation/accept',
    name: 'Accept Invitation',
    element: <AcceptInvitation />,
  },
  {
    path: '/invitation/decline',
    name: 'Decline Invitation',
    element: <DeclineInvitation />,
  },
  {
    path: '/privacy-terms',
    name: 'Privacy And Terms',
    element: <PrivacyAndTermPage />,
  },
  {
    path: '*',
    name: 'not-found',
    element: <NotFoundPage />,
  },
  {
    path: '/not-found',
    name: 'Not Found',
    element: <NotFoundPage />,
  },
]

export const profilePagesRoutes: RoutesProps[] = [
  {
    path: '/profile/feed',
    name: 'Feed',
    element: <ProfileFeed />,
  },
  {
    path: '/profile/about',
    name: 'About',
    element: <ProfileAbout />,
  },
  {
    path: '/profile/connections',
    name: 'Connections',
    element: <ProfileConnections />,
  },
  {
    path: '/profile/media',
    name: 'Media',
    element: <ProfileMedia />,
  },
  {
    path: '/profile/videos',
    name: 'Video',
    element: <ProfileVideos />,
  },
  {
    path: '/profile/events',
    name: 'Events',
    element: <ProfileEvents />,
  },
  {
    path: '/profile/activity',
    name: 'Activity',
    element: <ProfileActivity />,
  },
  {
    path: '/profile/edit',
    name: 'Edit Profile',
    element: <ProfileEdit />,
  },
]

export const authRoutes: RoutesProps[] = [
  {
    path: '/auth/sign-in',
    name: 'Sign In',
    element: <SignIn />,
  },
  {
    path: '/auth/sign-up',
    name: 'Sign Up',
    element: <SignUp />,
  },
  {
    path: '/auth/forgot-pass',
    name: 'Sign In',
    element: <ForgotPass />,
  },
  {
    path: '/auth-advance/sign-in',
    name: 'Sign In Advance',
    element: <SignInAdvance />,
  },
  {
    path: '/auth-advance/sign-up',
    name: 'Sign Up Advance',
    element: <SignUpAdvance />,
  },
  {
    path: '/auth-advance/forgot-pass',
    name: 'Sign Up Advance',
    element: <ForgotPassAdvance />,
  },
  {
    path: '/modern-auth/sign-in',
    name: 'Modern Sign In',
    element: <ModernSignIn />,
  },
  {
    path: '/modern-auth/sign-up',
    name: 'Modern Sign Up',
    element: <ModernSignUp />,
  },
  {
    path: '/modern-auth/forgot-password',
    name: 'Modern Forgot Password',
    element: <ModernForgotPassword />,
  },
  {
    path: '/terms',
    name: 'Terms of Service',
    element: <TermsOfService />,
  },
  {
    path: '/privacy',
    name: 'Privacy Policy',
    element: <PrivacyPolicy />,
  },
]

export const appRoutes = [
  ...otherRoutes,
]

export const feedRoutes = [
  ...initialRoutes,
  ...generalRoutes,
]
