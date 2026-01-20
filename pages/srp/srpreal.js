// pages/stock/stock.js
Page({
  data: {
    // --- 上半部分数据 ---
    symbolList: [],
    selectedSymbolIndex: -1,
    selectedSymbol: '',

    // --- 下半部分配置 ---
    // [修改点1] 增加了 25, 30, 35 天
    daysOptions: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25, 30, 35],
    
    // 默认查询天数 (只控制行情显示)
    queryDays: 5,            

    // [新增] 下单股数
    orderQuantity: null,
    
    // [新增] 用户ID (实际开发中应由后端通过 code 换取 openid)
    wxId: '',

    // --- 核心数据 ---
    stockData: null,
    loading: false
  },

  onLoad() {
    this.fetchSymbols();
    this.doLogin();
  },

  /**
   * [新增] 模拟获取微信ID
   * 实际场景：调用 wx.login 获取 code -> 发送给后端 -> 后端换取 openid
   */
  doLogin() {
    wx.login({
      success: (res) => {
        if (res.code) {
          console.log('获取登录Code:', res.code);
          // 这里为了演示，暂时把 code 当做 wx_id，或者直接模拟一个 ID
          this.setData({ wxId: 'user_' + res.code.substring(0, 8) }); 
        }
      }
    });
  },

  // ... (fetchSymbols 保持不变) ...
  fetchSymbols() {
    wx.showLoading({ title: '加载股票列表...' });
    wx.request({
      url: 'https://wdqhwxq.top/symbols',
      method: 'GET',
      success: (res) => {
        if (res.statusCode === 200 && res.data) {
          this.setData({ symbolList: res.data });
        }
      },
      complete: () => { wx.hideLoading(); }
    });
  },

  // ... (fetchStockInfo 保持不变) ...
  fetchStockInfo() {
    if (!this.data.selectedSymbol) return;
    this.setData({ loading: true, stockData: null });

    wx.request({
      url: 'https://wdqhwxq.top/srp',
      method: 'GET',
      data: {
        symbol: this.data.selectedSymbol,
        days: this.data.queryDays // 这里只用 Tab 选中的天数
      },
      success: (res) => {
        if (res.statusCode === 200 && res.data) {
          this.setData({ stockData: res.data });
        } else {
          wx.showToast({ title: '暂无数据', icon: 'none' });
        }
      },
      complete: () => { this.setData({ loading: false }); }
    });
  },

  onSymbolChange(e) {
    const index = e.detail.value;
    if (!this.data.symbolList[index]) return;

    this.setData({
      selectedSymbolIndex: index,
      selectedSymbol: this.data.symbolList[index]
    });
    this.fetchStockInfo();
  },

  /**
   * [修改] 天数切换 (只影响行情查询)
   */
  onTabChange(e) {
    const index = e.currentTarget.dataset.index;
    const days = this.data.daysOptions[index];

    if (days === this.data.queryDays) return;

    this.setData({ queryDays: days });
    this.fetchStockInfo();
  },

  /**
   * [新增] 监听下单股数输入
   */
  onInputOrder(e) {
    // 实时更新 orderQuantity
    this.setData({
      orderQuantity: parseInt(e.detail.value)
    });
  },

  /**
   * [新增] 一键下单
   * 接口: https://wdqhwxq.top/placeorder
   */
  onPlaceOrder() {
    // 1. 校验股票
    if (!this.data.selectedSymbol) {
      wx.showToast({ title: '请先选择股票', icon: 'none' });
      return;
    }
    
    // 2. 校验股数
    const qty = this.data.orderQuantity;
    if (!qty || qty <= 0) {
      wx.showToast({ title: '请输入有效股数', icon: 'none' });
      return;
    }

    // 3. 校验用户ID
    if (!this.data.wxId) {
      wx.showToast({ title: '未获取登录信息', icon: 'none' });
      // 尝试重新登录
      this.doLogin();
      return;
    }

    wx.showLoading({ title: '正在下单...', mask: true });

    // 4. 调用下单接口
    wx.request({
      url: 'https://wdqhwxq.top/placeorder',
      method: 'POST', // 下单通常是 POST，如果接口是 GET 请修改此处
      header: {
        'content-type': 'application/json' 
      },
      data: {
        symbol: this.data.selectedSymbol,
        quantity: qty,
        wx_id: this.data.wxId
      },
      success: (res) => {
        console.log('下单结果', res);
        if (res.statusCode === 200) {
          wx.showToast({ title: '下单成功！', icon: 'success' });
          // 清空输入框
          this.setData({ orderQuantity: null });
        } else {
          wx.showToast({ title: '下单失败', icon: 'none' });
        }
      },
      fail: (err) => {
        console.error(err);
        wx.showToast({ title: '网络请求错误', icon: 'none' });
      },
      complete: () => {
        wx.hideLoading();
      }
    });
  }
});