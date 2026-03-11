# 拼豆底图生成器

一个基于 Next.js + TypeScript 的纯前端应用，将普通图片转换为适合拼豆制作使用的底图。


## 使用地址
https://bean.sxyicheng.tech/

## 功能特性

- 🖼️ **图片上传** - 支持拖拽上传和点击选择，支持 JPG、PNG 等常见格式
- 📏 **尺寸选择** - 预设 2.6mm 和 5mm 拼豆尺寸，支持自定义尺寸
- 🎨 **智能处理** - 颜色量化简化、像素化处理、圆形豆子效果
- 🔍 **实时预览** - 支持缩放、拖拽查看细节，显示颜色统计
- 💾 **图片下载** - PNG 格式高质量下载，文件名包含尺寸参数
- 🖨️ **一键打印** - 优化的打印输出，自动生成打印页面

## 技术栈

- [Next.js 16](https://nextjs.org/) - React 框架
- [TypeScript](https://www.typescriptlang.org/) - 类型安全
- [Tailwind CSS 4](https://tailwindcss.com/) - 样式框架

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

1. **上传图片** - 点击上传区域或拖拽图片到上传区域
2. **设置参数**
   - 选择拼豆尺寸（2.6mm / 5mm / 自定义）
   - 调整最大网格数（影响细节程度）
   - 调整颜色数量（8-48种）
3. **生成底图** - 点击"生成底图"按钮
4. **预览调整** - 使用鼠标滚轮缩放，拖拽移动查看
5. **下载/打印** - 下载 PNG 图片或直接打印

## 项目结构

```
ping-bean/
├── src/
│   ├── app/              # Next.js App Router
│   ├── components/       # React 组件
│   └── lib/              # 核心算法和类型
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

## 许可证

MIT License
