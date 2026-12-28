// 用户资料实体

/** 当前登录用户（「我」）的资料 */
export interface UserProfile {
  id: string;
  /** 昵称 */
  name: string;
  /** 头衔 / 协议标识 */
  title: string;
  /** 常规头像（导航栏、消息流等小尺寸场景） */
  avatar: string;
  /** 大头像（设置页资料卡） */
  avatarLarge: string;
}
