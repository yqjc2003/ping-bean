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
  const imageRequestRef = useRef(0)

  useEffect(() => {
    if (sourceImage && resultCanvasRef.current) {
      handleGenerate()
    }
  }, [showGrid])

  const handleImageSelect = useCallback(async (src: string) => {
    const request = ++imageRequestRef.current
    setError(null)
    setResultCanvas(null)
    resultCanvasRef.current = null
    setSourceImage(null)
    try {
      const img = await loadImage(src)
      if (request === imageRequestRef.current) setSourceImage(img)
    } catch (err) {
      if (request === imageRequestRef.current) setError(err instanceof Error ? err.message : '图片加载失败')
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
    <main className="app-shell min-h-screen">
      <div className="container mx-auto px-4 py-5 md:py-8 max-w-7xl">
        <header className="site-header">
          <div className="brand-mark" aria-hidden="true"><i /><i /><i /><i /></div>
          <div className="brand-copy">
            <h1 title={`git版本: ${process.env.NEXT_PUBLIC_GIT_COMMIT_HASH}`}>拼豆底图生成器</h1>
            <p>把喜欢的图片，变成一颗颗小灵感。</p>
          </div>
          <div className="header-note"><span /> 创意从这里开始</div>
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
          <div className="mobile-tabs flex p-1">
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
            <div className="card settings-card">
              <h2 className="text-base md:text-lg font-semibold text-gray-800 mb-3 md:mb-4">
                <span className="step-badge">1</span> 上传图片
              </h2>
              <ImageUpload 
                onImageSelect={handleImageSelect}
                disabled={isProcessing}
              />
            </div>

            <div className="card settings-card">
              <h2 className="text-base md:text-lg font-semibold text-gray-800 mb-3 md:mb-4">
                <span className="step-badge">2</span> 设置参数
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

            <div className="card settings-card">
              <h2 className="text-base md:text-lg font-semibold text-gray-800 mb-3 md:mb-4">
                <span className="step-badge">3</span> 生成底图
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
            <div className="card preview-card min-h-[400px] lg:min-h-[600px] lg:h-[720px]">
              <h2 className="text-base md:text-lg font-semibold text-gray-800 mb-3 md:mb-4">
                底图预览 <span className="preview-caption">你的作品会出现在这里</span>
              </h2>
              <div className="h-[60vh] min-h-[320px] lg:h-[calc(100%-3rem)]">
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

        <div className="resource-grid grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
          <div className="card p-6 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 mb-4 rounded-full bg-blue-100 flex items-center justify-center">
              <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <h3 className="text-base font-semibold text-gray-800 mb-2">一键导航到附近的拼豆店</h3>
            <p className="text-sm text-gray-500 mb-4">定位并导航至离你最近的拼豆门店</p>
            <a
              href="https://map.baidu.com/mobile/webapp/search/search/qt=s&wd=%E6%8B%BC%E8%B1%86"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary inline-block px-6 py-3 text-base"
            >
              开始导航
            </a>
          </div>

          <div className="card p-6 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 mb-4 rounded-full bg-purple-100 flex items-center justify-center">
              <svg className="w-8 h-8 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <h3 className="text-base font-semibold text-gray-800 mb-2">一键下单所需拼豆及工具</h3>
            <p className="text-sm text-gray-500 mb-4">选购拼豆与制作工具，为创作做好准备</p>
            <a
              href="https://www.taobao.com/search?q=%E6%8B%BC%E8%B1%86%E5%B7%A5%E5%85%B7"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary inline-block px-6 py-3 text-base"
            >
              去下单
            </a>
          </div>
        </div>

        <footer className="mt-6 md:mt-8 text-center text-gray-500 text-xs md:text-sm">
        </footer>
      </div>
    </main>
  )
}
