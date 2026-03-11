import { ColorInfo, ImageProcessOptions, ProcessResult } from './types'

function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('')
}

function hexToRgb(hex: string): [number, number, number] {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  return result 
    ? [parseInt(result[1], 16), parseInt(result[2], 16), parseInt(result[3], 16)]
    : [0, 0, 0]
}

function colorDistance(c1: [number, number, number], c2: [number, number, number]): number {
  return Math.sqrt(
    Math.pow(c1[0] - c2[0], 2) +
    Math.pow(c1[1] - c2[1], 2) +
    Math.pow(c1[2] - c2[2], 2)
  )
}

function quantizeColor(color: [number, number, number], levels: number = 4): [number, number, number] {
  const step = 256 / levels
  return [
    Math.round(color[0] / step) * step,
    Math.round(color[1] / step) * step,
    Math.round(color[2] / step) * step,
  ].map(c => Math.min(255, c)) as [number, number, number]
}

function extractColors(imageData: ImageData, maxColors: number): Map<string, number> {
  const colorMap = new Map<string, number>()
  const data = imageData.data
  
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    const a = data[i + 3]
    
    if (a < 128) continue
    
    const quantized = quantizeColor([r, g, b], 8)
    const key = rgbToHex(...quantized)
    colorMap.set(key, (colorMap.get(key) || 0) + 1)
  }
  
  const sortedColors = [...colorMap.entries()].sort((a, b) => b[1] - a[1])
  const topColors = sortedColors.slice(0, maxColors)
  
  return new Map(topColors)
}

function findNearestColor(
  color: [number, number, number],
  palette: [number, number, number][]
): [number, number, number] {
  let minDistance = Infinity
  let nearestColor = palette[0]
  
  for (const paletteColor of palette) {
    const distance = colorDistance(color, paletteColor)
    if (distance < minDistance) {
      minDistance = distance
      nearestColor = paletteColor
    }
  }
  
  return nearestColor
}

export function processImageForBean(
  sourceImage: HTMLImageElement,
  options: ImageProcessOptions
): ProcessResult {
  const startTime = performance.now()
  
  const { beanSize, colorCount, maxGridWidth, maxGridHeight } = options
  
  const aspectRatio = sourceImage.width / sourceImage.height
  
  let gridWidth: number
  let gridHeight: number
  
  if (aspectRatio > maxGridWidth / maxGridHeight) {
    gridWidth = maxGridWidth
    gridHeight = Math.round(maxGridWidth / aspectRatio)
  } else {
    gridHeight = maxGridHeight
    gridWidth = Math.round(maxGridHeight * aspectRatio)
  }
  
  gridWidth = Math.max(10, gridWidth)
  gridHeight = Math.max(10, gridHeight)
  
  const tempCanvas = document.createElement('canvas')
  tempCanvas.width = gridWidth
  tempCanvas.height = gridHeight
  const tempCtx = tempCanvas.getContext('2d', { willReadFrequently: true })
  
  if (!tempCtx) {
    return {
      imageData: null,
      gridWidth: 0,
      gridHeight: 0,
      colorPalette: [],
      processingTime: 0,
    }
  }
  
  tempCtx.imageSmoothingEnabled = true
  tempCtx.imageSmoothingQuality = 'high'
  tempCtx.drawImage(sourceImage, 0, 0, gridWidth, gridHeight)
  
  const originalImageData = tempCtx.getImageData(0, 0, gridWidth, gridHeight)
  
  const colorMap = extractColors(originalImageData, colorCount)
  const palette: [number, number, number][] = []
  
  colorMap.forEach((_, hex) => {
    palette.push(hexToRgb(hex))
  })
  
  while (palette.length < colorCount) {
    palette.push([128, 128, 128])
  }
  
  const processedImageData = tempCtx.createImageData(gridWidth, gridHeight)
  const data = processedImageData.data
  const originalData = originalImageData.data
  
  const colorCounts = new Map<string, number>()
  
  for (let i = 0; i < originalData.length; i += 4) {
    const r = originalData[i]
    const g = originalData[i + 1]
    const b = originalData[i + 2]
    const a = originalData[i + 3]
    
    if (a < 128) {
      data[i] = 255
      data[i + 1] = 255
      data[i + 2] = 255
      data[i + 3] = 255
      continue
    }
    
    const nearestColor = findNearestColor([r, g, b], palette)
    data[i] = nearestColor[0]
    data[i + 1] = nearestColor[1]
    data[i + 2] = nearestColor[2]
    data[i + 3] = 255
    
    const hex = rgbToHex(...nearestColor)
    colorCounts.set(hex, (colorCounts.get(hex) || 0) + 1)
  }
  
  const totalPixels = gridWidth * gridHeight
  const colorPalette: ColorInfo[] = []
  
  colorCounts.forEach((count, hex) => {
    const rgb = hexToRgb(hex)
    colorPalette.push({
      color: hex,
      rgb,
      count,
      percentage: (count / totalPixels) * 100,
    })
  })
  
  colorPalette.sort((a, b) => b.count - a.count)
  
  const endTime = performance.now()
  
  return {
    imageData: processedImageData,
    gridWidth,
    gridHeight,
    colorPalette,
    processingTime: endTime - startTime,
  }
}

export function generateBeanGridImage(
  processedImageData: ImageData,
  beanSize: number,
  showGrid: boolean = true
): HTMLCanvasElement {
  const { width: gridWidth, height: gridHeight } = processedImageData
  
  const pixelSize = 20
  const canvasWidth = gridWidth * pixelSize
  const canvasHeight = gridHeight * pixelSize
  
  const canvas = document.createElement('canvas')
  canvas.width = canvasWidth
  canvas.height = canvasHeight
  
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return canvas
  
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvasWidth, canvasHeight)
  
  for (let y = 0; y < gridHeight; y++) {
    for (let x = 0; x < gridWidth; x++) {
      const pixelIndex = (y * gridWidth + x) * 4
      const r = processedImageData.data[pixelIndex]
      const g = processedImageData.data[pixelIndex + 1]
      const b = processedImageData.data[pixelIndex + 2]
      
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`
      
      const padding = showGrid ? 1 : 0
      const circleRadius = (pixelSize - padding * 2) / 2
      const centerX = x * pixelSize + pixelSize / 2
      const centerY = y * pixelSize + pixelSize / 2
      
      ctx.beginPath()
      ctx.arc(centerX, centerY, circleRadius, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  
  if (showGrid) {
    ctx.strokeStyle = '#cccccc'
    ctx.lineWidth = 0.5
    
    for (let x = 0; x <= gridWidth; x++) {
      ctx.beginPath()
      ctx.moveTo(x * pixelSize, 0)
      ctx.lineTo(x * pixelSize, canvasHeight)
      ctx.stroke()
    }
    
    for (let y = 0; y <= gridHeight; y++) {
      ctx.beginPath()
      ctx.moveTo(0, y * pixelSize)
      ctx.lineTo(canvasWidth, y * pixelSize)
      ctx.stroke()
    }
  }
  
  return canvas
}

export function downloadImage(
  canvas: HTMLCanvasElement,
  filename: string,
  format: string = 'image/png'
): void {
  const link = document.createElement('a')
  link.download = filename
  link.href = canvas.toDataURL(format, 1.0)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

export function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    
    reader.onload = (e) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error('图片加载失败'))
      img.src = e.target?.result as string
    }
    
    reader.onerror = () => reject(new Error('文件读取失败'))
    reader.readAsDataURL(file)
  })
}

export function calculatePrintDimensions(
  gridWidth: number,
  gridHeight: number,
  beanSize: number
): { widthMm: number; heightMm: number } {
  return {
    widthMm: gridWidth * beanSize,
    heightMm: gridHeight * beanSize,
  }
}

export function generatePrintableDocument(
  canvas: HTMLCanvasElement,
  gridWidth: number,
  gridHeight: number,
  beanSize: number
): string {
  const { widthMm, heightMm } = calculatePrintDimensions(gridWidth, gridHeight, beanSize)
  
  const printWindow = window.open('', '_blank')
  if (!printWindow) {
    throw new Error('无法打开打印窗口')
  }
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>拼豆底图 - ${beanSize}mm</title>
      <style>
        @page {
          size: auto;
          margin: 10mm;
        }
        body {
          margin: 0;
          padding: 20px;
          display: flex;
          flex-direction: column;
          align-items: center;
        }
        .info {
          font-family: Arial, sans-serif;
          margin-bottom: 10px;
          text-align: center;
        }
        .info h2 {
          margin: 0 0 5px 0;
        }
        .info p {
          margin: 0;
          color: #666;
        }
        img {
          max-width: 100%;
          height: auto;
        }
        @media print {
          body {
            padding: 0;
          }
        }
      </style>
    </head>
    <body>
      <div class="info">
        <h2>拼豆底图</h2>
        <p>尺寸: ${gridWidth} x ${gridHeight} 格 | 豆子大小: ${beanSize}mm | 实际尺寸: ${widthMm.toFixed(1)}mm x ${heightMm.toFixed(1)}mm</p>
      </div>
      <img src="${canvas.toDataURL('image/png')}" alt="拼豆底图" />
    </body>
    </html>
  `
  
  printWindow.document.write(html)
  printWindow.document.close()
  
  return ''
}
