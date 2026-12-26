import { homePathOf, isAdmin } from '../hooks/useMyAccount';
import { MyAccount } from '../type/restaurant';

// 로그인·가입을 마치면 돌아갈 곳 (BR-AUTH-0022). 소셜 로그인으로 다른 사이트에 다녀와도 남게 탭에 보관한다
const KEY = 'returnTo';
const AUTH_PATHS = ['/login', '/signup', '/find', '/password', '/admin/password'];
/** 로그인해야 보이는 곳. 로그아웃한 뒤에는 돌아갈 수 없다 */
const MEMBER_PATHS = ['/admin', '/me'];

/** 우리 사이트 안의 주소만 돌려준다. `//evil.com` 같은 값은 다른 사이트로 풀리므로 걸러진다 */
const parse = (path: string | null) => {
  if (!path?.startsWith('/')) return null;
  try {
    const url = new URL(path, window.location.origin);
    const isAuth = AUTH_PATHS.some((p) => url.pathname === p || url.pathname.startsWith(`${p}/`));
    // `/.//evil.com`은 우리 주소로 풀리지만 경로가 `//evil.com`이 된다
    const isOurs = url.origin === window.location.origin && !url.pathname.startsWith('//');
    return isOurs && !isAuth ? url : null;
  } catch {
    return null;
  }
};

/** 내 정보에서 머리의 닉네임을 눌러도 앞서 보던 화면을 잊지 않는다. 로그인이 필요해 막힌 때만 '/me'를 직접 넘긴다 */
export const rememberReturnTo = (path?: string) => {
  const { pathname, search, hash } = window.location;
  if (!path && pathname.startsWith('/me')) return;
  const target = path ?? pathname + search + hash;
  if (parse(target)) sessionStorage.setItem(KEY, target);
};

/** 글쓰기 주소면 그 식당의 게시판 */
const boardPath = (pathname: string) => pathname.replace(/\/board\/(new|\d+\/edit)$/, '/board');

/** 로그인하지 않고 돌아갈 곳. 로고를 누르거나 가입을 그만둘 때. 글쓰기는 회원만 쓰므로 그 식당의 게시판으로 */
export const returnPath = () => {
  const url = parse(sessionStorage.getItem(KEY));
  return url && !MEMBER_PATHS.some((p) => url.pathname.startsWith(p))
    ? boardPath(url.pathname) + url.search + url.hash
    : '/';
};

const canSeeAdminPage = (me: MyAccount, url: URL) => {
  const restaurantId = url.searchParams.get('restaurantId');
  if (isAdmin(me)) return url.pathname === '/admin/restaurants' || restaurantId !== null;
  return (
    url.pathname !== '/admin/restaurants' &&
    (restaurantId === null || Number(restaurantId) === me.restaurant?.restaurantId)
  );
};

/** 로그인한 계정이 갈 곳. 임시 비밀번호면 바꾼 뒤에 돌아가도록 남겨 둔다 */
export const takeReturnTo = (me: MyAccount): string => {
  const home = homePathOf(me);
  if (me.passwordChangeYn === 'Y') return home;
  const url = parse(sessionStorage.getItem(KEY));
  sessionStorage.removeItem(KEY);
  if (!url) return home;
  const isManager = isAdmin(me) || me.restaurant !== null;
  // 글쓰기는 회원만 쓴다
  if (isManager) url.pathname = boardPath(url.pathname);

  const isAdminPage = url.pathname === '/admin' || url.pathname.startsWith('/admin/');
  // 관리자가 게시판이나 메뉴 제안을 보다가 왔으면 보던 글로 돌아간다. 거기서 식당 댓글을 쓴다
  const isTalk = /^\/restaurants\/[^/]+\/(board|suggestions)(\/\d+)?$/.test(url.pathname);
  // 관리자가 다른 이용자 화면에서 왔거나 회원이 관리 화면에서 왔으면 자기 첫 화면으로 간다
  if (isManager ? !(isAdminPage ? canSeeAdminPage(me, url) : isTalk) : isAdminPage) return home;
  return url.pathname + url.search + url.hash;
};
