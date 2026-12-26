import AuthLayout from '../auth/AuthLayout';
import Loading from './Loading';

/** 보여 줄 것을 아직 모르는 화면. 머리와 푸터는 그대로 두어 화면이 하얗게 비지 않게 한다 */
const LoadingPage = () => (
  <AuthLayout>
    <Loading />
  </AuthLayout>
);

export default LoadingPage;
