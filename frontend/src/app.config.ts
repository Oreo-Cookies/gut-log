export default defineAppConfig({
  pages: [
    'pages/home/index',
    'pages/record/index',
    'pages/analysis/index',
    'pages/history/index',
    'pages/profile/index',
  ],
  tabBar: {
    color: '#999999',
    selectedColor: '#4a9d72',
    backgroundColor: '#ffffff',
    borderStyle: 'white',
    list: [
      {
        pagePath: 'pages/home/index',
        text: '首页',
      },
      {
        pagePath: 'pages/analysis/index',
        text: '分析',
      },
      {
        pagePath: 'pages/history/index',
        text: '历史',
      },
      {
        pagePath: 'pages/profile/index',
        text: '我的',
      },
    ],
  },
  window: {
    backgroundTextStyle: 'light',
    navigationBarBackgroundColor: '#ffffff',
    navigationBarTitleText: '养胃日记',
    navigationBarTextStyle: 'black',
  },
})
