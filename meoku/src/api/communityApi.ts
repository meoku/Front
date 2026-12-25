// 이용자 게시판과 메뉴 제안
import axiosInstance from './axiosConfig';

export type PostKind = 'BOARD' | 'SUGGESTION';

export interface Post {
  postId: number;
  kind: PostKind;
  title: string;
  /** 게시판 목록에는 없다 */
  content: string | null;
  /** 탈퇴했으면 null */
  nickname: string | null;
  /** '2026-10-01T12:48' */
  createdDate: string;
  edited: boolean;
  likeCount: number;
  commentCount: number;
  restaurantAnswered: boolean;
  mine: boolean;
  liked: boolean;
  reported: boolean;
  /** 내 글이 숨겨졌을 때만 */
  hidden: 'ADMIN' | 'REPORT' | null;
  answerStatus: 'REVIEWING' | 'PLANNED' | 'DIFFICULT' | null;
  answerText: string | null;
}

export interface PostPage {
  items: Post[];
  hasMore: boolean;
}

/** 회원은 내 글 표시가 있는 회원용 주소로, 아니면 로그인 없이 보는 주소로 조회한다 */
const postsPath = (addressCode: string, member: boolean) =>
  member
    ? `/community/${encodeURIComponent(addressCode)}/posts`
    : `/public/restaurants/${encodeURIComponent(addressCode)}/posts`;

/** 최신순 20개씩. before 는 앞서 받은 마지막 글 번호 */
export const fetchPosts = async (
  addressCode: string,
  member: boolean,
  kind: PostKind,
  before?: number,
): Promise<PostPage> => {
  const response = await axiosInstance.get<PostPage>(postsPath(addressCode, member), {
    params: { kind, before },
  });
  return response.data;
};

export const fetchPost = async (
  addressCode: string,
  member: boolean,
  postId: number,
): Promise<Post> => {
  const response = await axiosInstance.get<Post>(`${postsPath(addressCode, member)}/${postId}`);
  return response.data;
};

export interface PostText {
  title: string;
  content: string;
}

export const writePost = async (
  addressCode: string,
  kind: PostKind,
  text: PostText,
): Promise<Post> =>
  (await axiosInstance.post<Post>(postsPath(addressCode, true), { kind, ...text })).data;

export const editPost = async (
  addressCode: string,
  postId: number,
  text: PostText,
): Promise<Post> =>
  (await axiosInstance.put<Post>(`${postsPath(addressCode, true)}/${postId}`, text)).data;

export const deletePost = async (addressCode: string, postId: number): Promise<void> => {
  await axiosInstance.delete(`${postsPath(addressCode, true)}/${postId}`);
};
