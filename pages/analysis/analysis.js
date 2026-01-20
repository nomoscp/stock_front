// pages/stock/stock.js
Page({
  data: {
    // --- 上半部分数据 ---
    symbolList: [],          // 股票代码列表
    selectedSymbolIndex: -1, // Picker 索引
    selectedSymbol: '',      // 当前选中的股票

    // --- 下半部分配置 ---
    // [1~35天] 纯数字选项
    daysOptions: [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25, 30, 35],
    
    // 默认查询天数 (只控制行情显示)
    queryDays: 10,            

    // 下单股数
    orderQuantity: null,
    
    // 用户微信标识
    wxId: '',
    userCode:'',

    // --- 核心数据 ---
    stockData: null,         // 详情数据
    loading: false           // 加载状态
  },

  onLoad() {
    // 1. 初始化登录
    this.doLogin();
    // 2. 获取股票列表
    this.fetchSymbols();
  },

  /**
   * [Auth] 微信登录
   * 获取 code 作为用户标识传给后端
   */
  doLogin() {
    wx.login({
      success: (res) => {
        if (res.code) {
          // 在真实场景中，通常将 code 发送给后端换取 OpenID
          // 这里直接将 code 存为 wxId 用于下单接口调用
          this.setData({ wxId: res.code });
          wx.request({
            url: 'https://wdqhwxq.top/getUserCodeByWxId',
            method: 'GET',
            data: {
              wxId: res.code
            },
            success: (openRes) => {
              console.log(openRes);
              if (openRes.statusCode === 200 && openRes.data) {
                this.setData({ userCode: openRes.data.data });
              } else {
              }
            },
            fail: (err) => {
              console.error('getWxOpenId API Error:', err);
              wx.showToast({ title: '数据请求失败', icon: 'none' });
            }
          });

        } else {
          console.error('登录失败！' + res.errMsg);
          wx.showToast({ title: '登录失败', icon: 'none' });
        }
      },
      fail: (err) => {
        console.error('wx.login 接口调用失败', err);
      }
    });
  },

  /**
   * [API] 获取股票列表
   * GET https://wdqhwxq.top/symbols
   */
  fetchSymbols() {
    wx.showLoading({ title: '加载股票列表...' });

    wx.request({
      url: 'https://wdqhwxq.top/symbols',
      method: 'GET',
      success: (res) => {
        // 假设后端直接返回字符串数组 ['AAPL', 'TSLA'...]
        // 如果返回结构是 { code: 200, data: [...] }，请改为 res.data.data
        if (res.statusCode === 200 && res.data) {
          this.setData({
            symbolList: res.data.data
          });
        } else {
          wx.showToast({ title: '列表加载异常', icon: 'none' });
        }
      },
      fail: (err) => {
        console.error('Symbols API Error:', err);
        wx.showToast({ title: '网络请求失败', icon: 'none' });
      },
      complete: () => {
        wx.hideLoading();
      }
    });
  },

  /**
   * [API] 获取详情数据
   * GET https://wdqhwxq.top/srp
   */
  fetchStockInfo() {
    if (!this.data.selectedSymbol) return;

    this.setData({ loading: true, stockData: null });

    wx.request({
      url: 'https://wdqhwxq.top/srp',
      method: 'GET',
      data: {
        symbol: this.data.selectedSymbol,
        days: this.data.queryDays // 使用当前 Tab 选中的天数
      },
      success: (res) => {
        if (res.statusCode === 200 && res.data) {
          this.setData({
            stockData: res.data.data
          });
        } else {
          wx.showToast({ title: '暂无数据', icon: 'none' });
        }
      },
      fail: (err) => {
        console.error('SRP API Error:', err);
        wx.showToast({ title: '数据请求失败', icon: 'none' });
      },
      complete: () => {
        this.setData({ loading: false });
      }
    });
  },

  /**
   * 交互：选择股票
   */
  onSymbolChange(e) {
    const index = e.detail.value;
    if (!this.data.symbolList[index]) return;

    this.setData({
      selectedSymbolIndex: index,
      selectedSymbol: this.data.symbolList[index]
    });

    // 选中后立即刷新数据
    this.fetchStockInfo();
    
    // 滚动回顶部
    if (wx.pageScrollTo) {
      wx.pageScrollTo({ scrollTop: 0 });
    }
  },

  /**
   * 交互：切换天数 Tab
   * 仅更新查询天数并刷新行情，不影响下单
   */
  onTabChange(e) {
    const index = e.currentTarget.dataset.index;
    const days = this.data.daysOptions[index];

    // 避免重复点击重复请求
    if (days === this.data.queryDays) return;

    this.setData({ queryDays: days });
    this.fetchStockInfo();
  },

  /**
   * 交互：监听下单股数输入
   */
  onInputOrder(e) {
    const val = e.detail.value;
    this.setData({
      orderQuantity: val ? parseInt(val) : null
    });
  },

  /**
   * [API] 一键下单
   * POST https://wdqhwxq.top/placeorder
   */
  onPlaceOrder() {
    // 1. 校验前置条件
    if (!this.data.selectedSymbol) {
      wx.showToast({ title: '请先选择股票', icon: 'none' });
      return;
    }
    
    const qty = this.data.orderQuantity;
    if (!qty || qty <= 0) {
      wx.showToast({ title: '请输入有效股数', icon: 'none' });
      return;
    }

    if (!this.data.wxId) {
      wx.showToast({ title: '未获取登录信息', icon: 'none' });
      // 尝试重新登录
      this.doLogin();
      return;
    }

    wx.showLoading({ title: '正在下单...', mask: true });

    // 2. 发起 POST 请求
    wx.request({
      url: 'https://wdqhwxq.top/placeorder',
      method: 'POST',
      header: {
        'content-type': 'application/json' 
      },
      data: {
        symbol: this.data.selectedSymbol, // 股票代码
        quantity: qty,                    // 下单股数
        wx_id: this.data.wxId             // 微信ID (这里传的是 code，视后端实现而定)
      },
      success: (res) => {
        console.log('下单结果:', res);
        
        // 根据后端返回状态码判断
        if (res.statusCode === 200) {
          wx.showToast({ title: '下单成功！', icon: 'success' });
          // 下单成功后清空输入框
          this.setData({ orderQuantity: null });
        } else {
          // 如果后端有返回具体的错误信息，可以显示 res.data.msg
          wx.showToast({ title: '下单失败', icon: 'none' });
        }
      },
      fail: (err) => {
        console.error('Order API Error:', err);
        wx.showToast({ title: '网络请求错误', icon: 'none' });
      },
      complete: () => {
        wx.hideLoading();
      }
    });
  }
});