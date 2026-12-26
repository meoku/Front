import { css } from '@emotion/react';
import { FormEvent, useId, useState } from 'react';
import {
  checkManagerId,
  checkRestaurantName,
  createRestaurant,
  RESTAURANT_NAME_MAX,
} from '../../api/adminApi';
import { isManagerId, useAvailability } from '../../hooks/useAvailability';
import { getErrorMessage } from '../../utils/apiError';
import { overText } from '../common/LimitText';
import AdminButton from './AdminButton';
import AvailabilityField from './AvailabilityField';
import { OneTimeSecret } from './TemporaryPassword';
import { detailCss, detailTitleCss, msgCss } from './adminStyles';

interface RestaurantCreateFormProps {
  onCreated: (secret: OneTimeSecret, addressCode?: string) => void;
  onCancel: () => void;
}

/** 식당 등록 칸. 이름과 아이디가 모두 쓸 수 있을 때만 등록된다 (BR-UX-0003) */
const RestaurantCreateForm = ({ onCreated, onCancel }: RestaurantCreateFormProps) => {
  const id = useId();
  const [name, setName] = useState('');
  const [managerId, setManagerId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const newName = name.trim();
  const nameOver = overText(newName, RESTAURANT_NAME_MAX);
  const newId = managerId.trim();
  const nameCheck = useAvailability(
    newName,
    newName !== '' && !nameOver,
    'name',
    checkRestaurantName,
  );
  const idCheck = useAvailability(newId, isManagerId(newId), 'managerId', checkManagerId);
  const ready = nameCheck.status === 'available' && idCheck.status === 'available';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (pending || !ready) return;
    setPending(true);
    setError(null);
    try {
      const created = await createRestaurant(newName, newId);
      onCreated(
        {
          title: '등록했어요',
          managerId: created.managerId ?? newId,
          temporaryPassword: created.temporaryPassword ?? '',
        },
        created.addressCode,
      );
    } catch (err) {
      setError(getErrorMessage(err, '저장하지 못했어요. 다시 시도해 주세요.'));
      setPending(false);
    }
  };

  return (
    <form onSubmit={submit} aria-labelledby={`${id}-title`} css={detailCss}>
      <h2 id={`${id}-title`} css={detailTitleCss}>
        새 식당 등록
      </h2>
      <div
        css={css`
          display: flex;
          flex-direction: column;
          gap: var(--space_4);
          margin: var(--space_6) 0 var(--space_4);
        `}
      >
        <AvailabilityField
          label="식당 이름"
          kind="restaurantName"
          status={nameCheck.status}
          onRecheck={nameCheck.recheck}
          error={nameOver}
          autoFocus
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError(null);
          }}
        />
        <AvailabilityField
          label="첫 관리자 아이디"
          kind="managerId"
          status={idCheck.status}
          onRecheck={idCheck.recheck}
          value={managerId}
          onChange={(e) => {
            setManagerId(e.target.value);
            setError(null);
          }}
        />
        <p
          css={css`
            font-size: 13px;
            line-height: 20px;
            word-break: keep-all;
            color: var(--color_05);
          `}
        >
          이용자 접속 링크는 등록하면 자동으로 만들어지고, 나중에 바꿀 수 없어요. 새 식당은 비공개로
          시작해요.
        </p>
      </div>
      <div
        css={css`
          display: flex;
          align-items: center;
          gap: var(--space_2);
          margin-bottom: var(--space_4);
        `}
      >
        {/* 확인이 끝난 뒤 다른 사람이 먼저 쓴 경우. 어느 칸인지는 서버 문장에 있다 */}
        <p
          role="alert"
          css={[
            msgCss('err'),
            css`
              flex: 1;
              min-width: 0;
            `,
          ]}
        >
          {error}
        </p>
        <AdminButton type="button" onClick={onCancel}>
          취소
        </AdminButton>
        <AdminButton type="submit" dark aria-disabled={pending || !ready}>
          등록하기
        </AdminButton>
      </div>
    </form>
  );
};

export default RestaurantCreateForm;
