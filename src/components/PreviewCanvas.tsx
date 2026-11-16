'use client'

import { useRef, useState, useEffect, useCallback } from 'react'
import { ColorInfo } from '@/lib/types'

interface PreviewCanvasProps {
  canvas: HTMLCanvasElement | null
  gridWidth: number
  gridHeight: number
  colorPalette: ColorInfo[]
  beanSize: number
  showGrid: boolean
  onShowGridChange: (show: boolean) => void
}

export default function PreviewCanvas({
  canvas,
  gridWidth,
  gridHeight,
  colorPalette,
  beanSize,
  showGrid,
  onShowGridChange,
}: PreviewCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  const [isDragging, setIsDragging] = useState(false)
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const lastTouchDistanceRef = useRef<number | null>(null)
  const lastTouchCenterRef = useRef<{ x: number; y: number } | null>(null)

  const handleWheel = useCallback((e: WheelEvent) => {
    e.preventDefault()
    const delta = e.deltaY > 0 ? -0.1 : 0.1
    setScale(prev => Math.min(Math.max(0.1, prev + delta), 5))
  }, [])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    container.addEventListener('wheel', handleWheel, { passive: false })
    return () => container.removeEventListener('wheel', handleWheel)
  }, [handleWheel])

  useEffect(() => {
    if (!canvas || !containerRef.current) return

    const fitToContainer = () => {
      const container = containerRef.current
      if (!container) return
      const containerWidth = Math.max(container.clientWidth, 320)
      const containerHeight = Math.max(container.clientHeight, 320)
      
      const scaleX = (containerWidth - 40) / canvas.width
      const scaleY = (containerHeight - 40) / canvas.height
      const initialScale = Math.min(scaleX, scaleY, 1)
      const safeScale = initialScale > 0 ? initialScale : 1
      
      setScale(safeScale)
      setPosition({ x: 0, y: 0 })
    }

    fitToContainer()

    let resizeObserver: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        fitToContainer()
      })
      resizeObserver.observe(containerRef.current)
    } else {
      window.addEventListener('resize', fitToContainer)
    }

    return () => {
      if (resizeObserver) {
        resizeObserver.disconnect()
      } else {
        window.removeEventListener('resize', fitToContainer)
      }
    }
  }, [canvas])

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    setIsDragging(true)
    setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y })
  }, [position])

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging) return
    setPosition({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    })
  }, [isDragging, dragStart])

  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
  }, [])

  const getTouchDistance = (touches: React.TouchList): number => {
    if (touches.length < 2) return 0
    const dx = touches[0].clientX - touches[1].clientX
    const dy = touches[0].clientY - touches[1].clientY
    return Math.sqrt(dx * dx + dy * dy)
  }

  const getTouchCenter = (touches: React.TouchList): { x: number; y: number } => {
    if (touches.length < 2) {
      return { x: touches[0].clientX, y: touches[0].clientY }
    }
    return {
      x: (touches[0].clientX + touches[1].clientX) / 2,
      y: (touches[0].clientY + touches[1].clientY) / 2,
    }
  }

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      setIsDragging(true)
      setDragStart({
        x: e.touches[0].clientX - position.x,
        y: e.touches[0].clientY - position.y,
      })
    } else if (e.touches.length === 2) {
      setIsDragging(false)
      lastTouchDistanceRef.current = getTouchDistance(e.touches)
      lastTouchCenterRef.current = getTouchCenter(e.touches)
    }
  }, [position])

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    e.preventDefault()
    
    if (e.touches.length === 1 && isDragging) {
      setPosition({
        x: e.touches[0].clientX - dragStart.x,
        y: e.touches[0].clientY - dragStart.y,
      })
    } else if (e.touches.length === 2 && lastTouchDistanceRef.current !== null) {
      const newDistance = getTouchDistance(e.touches)
      const scaleDelta = newDistance / lastTouchDistanceRef.current
      
      setScale(prev => Math.min(Math.max(0.1, prev * scaleDelta), 5))
      lastTouchDistanceRef.current = newDistance
    }
  }, [isDragging, dragStart])

  const handleTouchEnd = useCallback(() => {
    setIsDragging(false)
    lastTouchDistanceRef.current = null
    lastTouchCenterRef.current = null
  }, [])

  const handleZoomIn = useCallback(() => setScale(prev => Math.min(prev + 0.2, 5)), [])
  const handleZoomOut = useCallback(() => setScale(prev => Math.max(prev - 0.2, 0.1)), [])
  const handleReset = useCallback(() => {
    setScale(1)
    setPosition({ x: 0, y: 0 })
  }, [])

  if (!canvas) {
    return (
      <div className="preview-empty">
        <div className="bead-art" aria-hidden="true">
          {Array.from({ length: 16 }, (_, dot) => <span key={dot} />)}
        </div>
        <p className="empty-title">准备好拼出你的灵感了吗？</p>
        <p className="empty-description">上传图片，调整参数，再生成专属拼豆底图</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <button
            onClick={handleZoomOut}
            className="btn-secondary px-3 py-2 min-w-[40px]"
            title="缩小"
            aria-label="缩小"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
            </svg>
          </button>
          <span className="text-sm text-gray-600 min-w-[60px] text-center select-none">
            {Math.round(scale * 100)}%
          </span>
          <button
            onClick={handleZoomIn}
            className="btn-secondary px-3 py-2 min-w-[40px]"
            title="放大"
            aria-label="放大"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </button>
          <button
            onClick={handleReset}
            className="btn-secondary px-3 py-2 text-sm"
          >
            重置
          </button>
        </div>
        
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showGrid}
            onChange={(e) => onShowGridChange(e.target.checked)}
            className="w-5 h-5 text-blue-600 rounded"
          />
          <span className="text-sm text-gray-700">显示网格</span>
        </label>
      </div>

      <div
        ref={containerRef}
        className="preview-workspace flex-1 overflow-hidden rounded-lg relative touch-none select-none min-h-[300px]"
        style={{ touchAction: 'none' }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="absolute pointer-events-none"
          style={{
            transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
            transformOrigin: 'center center',
            left: '50%',
            top: '50%',
            marginLeft: -canvas.width / 2,
            marginTop: -canvas.height / 2,
          }}
        >
          <img
            src={canvas.toDataURL()}
            alt="底图预览"
            className="max-w-none"
            draggable={false}
          />
        </div>
      </div>

      <div className="mt-4 p-4 bg-gray-50 rounded-lg">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          <div>
            <span className="text-gray-500">网格尺寸</span>
            <p className="font-medium">{gridWidth} × {gridHeight} 格</p>
          </div>
          <div>
            <span className="text-gray-500">豆子大小</span>
            <p className="font-medium">{beanSize}mm</p>
          </div>
          <div>
            <span className="text-gray-500">实际尺寸</span>
            <p className="font-medium">
              {(gridWidth * beanSize).toFixed(1)} × {(gridHeight * beanSize).toFixed(1)} mm
            </p>
          </div>
          <div>
            <span className="text-gray-500">颜色数量</span>
            <p className="font-medium">{colorPalette.length} 种</p>
          </div>
        </div>
      </div>

      {colorPalette.length > 0 && (
        <div className="mt-4">
          <h4 className="text-sm font-medium text-gray-700 mb-2">颜色统计</h4>
          <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
            {colorPalette.slice(0, 20).map((color, index) => (
              <div
                key={index}
                className="flex items-center gap-1 bg-gray-100 rounded px-2 py-1"
                title={`${color.color} - ${color.count}格 (${color.percentage.toFixed(1)}%)`}
              >
                <div
                  className="w-4 h-4 rounded border border-gray-300 flex-shrink-0"
                  style={{ backgroundColor: color.color }}
                />
                <span className="text-xs text-gray-600">
                  {color.percentage.toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
