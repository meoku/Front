// Admin.tsx
import InputMenus from '../../components/InputMenu';
import Navbar from '../../components/Navbar';
import { css } from '@emotion/react';
import Weather from '../../components/Weather';
import Day from '../../components/Day';
import LunchTime from '../../components/LunchTime';
import LunchBtn from '../../components/LunchBtn';
import { useQuery } from '@tanstack/react-query';
import { useRecoilState } from 'recoil';
import timeState from '../../store/atoms/time';
import { adminMenu } from '../../type/type';
import { useEffect, useState } from 'react';
import Loading from '../../components/common/Loading';
import { fetchAdminMenuData, uploadMenuData, uploadMenuFile } from '../../api/menuApi';
import { calculateDayArrAdmin, formatDate } from '../../utils/dateUtils';
import { DefaultAllAdminDataDaily } from '../../utils/defaultAdminDataDaily';
import { toBoardDays } from '../../components/menu/WeekMenuBoard';
import WeekMenu from '../../components/menu/WeekMenu';

interface RequestData {
  date: string;
}

const Admin = () => {
  const [date] = useRecoilState(timeState);
  const [selectedFile, setSelectedFile] = useState<File>();
  const [sendFileState, setSendFileState] = useState(false);
  const [fileData, setFileData] = useState();
  const [isLoading, setIsLoading] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const dayArr: [string | undefined, number, string][] = calculateDayArrAdmin(date);

  const requestData: RequestData = {
    date: formatDate(date),
  };

  const { data: fetchedMenuData, refetch } = useQuery({
    queryKey: ['data', requestData],
    queryFn: () => fetchAdminMenuData(requestData, sendFileState, dayArr, fileData),
    refetchOnWindowFocus: false,
  });

  const [menuData, setMenuData] = useState<adminMenu[]>([]);

  useEffect(() => {
    refetch();
    setSendFileState(false);
  }, [fileData]);

  useEffect(() => {
    if (fetchedMenuData) {
      setMenuData(fetchedMenuData);
    }
  }, [fetchedMenuData]);

  const postMenuData = async (data: adminMenu[]) => {
    for (let i = 0; i < 5; i++) {
      if (!data[i]) {
        data[i] = DefaultAllAdminDataDaily(dayArr[i][2]);
      }
      if (data[i].holidayFg === 'Y') {
        delete data[i].menuDetailsList;
      }
      if (data[i].holidayFg === 'N') {
        // 빈 줄은 보낼 때 빼므로, 메뉴 칸마다 이름과 메뉴 1줄 이상만 확인한다
        for (const detail of data[i].menuDetailsList || []) {
          if (!detail.menuDetailsName?.trim()) {
            alert(`${i + 1}번째 날에 이름이 없는 메뉴 칸이 있습니다.`);
            return;
          }
          if (!detail.subBridgeList.some((bridge) => bridge.menuItemName?.trim())) {
            alert(`${i + 1}번째 날 '${detail.menuDetailsName}' 메뉴가 비어 있습니다.`);
            return;
          }
        }
      }
    }
    try {
      setIsLoading(true);
      // 화면 상태는 그대로 두고 보낼 데이터에서만 빈 줄을 빼고 이름·스티커 앞뒤 공백을 정리한다
      const payload = data.map((day) => ({
        ...day,
        menuDetailsList: day.menuDetailsList?.map((detail) => ({
          ...detail,
          menuDetailsName: detail.menuDetailsName?.trim() ?? '',
          dailyMenuCategory: detail.dailyMenuCategory?.trim() || null,
          subBridgeList: detail.subBridgeList.filter((bridge) => bridge.menuItemName?.trim()),
        })),
      }));
      console.log('Sending data:', payload);
      await uploadMenuData(payload);
      alert('저장성공');
    } catch (error) {
      console.error('Failed to post data:', error);
      alert('저장실패');
    } finally {
      setIsLoading(false);
    }
  };

  const postMenuFile = async () => {
    if (!selectedFile) {
      alert('파일이 선택되지 않았습니다.');
      return;
    }
    setIsLoading(true);
    const formData = new FormData();
    formData.append('menuFile', selectedFile);

    try {
      const data = await uploadMenuFile(selectedFile);
      setFileData(data);
      setSendFileState(true);
    } catch (error) {
      console.error('Failed to upload file:', error);
      alert('파일 업로드 실패');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setSelectedFile(e.target.files[0]);
    }
  };

  // 메인 화면과 같은 함수·컴포넌트로 그린다 (지금 입력 중인 값 기준)
  const previewDays = toBoardDays(dayArr, menuData, () => false);

  return (
    <div
      css={css`
        height: 1200px;
      `}
    >
      {isLoading && <Loading />}
      {isPreviewOpen && (
        // 메인 화면과 같은 WeekMenuBoard 로 지금 입력 중인 내용을 그린다
        <div
          role="dialog"
          aria-label="식단 미리보기"
          onClick={() => setIsPreviewOpen(false)}
          css={css`
            position: fixed;
            inset: 0;
            z-index: 1000;
            overflow: auto;
            background: rgba(0, 0, 0, 0.5);
          `}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            css={css`
              width: max-content;
              margin: 40px auto;
              padding: 20px 30px 40px;
              border-radius: 12px;
              background: var(--background_color_01);
            `}
          >
            <div
              css={css`
                display: flex;
                justify-content: space-between;
                align-items: center;
              `}
            >
              <b>미리보기 (저장 전)</b>
              <button type="button" onClick={() => setIsPreviewOpen(false)}>
                닫기
              </button>
            </div>
            <WeekMenu days={previewDays} />
          </div>
        </div>
      )}
      <Navbar />
      <div
        css={css`
          display: flex;
          justify-content: center;
          margin-top: 1.25rem;
          height: 96px;
          flex-wrap: nowrap;
        `}
      >
        <Weather />
        <Day time={'점심'} />
        <LunchTime />
        <LunchBtn />
      </div>
      {/* 화면이 5일치보다 좁으면 가로 스크롤, 넓으면 가운데 정렬 */}
      <div
        css={css`
          overflow-x: auto;
        `}
      >
        <div
          css={css`
            width: max-content;
            margin: 0 auto;
          `}
        >
          <div
            css={css`
              display: flex;
              justify-content: flex-end;
              align-items: center;
              margin: 20px 10px;
            `}
          >
            <input type="file" accept="*.pdf image/*" onChange={handleFileChange} />
            <button
              css={css`
                background-color: orange;
                margin-right: 10px;
              `}
              onClick={() => {
                if (confirm('사진을 전송 하시겠습니까?')) {
                  postMenuFile();
                } else {
                  return;
                }
              }}
            >
              사진 전송
            </button>
            <button
              css={css`
                background-color: orange;
                margin-right: 10px;
              `}
              onClick={() => setIsPreviewOpen(true)}
            >
              미리보기
            </button>
            <button
              css={css`
                background-color: orange;
              `}
              onClick={() => {
                for (let i = 0; i < menuData.length; i++) {
                  if (menuData[i]) {
                    menuData[i].menuDate = dayArr[i][2];
                  }
                }
                if (confirm('등록 하시겠습니까?')) {
                  postMenuData(menuData);
                }
              }}
            >
              등록하기
            </button>
          </div>
          <div
            css={css`
              display: flex;
              justify-content: center;
              align-items: flex-start;
              padding-bottom: 20px;
            `}
          >
            {(menuData?.[0] || DefaultAllAdminDataDaily(dayArr[0][2])) && (
              <InputMenus
                menuData={menuData[0] ?? DefaultAllAdminDataDaily(dayArr[0][2])}
                dayWeek={dayArr[0][0]}
                day={dayArr[0][1]}
                onChange={(updatedMenu) => {
                  setMenuData((prev) => {
                    const newMenus = [...prev];
                    newMenus[0] = updatedMenu;
                    return newMenus;
                  });
                }}
              />
            )}
            {(menuData?.[1] || DefaultAllAdminDataDaily(dayArr[1][2])) && (
              <InputMenus
                menuData={menuData[1] ?? DefaultAllAdminDataDaily(dayArr[1][2])}
                dayWeek={dayArr[1][0]}
                day={dayArr[1][1]}
                onChange={(updatedMenu) => {
                  setMenuData((prev) => {
                    const newMenus = [...prev];
                    newMenus[1] = updatedMenu;
                    return newMenus;
                  });
                }}
              />
            )}
            {(menuData?.[2] || DefaultAllAdminDataDaily(dayArr[2][2])) && (
              <InputMenus
                menuData={menuData[2] ?? DefaultAllAdminDataDaily(dayArr[2][2])}
                dayWeek={dayArr[2][0]}
                day={dayArr[2][1]}
                onChange={(updatedMenu) => {
                  setMenuData((prev) => {
                    const newMenus = [...prev];
                    newMenus[2] = updatedMenu;
                    return newMenus;
                  });
                }}
              />
            )}
            {(menuData?.[3] || DefaultAllAdminDataDaily(dayArr[3][2])) && (
              <InputMenus
                menuData={menuData[3] ?? DefaultAllAdminDataDaily(dayArr[3][2])}
                dayWeek={dayArr[3][0]}
                day={dayArr[3][1]}
                onChange={(updatedMenu) => {
                  setMenuData((prev) => {
                    const newMenus = [...prev];
                    newMenus[3] = updatedMenu;
                    return newMenus;
                  });
                }}
              />
            )}
            {(menuData?.[4] || DefaultAllAdminDataDaily(dayArr[4][2])) && (
              <InputMenus
                menuData={menuData[4] ?? DefaultAllAdminDataDaily(dayArr[4][2])}
                dayWeek={dayArr[4][0]}
                day={dayArr[4][1]}
                onChange={(updatedMenu) => {
                  setMenuData((prev) => {
                    const newMenus = [...prev];
                    newMenus[4] = updatedMenu;
                    return newMenus;
                  });
                }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Admin;
