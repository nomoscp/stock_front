// pages/stock/stock.js
Page({
  data: {
    // --- 上半部分数据 ---
    symbolList: [],
    selectedSymbolIndex: -1,
    selectedSymbol: '',

    // --- 下半部分配置 ---
    // [1~35天] 纯数字选项
    daysOptions: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25, 30, 35],
    
    // 默认选中 5 天 (仅影响行情查询)
    queryDays: 5,            

    // 下单股数
    orderQuantity: null,
    
    // 模拟的用户ID
    wxId: '',

    // --- 核心数据 ---
    stockData: null,
    loading: false
  },

  onLoad() {
    this.doMockLogin();
    this.fetchSymbols();
  },

  /**
   * 1. [Mock] 模拟登录
   * 直接生成一个假的 wx_id，不调用微信服务器
   */
  doMockLogin() {
    // 模拟延时
    setTimeout(() => {
      const mockId = 'mock_user_' + Math.floor(Math.random() * 10000);
      this.setData({ wxId: mockId });
      console.log('Mock登录成功，用户ID:', mockId);
    }, 200);
  },

  /**
   * 2. [Mock] 获取股票列表
   */
  fetchSymbols() {
    wx.showLoading({ title: '准备数据...' });

    setTimeout(() => {
      wx.hideLoading();
      this.setData({
        symbolList: ['AAPL', 'TSLA', 'NVDA', 'MSFT', 'AMZN', 'GOOGL', 'META', 'BABA', 'JD', 'COIN']
      });
    }, 500);
  },

  /**
   * 3. [Mock] 获取详情数据
   * 纯本地算法生成随机价格和 SRP 分布
   */
  fetchStockInfo() {
    if (!this.data.selectedSymbol) return;

    this.setData({ loading: true, stockData: null });

    // 模拟 300ms ~ 600ms 网络延迟
    const delay = 300 + Math.random() * 300;

    setTimeout(() => {
      // 随机生成基础价格 (100 ~ 500)
      const basePrice = 100 + Math.random() * 400;
      const fluctuation = basePrice * 0.04; // 4% 波动
      
      // 模拟生成 SRP (筹码/支撑) 列表
      let srpList = [];
      for(let i=0; i<6; i++) {
        // 价格在 basePrice 附近浮动
        let p = basePrice - fluctuation + i * (fluctuation / 2.5);
        srpList.push({
          price: p.toFixed(2),
          count: Math.floor(Math.random() * 80) + 10 // 随机权重
        });
      }
      // 按权重倒序，看起来像真实的筹码峰
      srpList.sort((a,b) => b.count - a.count);

      const mockData = {
        currentPrice: basePrice.toFixed(2),
        currentSupport: (basePrice - fluctuation * 0.5).toFixed(2),
        currentResistance: (basePrice + fluctuation * 0.5).toFixed(2),
        todayMax: (basePrice + fluctuation * 0.8).toFixed(2),
        todayMin: (basePrice - fluctuation * 0.8).toFixed(2),
        srpList: srpList
      };

      this.setData({
        stockData: mockData,
        loading: false
      });
    }, delay);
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

    this.fetchStockInfo();
    
    // 滚动回顶部
    if (wx.pageScrollTo) {
      wx.pageScrollTo({ scrollTop: 0 });
    }
  },

  /**
   * 交互：切换天数 Tab (只刷新行情)
   */
  onTabChange(e) {
    const index = e.currentTarget.dataset.index;
    const days = this.data.daysOptions[index];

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
   * 4. [Mock] 一键下单
   * 模拟下单过程，不发送真实请求
   */
  onPlaceOrder() {
    // 校验逻辑保持不变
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
      wx.showToast({ title: '登录信息失效', icon: 'none' });
      this.doMockLogin();
      return;
    }

    wx.showLoading({ title: '正在下单...', mask: true });

    // 模拟下单接口延迟 1秒
    setTimeout(() => {
      wx.hideLoading();

      // 模拟 90% 成功率
      const isSuccess = Math.random() > 0.1;

      if (isSuccess) {
        console.log(`[Mock下单成功] 股票:${this.data.selectedSymbol}, 数量:${qty}, 用户:${this.data.wxId}`);
        wx.showToast({ title: '下单成功！', icon: 'success' });
        // 清空输入框
        this.setData({ orderQuantity: null });
      } else {
        console.log('[Mock下单失败] 模拟随机失败场景');
        wx.showToast({ title: '下单失败(Mock)', icon: 'none' });
      }
    }, 1000);
  }
});