Page({
  data: {
    // 原始完整数据
    orders: [],
    // 渲染用的过滤后数据
    filteredOrders: [],
    
    // 筛选选项
    symbolOptions: [],
    symbolIndex: 0, // 默认全部
    statusOptions: ['已买入', '已卖出'],
    statusIndex: 0, // 默认已买入

    // 弹窗相关
    showSellModal: false,
    currentSellItem: {}, // 当前选中的订单
    sellInputVal: 0, // 输入的股数
    sellInputPrice:1000,
    wxId:'',
    userCode:''
  },

  onLoad() {
    this.doLogin(()=>{
      this.fetchSymbols();
      this.getOrders();
      this.onPullDownRefresh()
    });
    this.applyFilter();
  },

  doLogin(callback){
    wx.login({
      success:(res)=>{
        if(res.code){
          this.setData({ wxId: res.code });
          wx.request({
            url: 'https://wdqhwxq.top/getUserCodeByWxId',
            method: 'GET',
            data: {
              wxId: res.code
            },
            success: (openRes) => {
              if (openRes.statusCode === 200 && openRes.data) {
                this.setData({ userCode: openRes.data.data },()=>{
                  if (callback && typeof callback === 'function') {
                    callback()
                  }
                });
              } else {
              }
            },
            fail: (err) => {
              console.error('getWxOpenId API Error:', err);
              wx.showToast({ title: '数据请求失败', icon: 'none' });
            }
          });
        }
      }
    });
  },

  // 下拉刷新
  onPullDownRefresh() {
    wx.showToast({ title: '刷新数据...', icon: 'loading' });
    setTimeout(() => {
      this.fetchSymbols();
      this.getOrders(); // 重新生成数据
      this.applyFilter(); // 重新筛选
      wx.stopPullDownRefresh();
      wx.showToast({ title: '已更新' });
    }, 1000);
  },

  getOrders() {
    wx.request({
      url: 'https://wdqhwxq.top/buyOrders',
      method: 'GET',
      data: {
        userCode: this.data.userCode
      },
      success: (res) => {
        if (res.statusCode === 200 && res.data) {
          this.setData({ orders: res.data.data });
        } else {
        }
      }
    });
  },

/**
   * [API] 获取股票列表
   * GET https://wdqhwxq.top/symbols
   */
fetchSymbols() {
  wx.request({
    url: 'https://wdqhwxq.top/symbols',
    method: 'GET',
    success: (res) => {
      // 假设后端直接返回字符串数组 ['AAPL', 'TSLA'...]
      // 如果返回结构是 { code: 200, data: [...] }，请改为 res.data.data
      if (res.statusCode === 200 && res.data) {
        let symbols = ['全部'];
        symbols.push(...res.data.data);
        this.setData({
          symbolOptions: symbols
        });
      } else {
        wx.showToast({ title: '列表加载异常', icon: 'none' });
      }
    }
  });
},

  // 2. 筛选逻辑
  applyFilter() {
    const { orders, symbolOptions, symbolIndex, statusOptions, statusIndex } = this.data;
    
    const selectedSymbol = symbolOptions[symbolIndex];
    const selectedStatus = statusOptions[statusIndex];

    const result = orders.filter(item => {
      // 筛选代码: 如果选了"全部"，则不筛选，否则精确匹配
      const matchSymbol = selectedSymbol === '全部' ? true : item.symbol === selectedSymbol;
      // 筛选状态: 精确匹配
      const matchStatus = item.buyOrderStatus === selectedStatus;
      
      return matchSymbol && matchStatus;
    });

    this.setData({ filteredOrders: result });
  },

  // 监听 Picker 变化
  bindSymbolChange(e) {
    this.setData({ symbolIndex: e.detail.value });
    this.applyFilter();
  },
  bindStatusChange(e) {
    this.setData({ statusIndex: e.detail.value });
    this.applyFilter();
  },

  // 3. 点击“卖出详情”
  onDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/order-detail/order-detail?id=${id}`, // 假设有这个页面
      fail: () => {
        wx.showToast({ title: '跳转卖出明细页', icon: 'none' });
      }
    });
  },

  // 4. 点击“一键卖出”
  onQuickSell(e) {
    const item = e.currentTarget.dataset.item;
    if (item.buyOrderStatus === '已卖出') return;

    wx.showModal({
      title: '一键卖出确认',
      content: `确定要以当前市价全仓卖出 ${item.symbol} 吗？\n无需输入股数，即刻成交。`,
      confirmColor: '#e1251b', // 红色警告
      confirmText: '确认卖出',
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '交易中' });
          setTimeout(() => {
            wx.hideLoading();
            wx.showToast({ title: '已委托卖出' });
            // 这里可以添加将状态改为已卖出的逻辑
          }, 1000);
        }
      }
    });
  },

  // 5. 点击“卖出” -> 打开自定义弹窗
  onSellClick(e) {
    const item = e.currentTarget.dataset.item;
    if (item.buyOrderStatus === '已卖出') return;
    console.log(item);
    this.setData({
      showSellModal: true,
      currentSellItem: item,
      sellInputVal: item.leftQuantity, // 默认填入最大可卖
      sellInputPrice:item.currentPrice
    });
  },

  // 关闭弹窗
  closeModal() {
    this.setData({ showSellModal: false });
  },
  
  // 防止点击弹窗内部内容关闭弹窗
  preventBubble() {},

  // 步进器逻辑
  stepMinus() {
    let val = parseInt(this.data.sellInputVal) || 0;
    if (val > 0) {
      this.setData({ sellInputVal: val - 1 });
    }
  },
  stepPlus() {
    let val = parseInt(this.data.sellInputVal) || 0;
    const max = this.data.currentSellItem.leftQuantity;
    if (val < max) {
      this.setData({ sellInputVal: val + 1 });
    } else {
       wx.showToast({ title: '不能超过最大持仓', icon: 'none' });
    }
  },
  onInputSellVal(e) {
    let val = parseInt(e.detail.value);
    const max = this.data.currentSellItem.leftQuantity;
    if (isNaN(val)) val = 0;
    if (val > max) {
      val = max; // 限制最大值
      wx.showToast({ title: '不能超过最大持仓', icon: 'none' });
    }
    this.setData({ sellInputVal: val });
  },

  onInputSellPrice(e) {
    
    this.setData({ sellInputPrice: e.detail.value });
  },

  // 确认卖出 (弹窗内)
  confirmSell() {
    const qty = this.data.sellInputVal;
    const tmpSellInputPrice = this.data.sellInputPrice;
    if (qty <= 0) {
      wx.showToast({ title: '卖出数量必须大于0', icon: 'none' });
      return;
    }
    console.log(tmpSellInputPrice);
    wx.request({
      url: 'https://wdqhwxq.top/submitSellOrder',
      method: 'GET',
      data: {
        userCode: this.data.currentSellItem.userCode,
        orderId: this.data.currentSellItem.buyOrderId,
        quantity:qty,
        price:tmpSellInputPrice
      }
    });


    this.closeModal();
    wx.showLoading({ title: '挂单中...' });
    setTimeout(() => {
      wx.hideLoading();
      // wx.showToast({ title: `成功卖出 ${qty} 股` });
    }, 1000);
  }
});