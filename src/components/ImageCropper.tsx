'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

interface ImageCropperProps {
  image: string
  onCrop: (croppedImage: string) => void
  onCancel: () => void
}

const A4_RATIO = 210 / 297

export default function ImageCropper({ image, onCrop, onCancel }: ImageCropperProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 })
  const [cropArea, setCropArea] = useState({ x: 0, y: 0, width: 100, height: 100 })
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 })
  const [scale, setScale] = useState(1)
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const [isResizing, setIsResizing] = useState(false)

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

  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current) {
        setContainerSize({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight,
        })
      }
    }
    
    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      setIsDragging(true)
      setDragStart({ x: e.clientX - cropArea.x * scale, y: e.clientY - cropArea.y * scale })
    }
  }, [cropArea, scale])

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isDragging) {
      const newX = (e.clientX - dragStart.x) / scale
      const newY = (e.clientY - dragStart.y) / scale
      
      setCropArea(prev => ({
        ...prev,
        x: Math.max(0, Math.min(imageSize.width - prev.width, newX)),
        y: Math.max(0, Math.min(imageSize.height - prev.height, newY)),
      }))
    }
  }, [isDragging, dragStart, scale, imageSize])

  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
  }, [])

  const handleResizeCrop = useCallback((e: React.MouseEvent, direction: 'nw' | 'ne' | 'sw' | 'se') => {
    e.stopPropagation()
    setIsResizing(true)
    
    const startX = e.clientX
    const startY = e.clientY
    const startCrop = { ...cropArea }
    
    const handleMove = (moveEvent: MouseEvent) => {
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
      setIsResizing(false)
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

  const handleCrop = useCallback(() => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    
    canvas.width = cropArea.width
    canvas.height = cropArea.height
    
    const img = new Image()
    img.onload = () => {
      ctx.drawImage(
        img,
        cropArea.x, cropArea.y, cropArea.width, cropArea.height,
        0, 0, cropArea.width, cropArea.height
      )
      
      const croppedDataUrl = canvas.toDataURL('image/png')
      onCrop(croppedDataUrl)
    }
    img.src = image
  }, [cropArea, image, onCrop])

  const handleResetCrop = useCallback(() => {
    const cropHeight = imageSize.height * 0.8
    const cropWidth = cropHeight * A4_RATIO
    
    setCropArea({
      x: (imageSize.width - cropWidth) / 2,
      y: (imageSize.height - cropHeight) / 2,
      width: cropWidth,
      height: cropHeight,
    })
  }, [imageSize])

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center p-4">
      <div 
        ref={containerRef}
        className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] flex flex-col"
      >
        <div className="p-4 border-b flex items-center justify-between">
          <h2 className="text-lg font-semibold">裁切图片 (A4比例)</h2>
          <div className="text-sm text-gray-500">
            宽高比: 1:1.414 (A4纸)
          </div>
        </div>
        
        <div 
          className="flex-1 relative overflow-hidden bg-gray-100 m-4 rounded-lg"
          style={{ minHeight: '300px' }}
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
              onMouseDown={handleMouseDown}
              onTouchStart={handleTouchStart}
            >
              <img 
                src={image} 
                alt="裁切预览"
                className="w-full h-full object-contain"
                draggable={false}
              />
              
              <div 
                className="absolute border-2 border-white shadow-lg"
                style={{
                  left: cropArea.x * scale,
                  top: cropArea.y * scale,
                  width: cropArea.width * scale,
                  height: cropArea.height * scale,
                  boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.5)',
                }}
              >
                <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none">
                  {[...Array(9)].map((_, i) => (
                    <div key={i} className="border border-white border-opacity-30" />
                  ))}
                </div>
                
                <div 
                  className="absolute -top-1 -left-1 w-4 h-4 bg-white rounded-full cursor-nw-resize"
                  onMouseDown={(e) => handleResizeCrop(e, 'nw')}
                />
                <div 
                  className="absolute -top-1 -right-1 w-4 h-4 bg-white rounded-full cursor-ne-resize"
                  onMouseDown={(e) => handleResizeCrop(e, 'ne')}
                />
                <div 
                  className="absolute -bottom-1 -left-1 w-4 h-4 bg-white rounded-full cursor-sw-resize"
                  onMouseDown={(e) => handleResizeCrop(e, 'sw')}
                />
                <div 
                  className="absolute -bottom-1 -right-1 w-4 h-4 bg-white rounded-full cursor-se-resize"
                  onMouseDown={(e) => handleResizeCrop(e, 'se')}
                />
              </div>
            </div>
          </div>
        </div>
        
        <div className="p-4 border-t flex items-center justify-between gap-4 flex-wrap">
          <div className="text-sm text-gray-600">
            裁切区域: {Math.round(cropArea.width)} x {Math.round(cropArea.height)} 像素
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleResetCrop}
              className="px-4 py-2 text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              重置
            </button>
            <button
              onClick={onCancel}
              className="px-4 py-2 text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleCrop}
              className="px-4 py-2 text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
            >
              确认裁切
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
