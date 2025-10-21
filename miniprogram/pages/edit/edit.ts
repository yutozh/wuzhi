import {
  Item,
  AssociatedItem,
  BaseItemData,
  AveragePriceCalculationMethod,
  SearchCondition,
  EntityType,
  SearchResult,
} from "../../static/types/ItemTypes";

import { ItemManager, ValidationError } from "../../utils/ItemManager";
import { formatToTwoDecimal, toCents, toPrice } from "@/miniprogram/utils/util";
import { eventBus } from "../../utils/eventBus";

const app = getApp();

interface EditPageData {
  // 页面状态
  pageType: "add" | "edit" | "associated";
  itemId: string;
  parentId: string;
  title: string;

  // 表单数据
  formData: {
    name: string;
    category: string;
    icon: string;
    images: string[];
    quantity: number;
    purchasePrice: number | string;
    purchaseDate: string;
    retireDate: string;
    averagePriceCalculationMethod: AveragePriceCalculationMethod;
    entityType: EntityType;
    remarks: string;
    [key: string]: any;
  };

  // 选项数据
  categories: string[];
  entityTypes: { label: string; value: EntityType }[];
  calculationMethods: { label: string; value: AveragePriceCalculationMethod }[];

  // 关联物品（仅主物品编辑时显示）
  associatedItems: AssociatedItem[];
  showAddCategory: boolean;
  newCategoryName: string;

  // 添加计算属性，用于WXML中显示
  selectedCategoryIndex: number;
  selectedCalculationMethodIndex: number;
  selectedEntityTypeIndex: number;
  selectedCalculationMethodLabel: string;
  selectedEntityTypeLabel: string;
}

// 页面实例类型
interface EditPageInstance {
  itemManager: ItemManager | null;
  data: EditPageData;
  setData: (data: Partial<EditPageData>) => void;

  // 自定义方法
  getCurrentDate(): string;
  loadItemData(): void;
  updateComputedProperties(): void; // 新增方法
  onNameInput(e: any): void;
  onBrandInput(e: any): void;
  onCategoryChange(e: any): void;
  onIconInput(e: any): void;
  onPurchasePriceInput(e: any): void;
  onPurchaseDateChange(e: any): void;
  onRetireDateChange(e: any): void;
  onCalculationMethodChange(e: any): void;
  onEntityTypeChange(e: any): void;
  onRemarksInput(e: any): void;
  onDecreaseQuantity(e: any): void;
  onIncreaseQuantity(e: any): void;
  addImage(): void;
  removeImage(e: any): void;
  previewImage(e: any): void;
  showAddCategoryModal(): void;
  hideAddCategoryModal(): void;
  onNewCategoryInput(e: any): void;
  addNewCategory(): void;
  addAssociatedItem(): void;
  editAssociatedItem(e: any): void;
  deleteAssociatedItem(e: any): void;
  validateForm(): boolean;
  saveItem(): void;
  preventClose(): void;
}

Page<EditPageData, {}>({
  data: {
    pageType: "add",
    itemId: "",
    parentId: "",
    title: "添加物品",

    formData: {
      name: "",
      category: "",
      icon: "",
      images: [],
      quantity: 1,
      purchasePrice: "",
      purchaseDate: "",
      retireDate: "",
      averagePriceCalculationMethod: AveragePriceCalculationMethod.BY_DAY,
      entityType: EntityType.PHYSICAL,
      remarks: "",
    },

    categories: [],
    entityTypes: [
      { label: "实物", value: EntityType.PHYSICAL },
      { label: "虚拟产品", value: EntityType.VIRTUAL },
      { label: "服务", value: EntityType.SERVICE },
    ],
    calculationMethods: [
      { label: "按日", value: AveragePriceCalculationMethod.BY_DAY },
      {
        label: "按使用次数",
        value: AveragePriceCalculationMethod.BY_USAGE_COUNT,
      },
    ],

    associatedItems: [],
    showAddCategory: false,
    newCategoryName: "",

    // 计算属性初始值
    selectedCategoryIndex: -1,
    selectedCalculationMethodIndex: 0,
    selectedEntityTypeIndex: 0,
    selectedCalculationMethodLabel: "按日",
    selectedEntityTypeLabel: "实物",
  },

  itemManager: null as ItemManager | null,

  onLoad(options: any) {
    // this.itemManager = new ItemManager();
    this.itemManager = app.globalData.itemManager;

    const { type, id, parentId } = options;
    const categories = this.itemManager.getCategories();

    this.setData({
      categories,
      pageType: type || "add",
      itemId: id || "",
      parentId: parentId || "",
    });

    // 根据页面类型设置标题和加载数据
    if (type === "edit" || type === "associated") {
      this.loadItemData();
    } else {
      this.setData({
        title: "添加物品",
        "formData.purchaseDate": this.getCurrentDate(),
      });
    }

    // 更新计算属性
    this.updateComputedProperties();
  },

  // 获取当前日期
  getCurrentDate(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  },

  // 更新计算属性
  updateComputedProperties(this: EditPageInstance) {
    const { formData, categories, calculationMethods, entityTypes } = this.data;

    // 计算选中的分类索引
    const selectedCategoryIndex = categories.indexOf(formData.category);

    // 计算选中的计算方式索引和标签
    const selectedCalculationMethodIndex = calculationMethods.findIndex(
      (item) => item.value === formData.averagePriceCalculationMethod
    );
    const selectedCalculationMethod = calculationMethods.find(
      (item) => item.value === formData.averagePriceCalculationMethod
    );

    // 计算选中的实体类型索引和标签
    const selectedEntityTypeIndex = entityTypes.findIndex(
      (item) => item.value === formData.entityType
    );
    const selectedEntityType = entityTypes.find(
      (item) => item.value === formData.entityType
    );

    this.setData({
      selectedCategoryIndex,
      selectedCalculationMethodIndex,
      selectedEntityTypeIndex,
      selectedCalculationMethodLabel:
        selectedCalculationMethod?.label || "按日",
      selectedEntityTypeLabel: selectedEntityType?.label || "实物",
    });
  },

  // 加载物品数据
  loadItemData(this: EditPageInstance) {
    if (!this.itemManager || !this.data.itemId) return;

    let item: Item | AssociatedItem | undefined;

    if (this.data.pageType === "associated") {
      // 加载关联物品数据
      const parentItem = this.itemManager.getItem(this.data.parentId);
      if (parentItem) {
        item = parentItem.associatedItems.find(
          (assoc) => assoc.id === this.data.itemId
        );
      }
      this.setData({ title: "编辑关联物品" });
    } else {
      // 加载主物品数据
      item = this.itemManager.getItem(this.data.itemId);
      this.setData({
        title: "编辑物品",
        associatedItems: (item as Item)?.associatedItems || [],
      });
    }

    if (item) {
      this.setData({
        formData: {
          name: item.name,
          category: item.category,
          icon: item.icon,
          quantity: item.quantity,
          images: [...item.images],
          purchasePrice: toPrice(item.purchasePrice),
          purchaseDate: item.purchaseDate.split("T")[0],
          retireDate: item.retireDate ? item.retireDate.split("T")[0] : "",
          averagePriceCalculationMethod: item.averagePriceCalculationMethod,
          entityType: item.entityType,
          remarks: item.remarks || "",
        },
      });

      // 加载完数据后更新计算属性
      this.updateComputedProperties();
    }
  },

  // 表单输入处理
  onNameInput(this: EditPageInstance, e: any) {
    this.setData({
      "formData.name": e.detail.value,
    } as Partial<EditPageData>);
  },

  onBrandInput(this: EditPageInstance, e: any) {
    this.setData({
      "formData.brand": e.detail.value,
    } as Partial<EditPageData>);
  },

  onCategoryChange(this: EditPageInstance, e: any) {
    const selectedIndex = parseInt(e.detail.value);
    this.setData({
      "formData.category": this.data.categories[selectedIndex],
      selectedCategoryIndex: selectedIndex,
    } as Partial<EditPageData>);
  },

  onIconInput(this: EditPageInstance, e: any) {
    this.setData({
      "formData.icon": e.detail.value,
    } as Partial<EditPageData>);
  },

  onPurchasePriceInput(this: EditPageInstance, e: any) {
    let val = e.detail.value as string;

    // 1️⃣ 允许的输入格式：整数或最多两位小数
    const reg = /^\d*\.?\d{0,2}$/;

    if (reg.test(val)) {
      // ✅ 合法输入，更新值
      this.setData({
        "formData.purchasePrice": val,
      } as Partial<EditPageData>);
    } else {
      // ❌ 非法输入（多余小数位、多个小数点、非法字符）
      val = formatToTwoDecimal(e.detail.value);
      this.setData({
        "formData.purchasePrice": val,
      } as Partial<EditPageData>);
    }
    // let val = formatToTwoDecimal(e.detail.value);
    // this.setData({
    //   "formData.purchasePrice": val,
    // } as Partial<EditPageData>);
  },

  onPurchaseDateChange(this: EditPageInstance, e: any) {
    this.setData({
      "formData.purchaseDate": e.detail.value,
    } as Partial<EditPageData>);
  },

  onRetireDateChange(this: EditPageInstance, e: any) {
    this.setData({
      "formData.retireDate": e.detail.value,
    } as Partial<EditPageData>);
  },

  onCalculationMethodChange(this: EditPageInstance, e: any) {
    const selectedIndex = parseInt(e.detail.value);
    const selectedMethod = this.data.calculationMethods[selectedIndex];
    this.setData({
      "formData.averagePriceCalculationMethod": selectedMethod.value,
      selectedCalculationMethodIndex: selectedIndex,
      selectedCalculationMethodLabel: selectedMethod.label,
    } as Partial<EditPageData>);
  },

  onEntityTypeChange(this: EditPageInstance, e: any) {
    const selectedIndex = parseInt(e.detail.value);
    const selectedType = this.data.entityTypes[selectedIndex];
    this.setData({
      "formData.entityType": selectedType.value,
      selectedEntityTypeIndex: selectedIndex,
      selectedEntityTypeLabel: selectedType.label,
    } as Partial<EditPageData>);
  },

  onRemarksInput(this: EditPageInstance, e: any) {
    this.setData({
      "formData.remarks": e.detail.value,
    } as Partial<EditPageData>);
  },
  onDecreaseQuantity(this: EditPageInstance, e: any) {
    if (this.data.formData.quantity > 1) {
      const newQuantity = this.data.formData.quantity - 1;
      this.setData({
        "formData.quantity": newQuantity,
      } as Partial<EditPageData>);
    }
  },
  onIncreaseQuantity(this: EditPageInstance, e: any) {
    const newQuantity = this.data.formData.quantity + 1;
    this.setData({
      "formData.quantity": newQuantity,
    } as Partial<EditPageData>);
  },

  // 图片相关
  addImage(this: EditPageInstance) {
    wx.chooseMedia({
      count: 9 - this.data.formData.images.length,
      mediaType: ["image"],
      success: (res) => {
        const newImages = res.tempFiles.map((file) => file.tempFilePath);
        this.setData({
          "formData.images": [...this.data.formData.images, ...newImages],
        } as Partial<EditPageData>);
      },
    });
  },

  removeImage(this: EditPageInstance, e: any) {
    const index = e.currentTarget.dataset.index;
    const images = [...this.data.formData.images];
    images.splice(index, 1);
    this.setData({
      "formData.images": images,
    } as Partial<EditPageData>);
  },

  previewImage(this: EditPageInstance, e: any) {
    const current = e.currentTarget.dataset.url;
    wx.previewMedia({
      sources: this.data.formData.images.map((url) => ({ url, type: "image" })),
      current,
    });
  },

  // 分类管理
  showAddCategoryModal(this: EditPageInstance) {
    this.setData({
      showAddCategory: true,
      newCategoryName: "",
    });
  },

  hideAddCategoryModal(this: EditPageInstance) {
    this.setData({
      showAddCategory: false,
      newCategoryName: "",
    });
  },

  onNewCategoryInput(this: EditPageInstance, e: any) {
    this.setData({
      newCategoryName: e.detail.value,
    });
  },

  addNewCategory(this: EditPageInstance) {
    if (!this.itemManager || !this.data.newCategoryName.trim()) {
      return;
    }

    try {
      const success = this.itemManager.addCategory(
        this.data.newCategoryName.trim()
      );
      if (success) {
        const categories = this.itemManager.getCategories();
        this.setData({
          categories,
          "formData.category": this.data.newCategoryName.trim(),
          showAddCategory: false,
          newCategoryName: "",
        } as Partial<EditPageData>);

        // 更新计算属性
        this.updateComputedProperties();

        wx.showToast({
          title: "分类添加成功",
          icon: "success",
        });
      } else {
        wx.showToast({
          title: "分类已存在",
          icon: "none",
        });
      }
    } catch (error) {
      wx.showToast({
        title: (error as Error).message,
        icon: "none",
      });
    }
  },

  // 关联物品管理
  addAssociatedItem(this: EditPageInstance) {
    wx.navigateTo({
      url: `/pages/edit/edit?type=add&parentId=${this.data.itemId}`,
    });
  },

  editAssociatedItem(this: EditPageInstance, e: any) {
    const associatedId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/edit/edit?type=associated&id=${associatedId}&parentId=${this.data.itemId}`,
    });
  },

  deleteAssociatedItem(this: EditPageInstance, e: any) {
    const associatedId = e.currentTarget.dataset.id;

    wx.showModal({
      title: "确认删除",
      content: "确定要删除这个关联物品吗？",
      success: (res) => {
        if (res.confirm && this.itemManager) {
          try {
            this.itemManager.deleteAssociatedItem(
              this.data.itemId,
              associatedId
            );

            // 重新加载关联物品数据
            const item = this.itemManager.getItem(this.data.itemId);
            this.setData({
              associatedItems: item?.associatedItems || [],
            });

            wx.showToast({
              title: "删除成功",
              icon: "success",
            });
          } catch (error) {
            wx.showToast({
              title: "删除失败",
              icon: "none",
            });
          }
        }
      },
    });
  },

  // 表单验证
  validateForm(this: EditPageInstance): boolean {
    const { name, category, purchasePrice, purchaseDate } = this.data.formData;

    if (!name.trim()) {
      wx.showToast({ title: "请输入物品名称", icon: "none" });
      return false;
    }

    if (!category) {
      wx.showToast({ title: "请选择分类", icon: "none" });
      return false;
    }

    if (!purchasePrice || parseFloat(purchasePrice.toString()) < 0) {
      wx.showToast({ title: "请输入有效的购入价格", icon: "none" });
      return false;
    }

    if (!purchaseDate) {
      wx.showToast({ title: "请选择购入日期", icon: "none" });
      return false;
    }

    return true;
  },

  // 保存数据
  saveItem(this: EditPageInstance) {
    if (!this.itemManager || !this.validateForm()) {
      return;
    }

    try {
      // 准备保存的数据
      const saveData: BaseItemData = {
        name: this.data.formData.name.trim(),
        brand: this.data.formData.brand,
        category: this.data.formData.category,
        icon: this.data.formData.icon,
        images: this.data.formData.images,
        quantity: this.data.formData.quantity,
        purchasePrice: toCents(this.data.formData.purchasePrice as number),
        purchaseDate: this.data.formData.purchaseDate,
        retireDate: this.data.formData.retireDate || undefined,
        averagePriceCalculationMethod:
          this.data.formData.averagePriceCalculationMethod,
        entityType: this.data.formData.entityType,
        remarks: this.data.formData.remarks || undefined,
      };
      console.log("准备保存的数据:", saveData);
      console.log("this.data:", this.data);

      if (this.data.pageType === "add") {
        if (this.data.parentId) {
          // 添加关联物品
          this.itemManager.createAssociatedItem(this.data.parentId, saveData);
        } else {
          // 添加主物品
          this.itemManager.createItem(saveData);
        }
        wx.showToast({
          title: "添加成功",
          icon: "success",
          duration: 1500,
        });
      } else if (this.data.pageType === "associated") {
        // 更新关联物品
        this.itemManager.updateAssociatedItem(
          this.data.parentId,
          this.data.itemId,
          saveData
        );
        wx.showToast({
          title: "更新成功",
          icon: "success",
          duration: 1500,
        });
      } else {
        // 更新主物品
        this.itemManager.updateItem(this.data.itemId, saveData);
        wx.showToast({
          title: "更新成功",
          icon: "success",
          duration: 1500,
        });
      }

      // 通知其他页面
      eventBus.emit("itemChanged", app.globalData.itemManager);

      // 延迟返回上一页
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    } catch (error) {
      const message =
        error instanceof ValidationError ? error.message : "保存失败";
      wx.showToast({
        title: message,
        icon: "none",
      });
    }
  },

  // 阻止弹窗关闭
  preventClose(this: EditPageInstance) {
    // 空函数，阻止点击弹窗内容时关闭
  },
} as any);
