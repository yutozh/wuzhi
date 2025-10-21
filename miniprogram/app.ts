// app.ts
App<IAppOption>({
  globalData: {
    baseUrl: "https://your-api-domain.com", // 请替换为你的API域名
    userInfo: undefined,
    itemManager: undefined,
  },

  onLaunch: function () {
    console.log("小程序启动");
    // 检查微信版本
    const systemInfo = wx.getSystemInfoSync();
    console.log("系统信息:", systemInfo);

    this.checkLogin();
    // 展示本地存储能力
    const logs = wx.getStorageSync("logs") || [];
    logs.unshift(Date.now());
    wx.setStorageSync("logs", logs);

    // 登录
    wx.login({
      success: (res) => {
        console.log(res.code);
        // 发送 res.code 到后台换取 openId, sessionKey, unionId
      },
    });
  },

  onShow: function () {
    console.log("小程序显示");
  },

  onHide: function () {
    console.log("小程序隐藏");
  },

  // 检查登录状态
  checkLogin: function () {
    const token = wx.getStorageSync("token");
    if (token) {
      // 验证token有效性
      this.request({
        url: "/api/auth/verify",
        method: "GET",
      })
        .then((response: any) => {
          console.log("token验证成功");
        })
        .catch((error: any) => {
          console.log("token验证失败，清除本地token");
          wx.removeStorageSync("token");
        });
    }
  },

  // 统一请求方法
  request: function (options: any) {
    return new Promise((resolve, reject) => {
      const token = wx.getStorageSync("token");

      wx.request({
        url: this.globalData.baseUrl + options.url,
        method: options.method || "GET",
        data: options.data || {},
        header: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : "",
          ...options.header,
        },
        success: (res: any) => {
          if (res.statusCode === 200) {
            resolve(res.data);
          } else if (res.statusCode === 401) {
            // 未授权，清除本地token
            wx.removeStorageSync("token");
            this.showError("登录已过期，请重新登录");
            reject(new Error("未授权"));
          } else {
            reject(new Error((res.data as any).message || "请求失败"));
          }
        },
        fail: (err: any) => {
          console.error("请求失败:", err);
          this.showError("网络请求失败");
          reject(err);
        },
      });
    });
  },

  // 显示成功提示
  showSuccess: function (title: string, duration = 2000) {
    wx.showToast({
      title: title,
      icon: "success",
      duration: duration,
    });
  },

  // 显示错误提示
  showError: function (title: string, duration = 2000) {
    wx.showToast({
      title: title,
      icon: "none",
      duration: duration,
    });
  },

  // 显示加载中
  showLoading: function (title = "加载中...") {
    wx.showLoading({
      title: title,
      mask: true,
    });
  },

  // 隐藏加载中
  hideLoading: function () {
    wx.hideLoading();
  },

  // 格式化日期
  formatDate: function (date: any, format = "YYYY-MM-DD") {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");

    return format
      .replace("YYYY", year.toString())
      .replace("MM", month)
      .replace("DD", day);
  },

  // 格式化价格
  formatPrice: function (price: any) {
    return parseFloat(price || 0).toFixed(2);
  },
});
