# 拼豆底图生成器

一个基于 Next.js + TypeScript 的纯前端应用，将普通图片转换为适合拼豆制作使用的底图。

## 使用地址

https://bean.sxyicheng.tech/

## 功能特性

### 核心功能
- 🖼️ **图片上传** - 支持拖拽上传和点击选择，支持 JPG、PNG、GIF、WebP、HEIC 等格式
- 📱 **多端适配** - 支持桌面端和移动端（iPhone/Android），可选择照片或拍照
- 📏 **尺寸选择** - 预设 2.6mm 和 5mm 拼豆尺寸，支持自定义尺寸
- 🎨 **智能处理** - 颜色量化简化、像素化处理、圆形豆子效果
- 🔍 **实时预览** - 支持缩放、拖拽查看细节，显示颜色统计
- 💾 **图片下载** - PNG 格式高质量下载，文件名包含尺寸参数
- 🖨️ **一键打印** - 优化的打印输出，自动生成打印页面

### 图片编辑
- ✂️ **图片裁切** - 固定 A4 纸宽高比（1:1.414），可拖拽移动和调整大小
- 🔄 **旋转功能** - 支持左转/右转 90° 调整图片角度
- 🪄 **背景移除** - 两种模式可选：
  - **简单模式**：适合纯色背景，可调节容差
  - **AI模式**：适合人像/物体抠图，使用 TensorFlow.js 在浏览器端运行

### 版本追踪
- 🏷️ **版本显示** - 鼠标悬停标题可查看当前 Git 版本号

## 技术栈

- [Next.js 16](https://nextjs.org/) - React 框架
- [TypeScript](https://www.typescriptlang.org/) - 类型安全
- [Tailwind CSS 4](https://tailwindcss.com/) - 样式框架
- [TensorFlow.js](https://www.tensorflow.org/js) - AI 背景移除（可选）

## 快速开始

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm run dev
```

打开浏览器访问 [http://localhost:3000](http://localhost:3000)

### 生产构建

```bash
npm run build
npm run start
```

## 使用说明

### 基本流程

1. **上传图片** - 点击上传区域或拖拽图片到上传区域
2. **编辑图片（可选）** - 点击「裁切图片 / 移除背景」按钮
   - 拖拽裁切框移动位置
   - 拖拽四角调整大小
   - 点击旋转按钮调整角度
   - 可选移除背景
3. **设置参数**
   - 选择拼豆尺寸（2.6mm / 5mm / 自定义）
   - 调整最大网格数（影响细节程度）
   - 调整颜色数量（8-48种）
4. **生成底图** - 点击"生成底图"按钮
5. **预览调整** - 使用鼠标滚轮缩放，拖拽移动查看
6. **下载/打印** - 下载 PNG 图片或直接打印

### 背景移除说明

| 模式 | 适用场景 | 特点 |
|------|----------|------|
| 简单模式 | 白底/纯色背景 | 速度快，可调节容差 |
| AI模式 | 人像/物体 | 效果好，需加载模型（约5MB） |

## 项目结构

```
ping-bean/
├── src/
│   ├── app/              # Next.js App Router
│   ├── components/       # React 组件
│   │   ├── ImageUpload.tsx      # 图片上传
│   │   ├── ImageCropper.tsx     # 图片裁切和背景移除
│   │   ├── PreviewCanvas.tsx    # 预览画布
│   │   └── SizeSelector.tsx     # 尺寸选择
│   └── lib/              # 核心算法和类型
│       ├── imageProcessor.ts    # 图片处理算法
│       ├── backgroundRemover.ts # 背景移除算法
│       └── types.ts             # 类型定义
├── public/               # 静态资源
└── package.json
```

## 核心算法

### 图片处理流程

1. **图片缩放** - 将图片缩放到目标网格尺寸
2. **颜色量化** - 提取图片中的主要颜色
3. **颜色映射** - 将每个像素映射到最接近的颜色
4. **效果生成** - 渲染圆形豆子效果和网格线

### 参数说明

| 参数 | 说明 | 默认值 | 范围 |
|------|------|--------|------|
| beanSize | 拼豆尺寸 | 2.6mm | 1-20mm |
| maxGridSize | 最大网格数 | 50 | 20-150 |
| colorCount | 颜色数量 | 24 | 8-48 |

## 浏览器支持

- Chrome (推荐)
- Firefox
- Safari
- Edge
- iOS Safari
- Android Chrome

## 许可证

本项目自本次许可变更起，对版权所有者有权授权的原创内容采用 [MIT + NO CLAUDE License（MITNC-1.0）](LICENSE)（SPDX: `LicenseRef-MITNC-1.0`）。这是源代码可用（source-available）许可证，而非 OSI 认可的开源许可证。第三方代码、依赖、数据及其版权声明仍遵循各自许可，不受本次变更影响。

此前按 MIT 发布的版本保留其原有许可与已经授予的权利。 [历史许可文本](https://github.com/yqjc2003/ping-bean/blob/47ac47009d18ab2cdc41d77482dc888e15793088/LICENSE)。
