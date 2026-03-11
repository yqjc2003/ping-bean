'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import ImageUpload from '@/components/ImageUpload'
import SizeSelector from '@/components/SizeSelector'
import PreviewCanvas from '@/components/PreviewCanvas'
import {
  loadImage,
  processImageForBean,
  generateBeanGridImage,
  downloadImage,
  generatePrintableDocument,
} from '@/lib/imageProcessor'
import { DEFAULT_PROCESS_OPTIONS, ImageProcessOptions } from '@/lib/types'

export default function Home() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [sourceImage, setSourceImage] = useState<HTMLImageElement | null>(null)
  const [beanSize, setBeanSize] = useState(DEFAULT_PROCESS_OPTIONS.beanSize)
  const [customSize, setCustomSize] = useState(3)
  const [isProcessing, setIsProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [resultCanvas, setResultCanvas] = useState<HTMLCanvasElement | null>(null)
  const [gridWidth, setGridWidth] = useState(0)
  const [gridHeight, setGridHeight] = useState(0)
  const [colorPalette, setColorPalette] = useState<{ color: string; rgb: [number, number, number]; count: number; percentage: number }[]>([])
  const [showGrid, setShowGrid] = useState(true)
  const [maxGridSize, setMaxGridSize] = useState(50)
  const [colorCount, setColorCount] = useState(24)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'settings' | 'preview'>('settings')
  
  const resultCanvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (sourceImage && resultCanvasRef.current) {
      handleGenerate()
    }
  }, [showGrid])

  const handleImageSelect = useCallback(async (file: File) => {
    setSelectedFile(file)
    setError(null)
    setResultCanvas(null)
    
    try {
      const img = await loadImage(file)
      setSourceImage(img)
    } catch (err) {
      setError(err instanceof Error ? err.message : '图片加载失败')
    }
  }, [])

  const handleGenerate = useCallback(async () => {
    if (!sourceImage) {
      setError('请先上传图片')
      return
    }

    setIsProcessing(true)
    setProgress(0)
    setError(null)

    try {
      setProgress(10)
      
      await new Promise(resolve => setTimeout(resolve, 50))

      const options: ImageProcessOptions = {
        beanSize,
        colorCount,
        maxGridWidth: maxGridSize,
        maxGridHeight: maxGridSize,
      }

      setProgress(30)
      
      const result = processImageForBean(sourceImage, options)
      
      if (!result.imageData) {
        throw new Error('图片处理失败')
      }

      setProgress(60)
      
      await new Promise(resolve => setTimeout(resolve, 50))

      const canvas = generateBeanGridImage(result.imageData, beanSize, showGrid)
      
      setProgress(90)
      
      resultCanvasRef.current = canvas
      setResultCanvas(canvas)
      setGridWidth(result.gridWidth)
      setGridHeight(result.gridHeight)
      setColorPalette(result.colorPalette)
      
      setProgress(100)
      
      if (window.innerWidth < 1024) {
        setActiveTab('preview')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '处理失败')
    } finally {
      setIsProcessing(false)
    }
  }, [sourceImage, beanSize, colorCount, maxGridSize, showGrid])

  const handleDownload = useCallback(() => {
    if (!resultCanvas) return
    
    const filename = `拼豆底图_${gridWidth}x${gridHeight}_${beanSize}mm.png`
    downloadImage(resultCanvas, filename)
  }, [resultCanvas, gridWidth, gridHeight, beanSize])

  const handlePrint = useCallback(() => {
    if (!resultCanvas) return
    
    try {
      generatePrintableDocument(resultCanvas, gridWidth, gridHeight, beanSize)
    } catch (err) {
      setError(err instanceof Error ? err.message : '打印失败')
    }
  }, [resultCanvas, gridWidth, gridHeight, beanSize])

  return (
    <main className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
      <div className="container mx-auto px-4 py-4 md:py-8 max-w-7xl">
        <header className="text-center mb-4 md:mb-8">
          <h1 className="text-2xl md:text-4xl font-bold text-gray-800 mb-2 inline-flex items-center gap-3">
            拼豆底图生成器
            <span className="text-xs md:text-sm font-mono text-gray-400 bg-gray-100 px-2 py-1 rounded">
              {process.env.NEXT_PUBLIC_GIT_COMMIT_HASH}
            </span>
          </h1>
          <p className="text-sm md:text-base text-gray-600">
            上传图片，一键生成适合拼豆制作的底图
          </p>
        </header>

        {error && (
          <div className="max-w-2xl mx-auto mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
            <button 
              onClick={() => setError(null)}
              className="ml-2 text-red-500 hover:text-red-700"
            >
              ✕
            </button>
          </div>
        )}

        <div className="lg:hidden mb-4">
          <div className="flex bg-white rounded-lg shadow p-1">
            <button
              onClick={() => setActiveTab('settings')}
              className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'settings'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              设置
            </button>
            <button
              onClick={() => setActiveTab('preview')}
              className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'preview'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              预览 {resultCanvas && '✓'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
          <div className={`lg:col-span-1 space-y-4 md:space-y-6 ${activeTab === 'preview' ? 'hidden lg:block' : ''}`}>
            <div className="card">
              <h2 className="text-base md:text-lg font-semibold text-gray-800 mb-3 md:mb-4">
                1. 上传图片
              </h2>
              <ImageUpload 
                onImageSelect={handleImageSelect}
                disabled={isProcessing}
              />
            </div>

            <div className="card">
              <h2 className="text-base md:text-lg font-semibold text-gray-800 mb-3 md:mb-4">
                2. 设置参数
              </h2>
              <SizeSelector
                selectedSize={beanSize}
                onSizeChange={setBeanSize}
                customSize={customSize}
                onCustomSizeChange={setCustomSize}
                disabled={isProcessing}
              />
              
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  最大网格数
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min="20"
                    max="150"
                    value={maxGridSize}
                    onChange={(e) => setMaxGridSize(parseInt(e.target.value))}
                    disabled={isProcessing}
                    className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  />
                  <span className="text-sm text-gray-600 min-w-[50px] text-right">
                    {maxGridSize} 格
                  </span>
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  颜色数量
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min="8"
                    max="48"
                    step="4"
                    value={colorCount}
                    onChange={(e) => setColorCount(parseInt(e.target.value))}
                    disabled={isProcessing}
                    className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  />
                  <span className="text-sm text-gray-600 min-w-[30px] text-right">
                    {colorCount}
                  </span>
                </div>
              </div>
            </div>

            <div className="card">
              <h2 className="text-base md:text-lg font-semibold text-gray-800 mb-3 md:mb-4">
                3. 生成底图
              </h2>
              
              {isProcessing && (
                <div className="mb-4">
                  <div className="flex justify-between text-sm text-gray-600 mb-1">
                    <span>处理中...</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}

              <button
                onClick={handleGenerate}
                disabled={!sourceImage || isProcessing}
                className="btn-primary w-full mb-4 py-3 text-base"
              >
                {isProcessing ? '处理中...' : '生成底图'}
              </button>

              {resultCanvas && (
                <div className="space-y-2">
                  <button
                    onClick={handleDownload}
                    className="btn-success w-full py-3 text-base"
                  >
                    下载图片
                  </button>
                  <button
                    onClick={handlePrint}
                    className="btn-secondary w-full py-3 text-base"
                  >
                    打印底图
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className={`lg:col-span-2 ${activeTab === 'settings' ? 'hidden lg:block' : ''}`}>
            <div className="card min-h-[400px] lg:min-h-[600px]">
              <h2 className="text-base md:text-lg font-semibold text-gray-800 mb-3 md:mb-4">
                预览
              </h2>
              <div className="h-[calc(100%-3rem)]">
                <PreviewCanvas
                  canvas={resultCanvas}
                  gridWidth={gridWidth}
                  gridHeight={gridHeight}
                  colorPalette={colorPalette}
                  beanSize={beanSize}
                  showGrid={showGrid}
                  onShowGridChange={setShowGrid}
                />
              </div>
            </div>
          </div>
        </div>

        <footer className="mt-6 md:mt-8 text-center text-gray-500 text-xs md:text-sm">
          <p className="hidden md:block">提示：使用鼠标滚轮缩放预览，拖拽移动查看细节</p>
          <p className="lg:hidden">提示：双指缩放预览，单指拖拽移动查看细节</p>
        </footer>
      </div>
    </main>
  )
}
