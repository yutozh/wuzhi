/// <reference path="./types/index.d.ts" />

interface IAppOption {
  globalData: {
    baseUrl: string;
    userInfo?: WechatMiniprogram.UserInfo;
    itemManager: ItemManager;
  };
  userInfoReadyCallback?: WechatMiniprogram.GetUserInfoSuccessCallback;
  // 添加自定义方法
  checkLogin: () => void;
  request: (options: any) => Promise<any>;
  showSuccess: (title: string, duration?: number) => void;
  showError: (title: string, duration?: number) => void;
  showLoading: (title?: string) => void;
  hideLoading: () => void;
  formatDate: (date: any, format?: string) => string;
  formatPrice: (price: any) => string;
}
