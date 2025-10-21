import {
  Item,
  SearchCondition,
  EntityType,
  SearchResult,
} from "../../static/types/ItemTypes";

import { ItemManager } from "../../utils/ItemManager";
import { toCents, toPrice } from "@/miniprogram/utils/util";
import { eventBus } from "../../utils/eventBus";

const app = getApp();

// 分类颜色映射
const CATEGORY_COLORS: { [key: string]: string } = {
  数码产品: "#007AFF",
  衣物鞋包: "#FF3B30",
  日常家居: "#34C759",
  图书: "#FF9500",
  运动: "#5856D6",
  美妆: "#FF2D92",
  家具电器: "#8E8E93",
  其他: "#6D6D70",
};

// 预设时间筛选选项
const TIME_FILTER_OPTIONS = [
  { label: "近7天", days: 7 },
  { label: "近30天", days: 30 },
  { label: "近3个月", days: 90 },
  { label: "近6个月", days: 180 },
  { label: "近1年", days: 365 },
  { label: "全部", days: -1 },
];

interface IndexPageData {
  items: Item[];
  totalCount: number;
  totalCountWithAssociated: number;
  totalValue: number;
  showAssociatedCount: boolean;
  showFilterModal: boolean;
  showDetailModal: boolean;
  currentItem: Item | null;

  // 筛选条件
  searchQuery: string;
  selectedCategory: string;
  filterCategories: string[];
  filterEntityTypes: EntityType[];
  filterTimeOption: number;
  filterDateStart: string;
  filterDateEnd: string;
  customDateRange: boolean;

  // 选项数据
  categories: string[];
  timeOptions: any[];
  entityTypes: { label: string; value: EntityType }[];
}

// 页面实例类型
interface IndexPageInstance {
  [x: string]: any;
  itemManager: ItemManager | null;
  data: IndexPageData;
  setData: (data: Partial<IndexPageData>) => void;

  // 自定义方法
  getCategoryColor(category: string): string;
  formatDate(dateStr: string): string;
  showFilter(): void;
  hideFilter(): void;
  onCategoryChange(e: any): void;
  onEntityTypeChange(e: any): void;
  onTimeOptionChange(e: any): void;
  onStartDateChange(e: any): void;
  onEndDateChange(e: any): void;
  applyFilter(): void;
  applyAdditionalFilters(items: Item[]): Item[];
  clearFilter(): void;
  showItemDetail(e: any): void;
  hideItemDetail(): void;
  editItem(e: any): void;
  addItem(): void;
  preventClose(): void;
  toggleAssociatedCount(): void;
}

Page<IndexPageData, {}>({
  data: {
    items: [],
    totalCount: 0,
    totalValue: 0,
    showAssociatedCount: false,
    showFilterModal: false,
    showDetailModal: false,
    currentItem: null,

    searchQuery: "",
    selectedCategory: "全部",
    filterCategories: [],
    filterEntityTypes: [],
    filterTimeOption: -1,
    filterDateStart: "",
    filterDateEnd: "",
    customDateRange: false,

    categories: [],
    timeOptions: TIME_FILTER_OPTIONS,
    entityTypes: [
      { label: "实物", value: EntityType.PHYSICAL },
      { label: "虚拟产品", value: EntityType.VIRTUAL },
      { label: "服务", value: EntityType.SERVICE },
    ],
  },

  onLoad(this: IndexPageInstance) {
    this.itemManager = new ItemManager();
    app.globalData.itemManager = this.itemManager;
    // 注册监听
    const handler = () => {
      if (!this.itemManager) return;
      this.setData({ items: this.itemManager.getAllItems() }); // 触发视图更新
    };
    eventBus.on("itemChanged", handler);

    this.loadData();
  },

  onShow(this: IndexPageInstance) {
    // 页面显示时重新加载数据（从编辑页返回时）
    if (this.itemManager) {
      this.loadData();
    }
  },

  onPullDownRefresh() {
    // 模拟请求数据
    setTimeout(() => {
      this.loadData();
      // 停止下拉刷新
      wx.stopPullDownRefresh();
    }, 1500);
  },

  loadData(this: IndexPageInstance) {
    if (!this.itemManager) return;

    // this.itemManager.updateData();
    const items = this.itemManager.getAllItems();
    const categories = ["全部", ...this.itemManager.getCategories()];

    // 为每个物品添加分类颜色
    const itemsWithColor = items.map((item) => ({
      ...item,
      categoryColor: this.getCategoryColor(item.category),
    }));

    // 计算总价值
    const totalValue = items.reduce((sum, item) => {
      const itemValue =
        item.purchasePrice +
        item.associatedItems.reduce(
          (assSum, assItem) => assSum + assItem.purchasePrice,
          0
        );
      return sum + itemValue;
    }, 0);

    // 计算总数量
    const totalCountWithAssociated = items.reduce((sum, item) => {
      const itemQuantity = 1 + item.associatedItems.length;
      return sum + itemQuantity;
    }, 0);

    this.setData({
      items: itemsWithColor,
      categories,
      totalCount: items.length,
      totalCountWithAssociated: totalCountWithAssociated,
      totalValue: toPrice(totalValue),
    });
  },

  // 获取分类颜色
  getCategoryColor(this: IndexPageInstance, category: string): string {
    return CATEGORY_COLORS[category] || CATEGORY_COLORS["其他"];
  },

  // 格式化日期
  formatDate(this: IndexPageInstance, dateStr: string): string {
    return dateStr.split("T")[0];
  },

  // 显示筛选弹窗
  showFilter(this: IndexPageInstance) {
    this.setData({
      showFilterModal: true,
    });
  },

  // 关闭筛选弹窗
  hideFilter(this: IndexPageInstance) {
    this.setData({
      showFilterModal: false,
    });
  },

  // 分类多选
  onCategoryChange(this: IndexPageInstance, e: any) {
    this.setData({
      filterCategories: e.detail.value,
    });
  },

  // 实体属性多选
  onEntityTypeChange(this: IndexPageInstance, e: any) {
    const selectedValues = e.detail.value.map(
      (index: number) => this.data.entityTypes[index].value
    );
    this.setData({
      filterEntityTypes: selectedValues,
    });
  },

  // 时间选项改变
  onTimeOptionChange(this: IndexPageInstance, e: any) {
    const selectedIndex = parseInt(e.detail.value);
    const isCustom = selectedIndex === -1;

    this.setData({
      filterTimeOption:
        selectedIndex >= 0 ? this.data.timeOptions[selectedIndex].days : -1,
      customDateRange: isCustom,
    });
  },

  // 自定义开始日期
  onStartDateChange(this: IndexPageInstance, e: any) {
    this.setData({
      filterDateStart: e.detail.value,
    });
  },

  // 自定义结束日期
  onEndDateChange(this: IndexPageInstance, e: any) {
    this.setData({
      filterDateEnd: e.detail.value,
    });
  },

  // 应用筛选
  applyFilter(this: IndexPageInstance) {
    if (!this.itemManager) return;

    const condition: SearchCondition = {};

    // 搜索筛选
    if (this.data.searchQuery) {
      condition.name = this.data.searchQuery;
    }

    // 分类筛选
    if (this.data.filterCategories.length > 0) {
      // 由于SearchCondition只支持单个分类，我们需要分别搜索然后合并结果
      const allResults: SearchResult[] = [];

      for (const category of this.data.filterCategories) {
        const categoryCondition = { ...condition, category };
        const results = this.itemManager.searchItems(categoryCondition);
        allResults.push(...results);
      }

      // 去重
      const uniqueItems = new Map<string, Item>();
      allResults.forEach((result) => {
        uniqueItems.set(result.item.id, result.item);
      });

      let filteredItems = Array.from(uniqueItems.values());

      // 应用其他筛选条件
      filteredItems = this.applyAdditionalFilters(filteredItems);

      // 添加分类颜色
      const itemsWithColor = filteredItems.map((item) => ({
        ...item,
        categoryColor: this.getCategoryColor(item.category),
      }));

      this.setData({
        items: itemsWithColor,
        showFilterModal: false,
      });
      return;
    }

    // 实体属性筛选
    if (this.data.filterEntityTypes.length > 0) {
      const allResults: SearchResult[] = [];

      for (const entityType of this.data.filterEntityTypes) {
        const entityCondition = { ...condition, entityType };
        const results = this.itemManager.searchItems(entityCondition);
        allResults.push(...results);
      }

      const uniqueItems = new Map<string, Item>();
      allResults.forEach((result) => {
        uniqueItems.set(result.item.id, result.item);
      });

      let filteredItems = Array.from(uniqueItems.values());
      filteredItems = this.applyAdditionalFilters(filteredItems);

      // 添加分类颜色
      const itemsWithColor = filteredItems.map((item) => ({
        ...item,
        categoryColor: this.getCategoryColor(item.category),
      }));

      this.setData({
        items: itemsWithColor,
        showFilterModal: false,
      });
      return;
    }

    // 时间筛选
    if (this.data.filterTimeOption > 0) {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - this.data.filterTimeOption);

      condition.purchaseDateStart = startDate.toISOString().split("T")[0];
      condition.purchaseDateEnd = endDate.toISOString().split("T")[0];
    } else if (
      this.data.customDateRange &&
      this.data.filterDateStart &&
      this.data.filterDateEnd
    ) {
      condition.purchaseDateStart = this.data.filterDateStart;
      condition.purchaseDateEnd = this.data.filterDateEnd;
    }

    const results = this.itemManager.searchItems(condition);
    const filteredItems = results.map((result) => result.item);

    // 添加分类颜色
    const itemsWithColor = filteredItems.map((item) => ({
      ...item,
      categoryColor: this.getCategoryColor(item.category),
    }));

    this.setData({
      items: itemsWithColor,
      showFilterModal: false,
    });
  },

  // 应用其他筛选条件（时间、实体属性等）
  applyAdditionalFilters(this: IndexPageInstance, items: Item[]): Item[] {
    let filtered = items;

    // 实体属性筛选
    if (this.data.filterEntityTypes.length > 0) {
      filtered = filtered.filter((item) =>
        this.data.filterEntityTypes.includes(item.entityType)
      );
    }

    // 时间筛选
    if (this.data.filterTimeOption > 0) {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - this.data.filterTimeOption);

      filtered = filtered.filter((item) => {
        const itemDate = new Date(item.purchaseDate);
        return itemDate >= startDate && itemDate <= endDate;
      });
    } else if (
      this.data.customDateRange &&
      this.data.filterDateStart &&
      this.data.filterDateEnd
    ) {
      const startDate = new Date(this.data.filterDateStart);
      const endDate = new Date(this.data.filterDateEnd);

      filtered = filtered.filter((item) => {
        const itemDate = new Date(item.purchaseDate);
        return itemDate >= startDate && itemDate <= endDate;
      });
    }

    return filtered;
  },

  // 清除筛选
  clearFilter(this: IndexPageInstance) {
    this.setData({
      filterCategories: [],
      filterEntityTypes: [],
      filterTimeOption: -1,
      filterDateStart: "",
      filterDateEnd: "",
      customDateRange: false,
    });
    this.loadData();
    this.hideFilter();
  },

  // 点击物品显示详情
  showItemDetail(this: IndexPageInstance, e: any) {
    const itemId = e.currentTarget.dataset.id;
    const item = this.data.items.find((item) => item.id === itemId);

    if (item) {
      this.setData({
        currentItem: item,
        showDetailModal: true,
      });
    }
  },

  // 关闭详情弹窗
  hideItemDetail(this: IndexPageInstance) {
    this.setData({
      showDetailModal: false,
      currentItem: null,
    });
  },

  // 编辑物品
  editItem(this: IndexPageInstance, e: any) {
    const itemId = e.currentTarget.dataset.id;
    const isAssociated = e.currentTarget.dataset.associated;
    const parentId = e.currentTarget.dataset.parentId;
    console.log("编辑物品", itemId, isAssociated, parentId);
    if (isAssociated) {
      wx.navigateTo({
        url: `/pages/edit/edit?id=${itemId}&parentId=${parentId}&type=associated`,
      });
    } else {
      wx.navigateTo({
        url: `/pages/edit/edit?id=${itemId}&type=edit`,
      });
    }

    this.hideItemDetail();
  },

  // 添加物品
  addItem(this: IndexPageInstance) {
    wx.navigateTo({
      url: "/pages/edit/edit?type=add",
    });
  },

  // 阻止弹窗关闭
  preventClose(this: IndexPageInstance) {
    // 空函数，阻止点击弹窗内容时关闭
  },

  // 切换物品总数显示
  toggleAssociatedCount(this: IndexPageInstance) {
    this.setData({
      showAssociatedCount: !this.data.showAssociatedCount,
    });
  },

  // 搜索
  onSearchInput(e: any) {
    this.setData({
      searchQuery: e.detail.value,
    });
    this.applyFilter();
  },

  // 选择分类
  selectCategory(e: any) {
    const category = e.currentTarget.dataset.item;
    if (category === "全部") {
      this.setData({
        selectedCategory: "全部",
        filterCategories: [],
      });
      this.applyFilter();
      return;
    }
    this.setData({
      selectedCategory: category,
      filterCategories: [category],
    });
    this.applyFilter();
  },
  viewItem(e: any) {
    const item = e.currentTarget.dataset.item;
    // 直接跳转到详情页
    wx.navigateTo({
      url: `/pages/item-detail/item-detail?id=${item.id}`,
    });
  },
} as any);
