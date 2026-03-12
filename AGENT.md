# AGENT.md

## 项目概述

拼豆底图生成器是一个基于 Next.js + TypeScript 的纯前端应用，用于将普通图片转换为适合拼豆制作使用的底图。

## 使用地址

https://bean.sxyicheng.tech/

## 技术栈

- **框架**: Next.js 16 (App Router)
- **语言**: TypeScript 5
- **样式**: Tailwind CSS 4
- **AI**: TensorFlow.js（可选，用于背景移除）
- **运行时**: 纯浏览器端，无后端依赖

## 项目结构

```
src/
├── app/
│   ├── globals.css      # 全局样式和自定义工具类
│   ├── layout.tsx       # 根布局组件
│   └── page.tsx         # 主页面（核心业务逻辑）
├── components/
│   ├── ImageUpload.tsx      # 图片上传组件（支持拖拽、移动端）
│   ├── ImageCropper.tsx     # 图片裁切、旋转、背景移除
│   ├── PreviewCanvas.tsx    # 预览画布组件（缩放、拖拽）
│   └── SizeSelector.tsx     # 尺寸选择组件
└── lib/
    ├── imageProcessor.ts    # 图片处理核心算法
    ├── backgroundRemover.ts # 背景移除算法（简单+AI）
    └── types.ts             # TypeScript 类型定义
```

## 核心模块说明

### 1. 图片处理算法 (imageProcessor.ts)

主要函数：
- `processImageForBean()`: 核心处理函数，执行颜色量化和像素化
- `generateBeanGridImage()`: 生成带圆形豆子效果的画布
- `downloadImage()`: 下载生成的图片
- `generatePrintableDocument()`: 生成打印文档
- `loadImage()`: 加载图片到 Image 对象

算法流程：
1. 图片缩放到目标网格尺寸
2. 颜色量化（提取主要颜色）
3. 颜色映射（将每个像素映射到最近的颜色）
4. 生成圆形豆子效果

### 2. 背景移除算法 (backgroundRemover.ts)

两种模式：
- **简单模式** (`removeBackgroundSimple`): 基于边缘颜色的洪水填充算法
  - 自动检测四角颜色作为背景色
  - 可调节容差参数
  - 适合纯色背景图片

- **AI模式** (`removeBackgroundAI`): 使用 TensorFlow.js
  - 动态加载 TensorFlow.js 和 Body Segmentation 模型
  - 使用 MediaPipe Selfie Segmentation
  - 适合人像/物体抠图
  - 模型约 5MB，首次加载需等待

### 3. 图片裁切组件 (ImageCropper.tsx)

功能：
- 固定 A4 纸宽高比（1:1.414）
- 可拖拽移动裁切框
- 四角可调整大小（保持比例）
- 支持旋转（左转/右转 90°）
- 集成背景移除功能
- 支持触摸设备操作

### 4. 类型定义 (types.ts)

关键接口：
- `ImageProcessOptions`: 处理参数配置
- `ProcessResult`: 处理结果
- `ColorInfo`: 颜色统计信息
- `BeanSize`: 拼豆尺寸定义

### 5. 组件说明

#### ImageUpload
- 支持点击上传和拖拽上传
- 支持移动端相机拍照
- 显示上传图片预览
- 文件类型验证（JPG、PNG、GIF、WebP、HEIC）
- 上传后显示裁切按钮

#### SizeSelector
- 预设尺寸：2.6mm、5mm
- 支持自定义尺寸输入
- 实时显示当前选择

#### PreviewCanvas
- 鼠标滚轮缩放
- 拖拽移动查看
- 显示网格开关
- 颜色统计展示

## 开发命令

```bash
npm run dev    # 启动开发服务器
npm run build  # 生产构建
npm run start  # 启动生产服务器
npm run lint   # 代码检查
```

## 配置文件

- `tsconfig.json`: TypeScript 配置
- `tailwind.config.js`: Tailwind CSS 配置
- `postcss.config.js`: PostCSS 配置（使用 @tailwindcss/postcss）
- `next.config.js`: Next.js 配置，包含 Git commit hash 注入

## 注意事项

1. 所有图片处理在浏览器端完成，无需服务器
2. 使用 Canvas API 进行图片处理
3. 支持响应式设计，适配移动端
4. 处理大图片时可能需要较长等待时间
5. AI 背景移除需要动态加载 TensorFlow.js，首次使用需等待模型下载
6. Git 版本号通过 `process.env.NEXT_PUBLIC_GIT_COMMIT_HASH` 获取

## 移动端适配

- 使用 `accept="image/*"` 和移除 `capture` 属性，同时支持相册选择和相机拍照
- 支持 HEIC/HEIF 格式（iPhone 默认格式）
- 触摸事件处理（裁切框拖拽）
- 响应式布局（移动端使用 Tab 切换设置和预览）

## 扩展建议

1. 添加更多拼豆尺寸预设
2. 支持批量图片处理
3. 添加颜色方案保存功能
4. 支持导出为 PDF 格式
