export interface BeanSize {
  id: string
  name: string
  size: number
  isCustom?: boolean
}

export interface ImageProcessOptions {
  beanSize: number
  colorCount: number
  maxGridWidth: number
  maxGridHeight: number
}

export interface ProcessResult {
  imageData: ImageData | null
  gridWidth: number
  gridHeight: number
  colorPalette: ColorInfo[]
  processingTime: number
}

export interface ColorInfo {
  color: string
  rgb: [number, number, number]
  count: number
  percentage: number
}

export const PRESET_BEAN_SIZES: BeanSize[] = [
  { id: '2.6mm', name: '2.6mm', size: 2.6 },
  { id: '5mm', name: '5mm', size: 5 },
]

export const DEFAULT_PROCESS_OPTIONS: ImageProcessOptions = {
  beanSize: 2.6,
  colorCount: 24,
  maxGridWidth: 100,
  maxGridHeight: 100,
}
