import React from 'react';
import ReactDOM from 'react-dom/client';
import RestaurantGate, { HomeRedirect } from './pages/Restaurant/RestaurantGate.tsx';
import App from './App.tsx';
import BoardPage from './pages/Community/BoardPage.tsx';
import PostFormPage from './pages/Community/PostFormPage.tsx';
import PostPage from './pages/Community/PostPage.tsx';
import SuggestionPage from './pages/Community/SuggestionPage.tsx';
import RestaurantSearchPage from './pages/Restaurant/RestaurantSearchPage.tsx';
import './styles/tokens.css';
import './index.css';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom';
import NotFoundPage from './pages/common/NotFoundPage.tsx';
import Admin from './pages/admin/Admin.tsx';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import 'slick-carousel/slick/slick.css';
import 'slick-carousel/slick/slick-theme.css';
import { RecoilRoot } from 'recoil';
import LoginPage from './pages/Login/LoginPage.tsx';
import ProtectedRoute from './components/admin/ProtectedRoute.tsx';
import TemplatePage from './pages/admin/TemplatePage.tsx';
import RestaurantManagePage from './pages/admin/RestaurantManagePage.tsx';
import PasswordPage from './pages/admin/PasswordPage.tsx';
import RestaurantInfoPage from './pages/admin/RestaurantInfoPage.tsx';
import CommunityPage from './pages/admin/CommunityPage.tsx';
import GuidePage from './pages/admin/GuidePage.tsx';
import SignUpPage from './pages/SignUp/SignUpPage.tsx';
import AccountStep from './pages/SignUp/AccountStep.tsx';
import RestaurantStep from './pages/SignUp/RestaurantStep.tsx';
import SocialStep from './pages/SignUp/SocialStep.tsx';
import SocialCallbackPage from './pages/Login/SocialCallbackPage.tsx';
import FindPage from './pages/Account/FindPage.tsx';
import NewPasswordPage from './pages/Account/NewPasswordPage.tsx';
import { MENU_LIKES_OPEN } from './hooks/useMenuLikes';
import LikesPage from './pages/Account/LikesPage';
import MePage from './pages/Account/MePage.tsx';
import FlashToast from './components/common/FlashToast.tsx';
import LegalPage from './pages/Legal/LegalPage.tsx';
import { terms } from './legal/terms.ts';
import { privacy } from './legal/privacy.ts';
import { onOtherTabLogin } from './api/session.ts';
import LoadingOverlay from './components/common/LoadingOverlay.tsx';
import RequestLoading from './components/common/RequestLoading.tsx';
import { registerSW } from 'virtual:pwa-register';

registerSW({
  onNeedRefresh() {
    location.reload(); // 새 버전 있으면 자동 새로고침
  },
  onRegistered(sw: { update: () => void }) {
    sw?.update(); // 앱 실행 시 확인
    setInterval(
      () => {
        sw?.update();
      },
      5 * 60 * 1000,
    ); // 5분마다 새 버전 확인
  },
});

const router = createBrowserRouter([
  {
    path: '/',
    element: <HomeRedirect />,
    errorElement: <NotFoundPage />,
  },
  {
    path: '/restaurants/:addressCode',
    element: <RestaurantGate />,
    children: [
      { index: true, element: <App /> },
      { path: 'board', element: <BoardPage /> },
      { path: 'board/new', element: <PostFormPage /> },
      { path: 'board/:postId', element: <PostPage /> },
      { path: 'board/:postId/edit', element: <PostFormPage /> },
      { path: 'suggestions/:postId?', element: <SuggestionPage /> },
    ],
  },
  {
    path: '/restaurants',
    element: <RestaurantSearchPage />,
  },
  {
    path: '/admin',
    element: (
      <ProtectedRoute>
        <Admin />
      </ProtectedRoute>
    ),
  },
  {
    path: '/admin/restaurants',
    element: (
      <ProtectedRoute adminOnly>
        <RestaurantManagePage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/admin/password',
    element: (
      <ProtectedRoute>
        <PasswordPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/admin/info',
    element: (
      <ProtectedRoute>
        <RestaurantInfoPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/admin/guide',
    element: (
      <ProtectedRoute>
        <GuidePage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/admin/community',
    element: (
      <ProtectedRoute>
        <CommunityPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/admin/template',
    element: (
      <ProtectedRoute>
        <TemplatePage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/login/:provider',
    element: <SocialCallbackPage />,
  },
  {
    path: '/signup',
    element: <SignUpPage />,
    children: [
      { index: true, element: <AccountStep /> },
      { path: 'social', element: <SocialStep /> },
      { path: 'restaurant', element: <RestaurantStep /> },
    ],
  },
  {
    path: '/find',
    element: <FindPage />,
  },
  {
    path: '/password',
    element: <NewPasswordPage />,
  },
  {
    path: '/me',
    element: <MePage />,
  },
  {
    path: '/me/likes',
    element: MENU_LIKES_OPEN ? <LikesPage /> : <Navigate to="/" replace />,
  },
  {
    path: '/terms',
    element: <LegalPage key="terms" document={terms} />,
  },
  {
    path: '/privacy',
    element: <LegalPage key="privacy" document={privacy} />,
  },
  // {
  //   path: "/ex",
  //   element: <ExForm />,
  // },
]);
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // 기본값은 3회(1s/2s/4s)라 오류 안내가 7초나 지나서야 뜬다.
      // 일시적인 끊김은 1회 재시도로 대부분 걸러지므로 1회로 줄인다.
      retry: 1,
    },
  },
});

// 한 브라우저에는 한 계정만 로그인된다 (BR-AUTH-0010). 다른 탭에서 바뀌면 앞 계정의 정보를 버리고 다시 읽는다
onOtherTabLogin(() => queryClient.resetQueries());

// 약관 창을 연 채 새로고침하면 창은 닫히고 쌓은 주소만 남는다. 되돌려 두어야 뒤로 가기가 헛돌지 않는다 (LegalPopup)
if (window.history.state?.popup) window.history.back();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <RecoilRoot>
        <RouterProvider router={router} />
        <RequestLoading />
        <LoadingOverlay />
        <FlashToast />
      </RecoilRoot>
    </QueryClientProvider>
  </React.StrictMode>,
);
