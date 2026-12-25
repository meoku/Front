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
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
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
import { onOtherTabLogin } from './api/session.ts';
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
    path: '/signup',
    element: <SignUpPage />,
  },
  // {
  //   path: "/ex",
  //   element: <ExForm />,
  // },
]);
async function enableMocking() {
  if (process.env.NODE_ENV !== 'development') {
    return;
  }

  const { worker } = await import('./mocks/browser');

  // `worker.start()` returns a Promise that resolves
  // once the Service Worker is up and ready to intercept requests.
  return worker.start();
}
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

enableMocking().then(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <QueryClientProvider client={queryClient}>
        <RecoilRoot>
          <RouterProvider router={router} />
          <RequestLoading />
        </RecoilRoot>
      </QueryClientProvider>
    </React.StrictMode>,
  );
});
