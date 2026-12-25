// 식당 안내·미리보기의 알림. 잠깐 뜨는 알림이 있으면 그것을, 없으면 충돌 알림을 보인다 (메뉴 등록과 같다)
import { useState } from 'react';
import AdminDialog from './AdminDialog';
import Toast from './Toast';

/** 메인 게시판·원산지 편집과 공지 편집이 같이 쓴다 */
interface NoticeSource {
  toast: { id: number; text: string; done: boolean } | null;
  setToast: (toast: null) => void;
  conflict: string | null;
  reload: () => Promise<void>;
}

const GuideNotice = ({ editor, className }: { editor: NoticeSource; className?: string }) => {
  const [confirmReload, setConfirmReload] = useState(false);
  const { toast, conflict } = editor;
  return (
    <>
      {toast ? (
        <Toast
          key={toast.id}
          className={className}
          done={toast.done}
          onClose={() => editor.setToast(null)}
        >
          {toast.text}
        </Toast>
      ) : (
        conflict && (
          // [새로 불러오기]를 누를 때까지 남는다. 그동안 적던 글도 남는다
          <Toast key="conflict" className={className} persist onClose={() => undefined}>
            {conflict}
            <button type="button" onClick={() => setConfirmReload(true)}>
              새로 불러오기
            </button>
          </Toast>
        )
      )}
      {confirmReload && (
        <AdminDialog
          title="새로 불러올까요?"
          description="적은 내용이 지워지고 저장된 내용으로 바뀌어요."
          confirmText="새로 불러오기"
          onCancel={() => setConfirmReload(false)}
          onConfirm={async () => {
            setConfirmReload(false);
            await editor.reload();
          }}
        />
      )}
    </>
  );
};

export default GuideNotice;
