'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  removeBackgroundSimple,
  removeBackgroundAI,
  dataURLToImageData,
  imageDataToDataURL,
  RemoveBackgroundMethod,
} from '@/lib/backgroundRemover'

interface ImageCropperProps {
  image: string
  onCrop: (croppedImage: string) => void
  onCancel: () => void
}

const A4_RATIO = 210 / 297

export default function ImageCropper({ image, onCrop, onCancel }: ImageCropperProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [cropArea, setCropArea] = useState({ x: 0, y: 0, width: 100, height: 100 })
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 })
  const [scale, setScale] = useState(1)
  const [rotation, setRotation] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const [removeBackground, setRemoveBackground] = useState(false)
  const [removeMethod, setRemoveMethod] = useState<RemoveBackgroundMethod>('simple')
  const [tolerance, setTolerance] = useState(30)
  const [isProcessing, setIsProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [processedImage, setProcessedImage] = useState<string | null>(null)

  useEffect(() => {
    const img = new Image()
    img.onload = () => {
      setImageSize({ width: img.width, height: img.height })
      
      if (containerRef.current) {
        const containerWidth = containerRef.current.clientWidth - 32
        const containerHeight = containerRef.current.clientHeight - 100
        
        const imgRatio = img.width / img.height
        let displayWidth, displayHeight
        
        if (imgRatio > containerWidth / containerHeight) {
          displayWidth = containerWidth
          displayHeight = containerWidth / imgRatio
        } else {
          displayHeight = containerHeight
          displayWidth = containerHeight * imgRatio
        }
        
        setScale(displayWidth / img.width)
        
        const cropHeight = img.height * 0.8
        const cropWidth = cropHeight * A4_RATIO
        
        setCropArea({
          x: (img.width - cropWidth) / 2,
          y: (img.height - cropHeight) / 2,
          width: cropWidth,
          height: cropHeight,
        })
      }
    }
    img.src = image
  }, [image])

  const handleCropAreaMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
    setDragStart({
      x: e.clientX - cropArea.x * scale,
      y: e.clientY - cropArea.y * scale,
    })
  }, [cropArea, scale])

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging) return
    
    const newX = (e.clientX - dragStart.x) / scale
    const newY = (e.clientY - dragStart.y) / scale
    
    setCropArea(prev => ({
      ...prev,
      x: Math.max(0, Math.min(imageSize.width - prev.width, newX)),
      y: Math.max(0, Math.min(imageSize.height - prev.height, newY)),
    }))
  }, [isDragging, dragStart, scale, imageSize])

  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
  }, [])

  const handleResizeCrop = useCallback((e: React.MouseEvent, direction: 'nw' | 'ne' | 'sw' | 'se') => {
    e.preventDefault()
    e.stopPropagation()
    
    const startX = e.clientX
    const startY = e.clientY
    const startCrop = { ...cropArea }
    
    const handleMove = (moveEvent: MouseEvent) => {
      moveEvent.preventDefault()
      const deltaX = (moveEvent.clientX - startX) / scale
      const deltaY = (moveEvent.clientY - startY) / scale
      
      let newWidth = startCrop.width
      let newHeight = startCrop.height
      let newX = startCrop.x
      let newY = startCrop.y
      
      if (direction.includes('e')) {
        newWidth = Math.max(50, startCrop.width + deltaX)
        newHeight = newWidth / A4_RATIO
      } else if (direction.includes('w')) {
        const potentialWidth = startCrop.width - deltaX
        if (potentialWidth >= 50) {
          newWidth = potentialWidth
          newHeight = newWidth / A4_RATIO
          newX = startCrop.x + deltaX
        }
      }
      
      if (direction.includes('n')) {
        const potentialHeight = startCrop.height - deltaY
        if (potentialHeight >= 50 / A4_RATIO) {
          newHeight = potentialHeight
          newWidth = newHeight * A4_RATIO
          newY = startCrop.y + deltaY
        }
      } else if (direction.includes('s')) {
        newHeight = Math.max(50 / A4_RATIO, startCrop.height + deltaY)
        newWidth = newHeight * A4_RATIO
      }
      
      newX = Math.max(0, Math.min(imageSize.width - newWidth, newX))
      newY = Math.max(0, Math.min(imageSize.height - newHeight, newY))
      
      setCropArea({
        x: newX,
        y: newY,
        width: newWidth,
        height: newHeight,
      })
    }
    
    const handleUp = () => {
      document.removeEventListener('mousemove', handleMove)
      document.removeEventListener('mouseup', handleUp)
    }
    
    document.addEventListener('mousemove', handleMove)
    document.addEventListener('mouseup', handleUp)
  }, [cropArea, scale, imageSize])

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const touch = e.touches[0]
      setIsDragging(true)
      setDragStart({ x: touch.clientX - cropArea.x * scale, y: touch.clientY - cropArea.y * scale })
    }
  }, [cropArea, scale])

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (isDragging && e.touches.length === 1) {
      const touch = e.touches[0]
      const newX = (touch.clientX - dragStart.x) / scale
      const newY = (touch.clientY - dragStart.y) / scale
      
      setCropArea(prev => ({
        ...prev,
        x: Math.max(0, Math.min(imageSize.width - prev.width, newX)),
        y: Math.max(0, Math.min(imageSize.height - prev.height, newY)),
      }))
    }
  }, [isDragging, dragStart, scale, imageSize])

  const handleTouchEnd = useCallback(() => {
    setIsDragging(false)
  }, [])

  const handleProcessBackground = useCallback(async () => {
    setIsProcessing(true)
    setProgress(0)
    
    try {
      const imageData = await dataURLToImageData(image)
      let resultImageData
      
      if (removeMethod === 'simple') {
        resultImageData = await removeBackgroundSimple(imageData, { tolerance })
        setProgress(100)
      } else {
        resultImageData = await removeBackgroundAI(imageData, (p) => setProgress(p))
      }
      
      const resultDataURL = imageDataToDataURL(resultImageData)
      setProcessedImage(resultDataURL)
    } catch (error) {
      console.error('Background removal failed:', error)
      alert('背景移除失败，请重试')
    } finally {
      setIsProcessing(false)
    }
  }, [image, removeMethod, tolerance])

  const handleCrop = useCallback(() => {
    const currentImage = processedImage || image
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    
    canvas.width = cropArea.width
    canvas.height = cropArea.height
    
    const img = new Image()
    img.onload = () => {
      ctx.save()
      
      if (rotation !== 0) {
        ctx.translate(canvas.width / 2, canvas.height / 2)
        ctx.rotate((rotation * Math.PI) / 180)
        ctx.translate(-canvas.width / 2, -canvas.height / 2)
      }
      
      ctx.drawImage(
        img,
        cropArea.x, cropArea.y, cropArea.width, cropArea.height,
        0, 0, cropArea.width, cropArea.height
      )
      
      ctx.restore()
      
      const croppedDataUrl = canvas.toDataURL('image/png')
      onCrop(croppedDataUrl)
    }
    img.src = currentImage
  }, [cropArea, image, processedImage, rotation, onCrop])

  const handleResetCrop = useCallback(() => {
    const cropHeight = imageSize.height * 0.8
    const cropWidth = cropHeight * A4_RATIO
    
    setCropArea({
      x: (imageSize.width - cropWidth) / 2,
      y: (imageSize.height - cropHeight) / 2,
      width: cropWidth,
      height: cropHeight,
    })
    setRotation(0)
  }, [imageSize])

  const handleResetBackground = useCallback(() => {
    setProcessedImage(null)
    setRemoveBackground(false)
  }, [])

  const handleRotateLeft = useCallback(() => {
    setRotation(prev => prev - 90)
  }, [])

  const handleRotateRight = useCallback(() => {
    setRotation(prev => prev + 90)
  }, [])

  const displayImage = processedImage || image

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center p-4">
      <div 
        ref={containerRef}
        className="bg-white rounded-lg shadow-xl max-w-5xl w-full max-h-[90vh] flex flex-col"
      >
        <div className="p-4 border-b flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-lg font-semibold">裁切图片 (A4比例)</h2>
          <div className="flex items-center gap-4 text-sm">
            <span className="text-gray-500">宽高比: 1:1.414</span>
            {processedImage && (
              <span className="text-green-600 font-medium">✓ 背景已移除</span>
            )}
          </div>
        </div>
        
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          <div 
            className="flex-1 relative overflow-hidden bg-gray-100 m-4 rounded-lg min-h-[300px]"
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <div 
              className="absolute"
              style={{
                left: '50%',
                top: '50%',
                transform: `translate(-50%, -50%)`,
              }}
            >
              <div 
                className="relative"
                style={{
                  width: imageSize.width * scale,
                  height: imageSize.height * scale,
                }}
              >
                <img 
                  src={displayImage} 
                  alt="裁切预览"
                  className="w-full h-full object-contain"
                  draggable={false}
                  style={{
                    backgroundImage: 'linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)',
                    backgroundSize: '20px 20px',
                    backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
                  }}
                />
                
                <div 
                  className="absolute border-2 border-white shadow-lg cursor-move"
                  style={{
                    left: cropArea.x * scale,
                    top: cropArea.y * scale,
                    width: cropArea.width * scale,
                    height: cropArea.height * scale,
                    boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.5)',
                    transform: `rotate(${rotation}deg)`,
                  }}
                  onMouseDown={handleCropAreaMouseDown}
                  onTouchStart={handleTouchStart}
                >
                  <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none">
                    {[...Array(9)].map((_, i) => (
                      <div key={i} className="border border-white border-opacity-30" />
                    ))}
                  </div>
                  
                  <div 
                    className="absolute -top-1 -left-1 w-4 h-4 bg-white rounded-full cursor-nw-resize z-10"
                    onMouseDown={(e) => handleResizeCrop(e, 'nw')}
                  />
                  <div 
                    className="absolute -top-1 -right-1 w-4 h-4 bg-white rounded-full cursor-ne-resize z-10"
                    onMouseDown={(e) => handleResizeCrop(e, 'ne')}
                  />
                  <div 
                    className="absolute -bottom-1 -left-1 w-4 h-4 bg-white rounded-full cursor-sw-resize z-10"
                    onMouseDown={(e) => handleResizeCrop(e, 'sw')}
                  />
                  <div 
                    className="absolute -bottom-1 -right-1 w-4 h-4 bg-white rounded-full cursor-se-resize z-10"
                    onMouseDown={(e) => handleResizeCrop(e, 'se')}
                  />
                  
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span className="text-white text-xs bg-black bg-opacity-50 px-2 py-1 rounded">
                      拖拽移动
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <div className="w-full lg:w-64 p-4 border-t lg:border-t-0 lg:border-l bg-gray-50 overflow-y-auto">
            <h3 className="font-medium mb-3">旋转</h3>
            <div className="flex gap-2 mb-4">
              <button
                onClick={handleRotateLeft}
                className="flex-1 py-2 px-3 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors flex items-center justify-center gap-1"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                </svg>
                左转90°
              </button>
              <button
                onClick={handleRotateRight}
                className="flex-1 py-2 px-3 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors flex items-center justify-center gap-1"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 10h-10a8 8 0 00-8 8v2M21 10l-6 6m6-6l-6-6" />
                </svg>
                右转90°
              </button>
            </div>
            <p className="text-xs text-gray-500 mb-4">当前角度: {rotation}°</p>
            
            <h3 className="font-medium mb-3">背景移除</h3>
            
            {!processedImage ? (
              <>
                <div className="space-y-3 mb-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={removeBackground}
                      onChange={(e) => setRemoveBackground(e.target.checked)}
                      className="w-4 h-4 rounded border-gray-300"
                    />
                    <span className="text-sm">移除背景</span>
                  </label>
                  
                  {removeBackground && (
                    <>
                      <div className="space-y-2">
                        <label className="block text-sm text-gray-600">移除方式</label>
                        <select
                          value={removeMethod}
                          onChange={(e) => setRemoveMethod(e.target.value as RemoveBackgroundMethod)}
                          className="w-full px-3 py-2 border rounded-lg text-sm"
                        >
                          <option value="simple">简单移除（纯色背景）</option>
                          <option value="ai">AI移除（人像/物体）</option>
                        </select>
                      </div>
                      
                      {removeMethod === 'simple' && (
                        <div className="space-y-2">
                          <label className="block text-sm text-gray-600">
                            容差: {tolerance}
                          </label>
                          <input
                            type="range"
                            min="10"
                            max="100"
                            value={tolerance}
                            onChange={(e) => setTolerance(parseInt(e.target.value))}
                            className="w-full"
                          />
                          <p className="text-xs text-gray-400">
                            较小的值保留更多细节，较大的值移除更多背景
                          </p>
                        </div>
                      )}
                      
                      {removeMethod === 'ai' && (
                        <p className="text-xs text-gray-400">
                          AI模式需要加载约5MB模型，适合人像或物体抠图
                        </p>
                      )}
                      
                      <button
                        onClick={handleProcessBackground}
                        disabled={isProcessing}
                        className="w-full py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 text-sm"
                      >
                        {isProcessing ? `处理中 ${progress}%` : '处理背景'}
                      </button>
                    </>
                  )}
                </div>
              </>
            ) : (
              <button
                onClick={handleResetBackground}
                className="w-full py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 text-sm mb-4"
              >
                恢复原图
              </button>
            )}
            
            <div className="mt-4 pt-4 border-t text-sm text-gray-600">
              <p className="mb-2">裁切区域:</p>
              <p>{Math.round(cropArea.width)} x {Math.round(cropArea.height)} 像素</p>
            </div>
          </div>
        </div>
        
        <div className="p-4 border-t flex items-center justify-between gap-4 flex-wrap">
          <button
            onClick={handleResetCrop}
            className="px-4 py-2 text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            重置
          </button>
          <div className="flex gap-2">
            <button
              onClick={onCancel}
              className="px-4 py-2 text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleCrop}
              disabled={isProcessing}
              className="px-4 py-2 text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              确认裁切
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
