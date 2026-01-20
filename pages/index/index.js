Page({
  data: {
    accountInfos:null,
    wxId:'',
    userCode:'',
    // 首页顶部卡片数据
    totalAsset: '165,578.21',
    dailyProfit: '+1,387.00',
    dailyProfitValue: 1387,
    marketValue: '38,959.00',
    totalProfit: '-19,566.60',
    totalProfitValue: -19566,
    cash: '126,619.21',
    accountValue: '165,305.94',

    // 持仓列表数据 (嵌套结构)
    holdings: [
      {
        id: 'g1',
        name: '2倍做多英伟达...',
        count: 8,
        totalValue: '15,226.00',
        totalDailyProfit: '+458.00',
        totalDailyProfitVal: 458,
        expanded: false, // 默认收起
        children: [
          {
            name: 'NVDL',
            symbol: 'NVDL',
            marketValue: '15,226.00',
            quantity: '800',
            currentPrice: '19.03',
            costPrice: '18.50',
            dailyProfit: '458.00',
            dailyProfitVal: 458,
            dailyProfitPercent: '+3.10%'
          }
        ]
      },
      {
        id: 'g2',
        name: 'Marathon Di...',
        count: 8,
        totalValue: '15,000.00',
        totalDailyProfit: '+502.00',
        totalDailyProfitVal: 502,
        expanded: false,
        children: []
      },
      {
        id: 'g3',
        name: 'BitMine Imm...',
        count: 2,
        totalValue: '5,101.00',
        totalDailyProfit: '+218.00',
        totalDailyProfitVal: 218,
        expanded: true, // 默认展开 (模拟截图效果)
        children: [
          {
            name: 'BitMine Immersion...',
            symbol: 'BMNR',
            marketValue: '3,061.00',
            quantity: '100',
            currentPrice: '30.610',
            costPrice: '34.930',
            dailyProfit: '218.00',
            dailyProfitVal: 218,
            dailyProfitPercent: '+7.66%'
          },
          {
            name: 'BMNR Call',
            symbol: '20260417 70',
            marketValue: '2,040.00',
            quantity: '15',
            currentPrice: '1.36',
            costPrice: '6.023',
            dailyProfit: '0.00',
            dailyProfitVal: 0,
            dailyProfitPercent: '0.00%'
          }
        ]
      },
      {
        id: 'g4',
        name: '2倍做多 COI...',
        count: 4,
        totalValue: '2,762.00',
        totalDailyProfit: '+180.00',
        totalDailyProfitVal: 180,
        expanded: true, 
        children: [
          {
             name: 'IBIT Call',
             symbol: '20260515 71',
             marketValue: '917.00',
             quantity: '7',
             currentPrice: '1.31',
             costPrice: '5.476',
             dailyProfit: '0.00',
             dailyProfitVal: 0,
             dailyProfitPercent: '0.00%'
          }
        ]
      },
      {
        id: 'g5',
        name: '2倍做多特...',
        count: 2,
        totalValue: '-76.00',
        totalDailyProfit: '0.00',
        totalDailyProfitVal: 0,
        expanded: false,
        children: []
      }
    ]
  },

  onLoad() {
    this.doLogin(()=>{
      this.getAccountInfo();
    });
    
  },

  // 下拉刷新
  onPullDownRefresh() {
    wx.showToast({ title: '刷新数据...', icon: 'loading' });
    setTimeout(() => {
      this.getAccountInfo();
      wx.stopPullDownRefresh();
      wx.showToast({ title: '已更新' });
    }, 1000);
  },
  // 点击分组标题，切换展开/收起
  toggleGroup(e) {
    const index = e.currentTarget.dataset.index;
    const key = `holdings[${index}].expanded`;
    const currentStatus = this.data.holdings[index].expanded;
    
    // 局部更新，性能最优
    this.setData({
      [key]: !currentStatus
    });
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
  getAccountInfo() {
    wx.request({
      url: 'https://wdqhwxq.top/getAccountInfo',
      method: 'GET',
      data: {
        userCode: this.data.userCode
      },
      success: (res) => {
        if (res.statusCode === 200 && res.data) {
          this.setData({ accountInfos: res.data.data });
          console.info(this.data.accountInfos);
        } else {
        }
      }
    });
  },
})