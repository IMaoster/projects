# 豆瓣电影Top250数据可视化平台
✨ 基于 Flask + ECharts 实现的电影数据爬取、分析、展示一体化项目

---

## 📌 项目简介
本项目对豆瓣电影 Top250 进行全量数据爬取、清洗与可视化展示，包含电影列表展示、搜索筛选、收藏功能、多维度图表分析等，界面美观、交互完整，适合学习与毕业设计展示。

## 📸 项目效果展示

<p align="center">
  <em>首页导航界面</em>
  <br>
  <img src="static/img/introduce_project/项目首页.png" width="700">
  <br>
</p>

<p align="center">
  <em>电影列表、筛选、收藏功能</em>
  <br>
  <img src="static/img/introduce_project/电影详细页.png" width="700">
  <br>
  <img src="static/img/introduce_project/项目筛选功能.png" width="700">
  <br>
  <img src="static/img/introduce_project/收藏页面.png" width="700">
  <br>
</p>

<p align="center">
  <em>电影类型统计与国家分布可视化</em>
  <br>
  <img src="static/img/introduce_project/图表页.png" width="700">
  <br>
  <img src="static/img/introduce_project/数据图表详细页面.png" width="700">
  <br>
</p>

<p align="center">
  <em>词云</em>
  <br>
  <img src="static/img/introduce_project/词云.png" width="700">
  <br>
</p>

## 🧩 功能亮点
- 🎬 异步爬虫高效获取电影信息（标题、评分、演员、类型、国家、海报等）
- 🖼️ 自动批量下载电影海报，处理防盗链
- 📊 多维度数据可视化：
  - 电影类型统计柱状图
  - 国家/地区分布旭日图
  - 蝴蝶形状演员词云
- 🔍 支持按标题、导演、演员、年份、评分筛选
- ❤️ 本地收藏功能（LocalStorage 持久化）
- 📱 响应式布局，支持电脑、手机访问

## 🛠 技术栈
- 后端：Python + Flask
- 爬虫：aiohttp、lxml、requests
- 数据处理：Pandas、JSON
- 可视化：ECharts、pyecharts
- 前端：HTML、CSS、JavaScript
- 存储：JSON 文件 + LocalStorage

## 📁 项目结构
```text
douban_t250/
├── app.py                  # Flask 主程序
├── getMovieData.py         # 爬取电影数据
├── getMovieImg.py          # 下载海报
├── collateData.ipynb       # 数据处理
├── static/
│   ├── css/
│   ├── js/
│   ├── img/
│   └── moviesData/
├── templates/
└── README.md
```


## 🚀 快速开始
### 1. 安装依赖
```
pip install flask pandas pyecharts requests aiohttp lxml tqdm
```
### 2. 爬取电影数据
``` 
python getMovieData.py
```
### 3. 下载电影海报
```
python getMovieImg.py
```
### 4. 启动项目
```
python app.py
```
### 5. 访问
```
http://127.0.0.1:5000
```

## 📺 功能页面
- 首页导航
- 电影列表（搜索、筛选、分页、收藏
- 数据可视化图表
- 演员词云
- 我的收藏

## 📝 注意事项
- 首次运行需先爬取数据，否则页面无内容
- 海报自动保存到 static/img/posters
- 收藏仅保存在当前浏览器本地
- 爬虫已加延时，避免被封 IP

## 📎 项目地址
GitHub：https://github.com/IMaoster/projects

## 👨‍💻 作者
  IMaoster

