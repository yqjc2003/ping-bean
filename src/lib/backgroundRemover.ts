export type RemoveBackgroundMethod = 'simple' | 'ai'

export interface RemoveBackgroundOptions {
  method?: RemoveBackgroundMethod
  tolerance?: number
  backgroundColor?: { r: number; g: number; b: number }
}

export function getPixelColor(
  imageData: ImageData,
  x: number,
  y: number
): { r: number; g: number; b: number; a: number } {
  const index = (y * imageData.width + x) * 4
  return {
    r: imageData.data[index],
    g: imageData.data[index + 1],
    b: imageData.data[index + 2],
    a: imageData.data[index + 3],
  }
}

export function setPixelColor(
  imageData: ImageData,
  x: number,
  y: number,
  color: { r: number; g: number; b: number; a: number }
): void {
  const index = (y * imageData.width + x) * 4
  imageData.data[index] = color.r
  imageData.data[index + 1] = color.g
  imageData.data[index + 2] = color.b
  imageData.data[index + 3] = color.a
}

function colorDistance(
  c1: { r: number; g: number; b: number },
  c2: { r: number; g: number; b: number }
): number {
  return Math.sqrt(
    Math.pow(c1.r - c2.r, 2) +
    Math.pow(c1.g - c2.g, 2) +
    Math.pow(c1.b - c2.b, 2)
  )
}

export async function removeBackgroundSimple(
  imageData: ImageData,
  options: RemoveBackgroundOptions = {}
): Promise<ImageData> {
  const { tolerance = 30, backgroundColor } = options
  
  const width = imageData.width
  const height = imageData.height
  const result = new ImageData(
    new Uint8ClampedArray(imageData.data),
    width,
    height
  )
  
  let bgColor = backgroundColor
  if (!bgColor) {
    const corners = [
      getPixelColor(imageData, 0, 0),
      getPixelColor(imageData, width - 1, 0),
      getPixelColor(imageData, 0, height - 1),
      getPixelColor(imageData, width - 1, height - 1),
    ]
    
    bgColor = {
      r: Math.round(corners.reduce((sum, c) => sum + c.r, 0) / 4),
      g: Math.round(corners.reduce((sum, c) => sum + c.g, 0) / 4),
      b: Math.round(corners.reduce((sum, c) => sum + c.b, 0) / 4),
    }
  }
  
  const visited = new Uint8Array(width * height)
  const queue = new Uint32Array(width * height)
  let head = 0
  let tail = 0
  const enqueue = (x: number, y: number) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return
    const index = y * width + x
    if (visited[index]) return
    visited[index] = 1
    queue[tail++] = index
  }
  for (let x = 0; x < width; x++) {
    enqueue(x, 0)
    enqueue(x, height - 1)
  }
  for (let y = 0; y < height; y++) {
    enqueue(0, y)
    enqueue(width - 1, y)
  }
  while (head < tail) {
    const index = queue[head++]
    const x = index % width
    const y = Math.floor(index / width)
    const pixel = getPixelColor(result, x, y)
    if (pixel.a === 0 || colorDistance(pixel, bgColor) <= tolerance) {
      setPixelColor(result, x, y, { r: 0, g: 0, b: 0, a: 0 })
      enqueue(x + 1, y)
      enqueue(x - 1, y)
      enqueue(x, y + 1)
      enqueue(x, y - 1)
    }
  }

  return result
}

let tfLoaded = false
let bodySegmentationLoaded = false

declare global {
  interface Window {
    bodySegmentation?: {
      SupportedModels: {
        MediaPipeSelfieSegmentation: string
      }
      createSegmenter: (model: string, config: { runtime: string; modelType: string }) => Promise<{
        segmentPeople: (canvas: HTMLCanvasElement) => Promise<Array<{ mask: { toCanvasImageSource: () => Promise<ImageBitmap> } }>>
      }>
    }
  }
}

const getBodySegmentation = () => (window as Window).bodySegmentation

async function loadTensorFlow(): Promise<void> {
  if (tfLoaded) return
  
  const script = document.createElement('script')
  script.src = 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.17.0/dist/tf.min.js'
  document.head.appendChild(script)
  
  await new Promise<void>((resolve, reject) => {
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Failed to load TensorFlow.js'))
  })
  
  tfLoaded = true
}

async function loadBodySegmentation(): Promise<void> {
  if (bodySegmentationLoaded) return
  
  const script = document.createElement('script')
  script.src = 'https://cdn.jsdelivr.net/npm/@tensorflow-models/body-segmentation@1.0.2/dist/body-segmentation.min.js'
  document.head.appendChild(script)
  
  await new Promise<void>((resolve, reject) => {
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Failed to load Body Segmentation'))
  })
  
  bodySegmentationLoaded = true
}

export async function removeBackgroundAI(
  imageData: ImageData,
  onProgress?: (progress: number) => void
): Promise<ImageData> {
  onProgress?.(5)
  
  await loadTensorFlow()
  onProgress?.(20)
  
  await loadBodySegmentation()
  onProgress?.(30)
  
  const bodySeg = getBodySegmentation()
  if (!bodySeg) {
    throw new Error('Body segmentation library not loaded')
  }
  
  const width = imageData.width
  const height = imageData.height
  
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  ctx.putImageData(imageData, 0, 0)
  
  onProgress?.(40)
  
  const model = bodySeg.SupportedModels.MediaPipeSelfieSegmentation
  const segmenterConfig = {
    runtime: 'tfjs',
    modelType: 'general',
  }
  
  const segmenter = await bodySeg.createSegmenter(model, segmenterConfig)
  onProgress?.(60)
  
  const segmentation = await segmenter.segmentPeople(canvas)
  onProgress?.(80)
  
  if (!segmentation.length) throw new Error('未检测到人物，请尝试其他图片或使用普通抠图')
  const mask = segmentation[0].mask
  const maskData = await mask.toCanvasImageSource()
  
  const maskCanvas = document.createElement('canvas')
  maskCanvas.width = width
  maskCanvas.height = height
  const maskCtx = maskCanvas.getContext('2d')!
  maskCtx.drawImage(maskData, 0, 0, width, height)
  const maskImageData = maskCtx.getImageData(0, 0, width, height)
  
  const result = new ImageData(
    new Uint8ClampedArray(imageData.data),
    width,
    height
  )
  
  for (let i = 0; i < maskImageData.data.length; i += 4) {
    const maskValue = maskImageData.data[i]
    if (maskValue < 128) {
      result.data[i + 3] = 0
    }
  }
  
  onProgress?.(100)
  
  return result
}

export function imageDataToDataURL(imageData: ImageData): string {
  const canvas = document.createElement('canvas')
  canvas.width = imageData.width
  canvas.height = imageData.height
  const ctx = canvas.getContext('2d')!
  ctx.putImageData(imageData, 0, 0)
  return canvas.toDataURL('image/png')
}

export function dataURLToImageData(dataURL: string): Promise<ImageData> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0)
      resolve(ctx.getImageData(0, 0, img.width, img.height))
    }
    img.onerror = reject
    img.src = dataURL
  })
}
