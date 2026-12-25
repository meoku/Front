// 저장·삭제·등록을 기다리는 동안의 로딩. main.tsx 에 한 번만 두고, 화면마다 따로 만들지 않는다
import { useSyncExternalStore } from 'react';
import { isRequestPending, subscribePending } from '../../api/pendingRequests';
import Loading from './Loading';

const RequestLoading = () =>
  useSyncExternalStore(subscribePending, isRequestPending) ? <Loading /> : null;

export default RequestLoading;
