// pages/mine/mine.ts
Page({
  data: {
    totalItems: 0,
    totalValue: '0.00',
    categoryCount: 0,
    categoryStats: [] as any[]
  },

  onLoad: function (options: any) {
    this.loadStats()
  },

  onShow: function () {
    this.loadStats()
  },

  // 加载统计数据
  loadStats: function () {
    const app = getApp()
    
    Promise.all([
      this.loadTotalStats(),
      this.loadCategoryStats()
    ]).catch((error: any) => {
      console.error('加载统计数据失败:', error)
      app.showError('加载统计数据失败')
    })
  },

  // 加载总体统计
  loadTotalStats: function () {
    const app = getApp()
    return app.request({
      url: '/api/stats/total',
      method: 'GET'
    }).then((stats: any) => {
      this.setData({
        totalItems: stats.total_items || 0,
        totalValue: (stats.total_value || 0).toFixed(2),
        categoryCount: stats.category_count || 0
      })
    })
  },

  // 加载分类统计
  loadCategoryStats: function () {
    const app = getApp()
    return app.request({
      url: '/api/stats/category',
      method: 'GET'
    }).then((categoryStats: any[]) => {
      // 格式化价格显示
      const formattedStats = categoryStats.map(item => ({
        ...item,
        total_value: (item.total_value || 0).toFixed(2)
      }))
      
      this.setData({
        categoryStats: formattedStats
      })
    })
  },

  // 导出数据
  onExportData: function () {
    wx.showLoading({
      title: '导出中...'
    })

    const app = getApp()
    app.request({
      url: '/api/export',
      method: 'GET'
    }).then((response: any) => {
      wx.hideLoading()
      
      // 这里可以实现导出功能，比如生成CSV文件或者分享数据
      wx.showModal({
        title: '导出成功',
        content: '数据已导出，您可以通过分享功能发送给其他设备。',
        showCancel: false
      })
    }).catch((error: any) => {
      wx.hideLoading()
      console.error('导出数据失败:', error)
      wx.showToast({
        title: '导出失败',
        icon: 'none'
      })
    })
  },

  // 导入数据
  onImportData: function () {
    wx.showModal({
      title: '导入数据',
      content: '此功能将在后续版本中提供，敬请期待。',
      showCancel: false
    })
  },

  // 备份数据
  onBackupData: function () {
    wx.showLoading({
      title: '备份中...'
    })

    const app = getApp()
    app.request({
      url: '/api/backup',
      method: 'POST'
    }).then((response: any) => {
      wx.hideLoading()
      wx.showToast({
        title: '备份成功',
        icon: 'success'
      })
    }).catch((error: any) => {
      wx.hideLoading()
      console.error('备份数据失败:', error)
      wx.showToast({
        title: '备份失败',
        icon: 'none'
      })
    })
  },

  // 清除数据
  onClearData: function () {
    wx.showModal({
      title: '确认清除',
      content: '此操作将删除所有物品数据，且无法恢复。确定要继续吗？',
      confirmText: '确定清除',
      confirmColor: '#ff4444',
      success: (res: any) => {
        if (res.confirm) {
          this.clearAllData()
        }
      }
    })
  },

  // 执行清除数据
  clearAllData: function () {
    wx.showLoading({
      title: '清除中...'
    })

    const app = getApp()
    app.request({
      url: '/api/items/clear',
      method: 'DELETE'
    }).then((response: any) => {
      wx.hideLoading()
      wx.showToast({
        title: '清除成功',
        icon: 'success'
      })
      
      // 重新加载统计数据
      this.loadStats()
    }).catch((error: any) => {
      wx.hideLoading()
      console.error('清除数据失败:', error)
      wx.showToast({
        title: '清除失败',
        icon: 'none'
      })
    })
  }
})