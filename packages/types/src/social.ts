// 社交圈实体

/** 社交圈用户（推荐用户 / 用户主页） */
export interface User {
  id: string;
  name: string;
  avatar: string;
  cover: string;
  tagline: string;
  tags: string[];
  friends: number;
  posts: number;
  location: string;
}

/** 社交圈动态 */
export interface Post {
  id: number;
  user: User;
  content: string;
  images: string[];
  time: string;
  likes: number;
  comments: number;
}
