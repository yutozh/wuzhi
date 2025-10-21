// pages/add/add.ts
Page({
  data: {
    formData: {
      name: '',
      category: '',
      purchaseDate: '',
      price: ''
    },
    categories: ['电子产品', '服装', '家居用品', '图书', '食品', '其他'] as string[],
    categoryIndex: -1,
    today: '',
    submitting: false,
    recentItems: [] as any[]
  },

  onLoad: function (options: any) {
    // 设置今天的日期
    const today = new Date()
    const year = today.getFullYear()
    const month = String(today.getMonth() + 1).padStart(2, '0')
    const day = String(today.getDate()).padStart(2, '0')
    
    this.setData({
      today: `${year}-${month}-${day}`
    })

    this.loadCategories()
    this.loadRecentItems()
  },

  // 加载分类列表
  loadCategories: function () {
    const app = getApp()
    app.request({
      url: '/api/categories',
      method: 'GET'
    }).then((categories: string[]) => {
      this.setData({
        categories: ['全部', ...categories]
      })
    }).catch((error: any) => {
      console.error('加载分类失败:', error)
    })
  },

  // 加载最近添加的物品
  loadRecentItems: function () {
    const app = getApp()
    app.request({
      url: '/api/items/recent',
      method: 'GET',
      data: { limit: 5 }
    }).then((items: any[]) => {
      this.setData({
        recentItems: items
      })
    }).catch((error: any) => {
      console.error('加载最近物品失败:', error)
    })
  },

  // 物品名称输入
  onNameInput: function (e: any) {
    this.setData({
      'formData.name': e.detail.value
    })
  },

  // 分类选择
  onCategoryChange: function (e: any) {
    const index = e.detail.value
    this.setData({
      categoryIndex: index,
      'formData.category': this.data.categories[index]
    })
  },

  // 日期选择
  onDateChange: function (e: any) {
    this.setData({
      'formData.purchaseDate': e.detail.value
    })
  },

  // 价格输入
  onPriceInput: function (e: any) {
    let value = e.detail.value
    // 限制只能输入数字和小数点
    value = value.replace(/[^\d.]/g, '')
    // 限制只能有一个小数点
    const dotIndex = value.indexOf('.')
    if (dotIndex !== -1) {
      value = value.substring(0, dotIndex + 1) + value.substring(dotIndex + 1).replace(/\./g, '')
      // 限制小数点后最多2位
      if (value.length - dotIndex > 3) {
        value = value.substring(0, dotIndex + 3)
      }
    }
    
    this.setData({
      'formData.price': value
    })
  },

  // 表单验证
  validateForm: function () {
    const { name, category, purchaseDate, price } = this.data.formData
    
    if (!name.trim()) {
      wx.showToast({
        title: '请输入物品名称',
        icon: 'none'
      })
      return false
    }
    
    if (!category) {
      wx.showToast({
        title: '请选择物品类型',
        icon: 'none'
      })
      return false
    }
    
    if (!purchaseDate) {
      wx.showToast({
        title: '请选择购入日期',
        icon: 'none'
      })
      return false
    }
    
    if (!price || parseFloat(price) <= 0) {
      wx.showToast({
        title: '请输入有效价格',
        icon: 'none'
      })
      return false
    }
    
    return true
  },

  // 提交表单
  onSubmit: function () {
    if (!this.validateForm()) {
      return
    }

    this.setData({ submitting: true })
    const app = getApp()

    const submitData = {
      name: this.data.formData.name.trim(),
      category: this.data.formData.category,
      purchase_date: this.data.formData.purchaseDate,
      price: parseFloat(this.data.formData.price)
    }

    app.request({
      url: '/api/items',
      method: 'POST',
      data: submitData
    }).then((response: any) => {
      this.setData({ submitting: false })
      wx.showToast({
        title: '添加成功',
        icon: 'success'
      })
      
      // 重置表单
      this.onReset()
      
      // 刷新最近添加列表
      this.loadRecentItems()
      
      // 延迟跳转到首页
      setTimeout(() => {
        wx.switchTab({
          url: '/pages/index/index'
        })
      }, 1500)
      
    }).catch((error: any) => {
      this.setData({ submitting: false })
      console.error('添加物品失败:', error)
      wx.showToast({
        title: '添加失败',
        icon: 'none'
      })
    })
  },

  // 重置表单
  onReset: function () {
    this.setData({
      formData: {
        name: '',
        category: '',
        purchaseDate: '',
        price: ''
      },
      categoryIndex: -1
    })
  },

  // 快速添加（基于最近添加的物品）
  onQuickAdd: function (e: any) {
    const item = e.currentTarget.dataset.item
    
    wx.showModal({
      title: '快速添加',
      content: `是否基于"${item.name}"的信息快速添加？`,
      success: (res: any) => {
        if (res.confirm) {
          // 找到分类在数组中的索引
          const categoryIndex = this.data.categories.indexOf(item.category)
          
          this.setData({
            formData: {
              name: item.name,
              category: item.category,
              purchaseDate: this.data.today, // 使用今天的日期
              price: item.price.toString()
            },
            categoryIndex: categoryIndex
          })
        }
      }
    })
  }
})