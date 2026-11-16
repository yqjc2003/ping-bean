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
  const [cropArea, setCropArea] = useState({ x: 0, y: 0, width: 100, height: 100 })
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 })
  const [scale, setScale] = useState(1)
  const [rotation, setRotation] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })

  const fitToContainer = useCallback((imgW: number, imgH: number) => {
    if (!containerRef.current) return
    const containerWidth = Math.max(containerRef.current.clientWidth - 24, 1)
    const containerHeight = Math.max(containerRef.current.clientHeight - 24, 1)

    const imgRatio = imgW / imgH
    let displayWidth, displayHeight

    if (imgRatio > containerWidth / containerHeight) {
      displayWidth = containerWidth
      displayHeight = containerWidth / imgRatio
    } else {
      displayHeight = containerHeight
      displayWidth = containerHeight * imgRatio
    }

    setScale(displayWidth / imgW)

    const cropHeight = Math.min(imgH, imgW / A4_RATIO) * 0.8
    const cropWidth = cropHeight * A4_RATIO

    setCropArea({
      x: (imgW - cropWidth) / 2,
      y: (imgH - cropHeight) / 2,
      width: cropWidth,
      height: cropHeight,
    })
  }, [])

  useEffect(() => {
    if (!imageSize.width) return
    fitToContainer(imageSize.width, imageSize.height)
  }, [imageSize, fitToContainer])

  useEffect(() => {
    const img = new Image()
    img.onload = () => {
      setImageSize({ width: img.width, height: img.height })
    }
    img.src = image
  }, [image])

  useEffect(() => {
    if (!containerRef.current) return

    const handleResize = () => {
      if (imageSize.width && imageSize.height) {
        fitToContainer(imageSize.width, imageSize.height)
      }
    }

    let resizeObserver: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(handleResize)
      resizeObserver.observe(containerRef.current)
    } else {
      window.addEventListener('resize', handleResize)
    }

    return () => {
      if (resizeObserver) {
        resizeObserver.disconnect()
      } else {
        window.removeEventListener('resize', handleResize)
      }
    }
  }, [fitToContainer, imageSize])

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

  const handleCrop = useCallback(() => {
    const currentImage = image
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
  }, [cropArea, image, rotation, onCrop])

  const handleResetCrop = useCallback(() => {
    const cropHeight = Math.min(imageSize.height, imageSize.width / A4_RATIO) * 0.8
    const cropWidth = cropHeight * A4_RATIO
    
    setCropArea({
      x: (imageSize.width - cropWidth) / 2,
      y: (imageSize.height - cropHeight) / 2,
      width: cropWidth,
      height: cropHeight,
    })
    setRotation(0)
  }, [imageSize])

  const handleRotateLeft = useCallback(() => {
    setRotation(prev => prev - 90)
  }, [])

  const handleRotateRight = useCallback(() => {
    setRotation(prev => prev + 90)
  }, [])

  const displayImage = image

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center p-4">
      <div 
        className="bg-white rounded-lg shadow-xl max-w-5xl w-full max-h-[90vh] flex flex-col"
      >
        <div className="p-4 border-b flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-lg font-semibold">裁切图片 (A4比例)</h2>
          <div className="flex items-center gap-4 text-sm">
            <span className="text-gray-500">宽高比: 1:1.414</span>
          </div>
        </div>
        
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          <div 
            ref={containerRef}
            className="flex-1 relative overflow-hidden bg-gray-100 m-4 rounded-lg h-[45vh] min-h-[260px] lg:h-auto lg:min-h-[300px]"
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
          
          <div className="w-full lg:w-64 p-4 border-t lg:border-t-0 lg:border-l bg-gray-50 overflow-y-auto shrink-0">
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
