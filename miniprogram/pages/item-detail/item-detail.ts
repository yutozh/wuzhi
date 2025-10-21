import { Item, AssociatedItem } from "../../static/types/ItemTypes";

import { ItemManager } from "../../utils/ItemManager";

const app = getApp();

interface ItemDetailPageData {
  item: Item;
  itemManager: ItemManager | null;
}

Page<ItemDetailPageData, {}>({
  data: {
    item: {} as Item | AssociatedItem,
    type: "", // 是否编辑关联物品，若是编辑关联物品，type为associated
    parentId: "", // 关联物品的parent ID
  },

  onLoad(options: any) {
    const { type, id, parentId } = options;

    if (id) {
      this.setData({
        type: type,
        parentId: parentId,
      });
      this.loadItem(id);
    }
  },

  onShow() {
    // 页面显示时刷新数据
    if (this.data.item.id) {
      this.loadItem(this.data.item.id, this.data.item.type);
    }
  },

  loadItem(itemId: string): void {
    this.itemManager = app.globalData.itemManager;
    // this.itemManager = new ItemManager();
    if (!this.itemManager) return;
    this.itemManager.updateData();

    const item: Item | AssociatedItem =
      this.data.type === "associated"
        ? this.itemManager.getAssociatedItem(this.data.parentId, itemId)
        : this.itemManager.getItem(itemId);

    if (item) {
      this.setData({
        item: item,
      });

      // 设置页面标题
      wx.setNavigationBarTitle({
        title: item.name,
      });
    }
  },

  viewAssociatedItem(e: WechatMiniprogram.BaseEvent): void {
    const item = e.currentTarget.dataset.item as Item;
    // const isAssociated = e.currentTarget.dataset.associated;
    const parentId = e.currentTarget.dataset.parentId;
    wx.navigateTo({
      url: `/pages/item-detail/item-detail?type=associated&id=${item.id}&parentId=${parentId}`,
    });
  },

  editItem(): void {
    wx.navigateTo({
      url: `/pages/edit/edit?type=edit&id=${this.data.item.id}`,
    });
  },

  // 添加关联物品
  addAssociatedItem(): void {
    wx.navigateTo({
      url: `/pages/edit/edit?type=add&parentId=${this.data.item.id}`,
    });
  },
} as any);
