'use client'

import { useCallback, useRef, useState } from 'react'
import ImageCropper from './ImageCropper'

interface ImageUploadProps {
  onImageSelect: (file: File) => void
  disabled?: boolean
}

export default function ImageUpload({ onImageSelect, disabled }: ImageUploadProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [showCropper, setShowCropper] = useState(false)
  const [originalImage, setOriginalImage] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback((file: File) => {
    const validTypes = [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'image/heic',
      'image/heif',
    ]
    
    const fileName = file.name.toLowerCase()
    const validExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.heic', '.heif']
    const hasValidExtension = validExtensions.some(ext => fileName.endsWith(ext))
    
    const isValidType = validTypes.includes(file.type) || 
                        file.type === '' ||
                        file.type.startsWith('image/')
    
    if (!isValidType && !hasValidExtension) {
      alert('请选择图片文件（支持 JPG、PNG、GIF、WebP、HEIC 格式）')
      return
    }

    setIsLoading(true)
    
    const reader = new FileReader()
    reader.onload = (e) => {
      const result = e.target?.result as string
      setOriginalImage(result)
      setPreview(result)
      setIsLoading(false)
      
      fetch(result)
        .then(res => res.blob())
        .then(blob => {
          const uploadedFile = new File([blob], file.name, { type: file.type || 'image/png' })
          onImageSelect(uploadedFile)
        })
    }
    reader.onerror = () => {
      alert('文件读取失败，请重试')
      setIsLoading(false)
    }
    reader.onabort = () => {
      alert('文件读取被中断，请重试')
      setIsLoading(false)
    }
    reader.readAsDataURL(file)
  }, [onImageSelect])

  const handleCropComplete = useCallback((croppedImage: string) => {
    setPreview(croppedImage)
    setShowCropper(false)
    
    fetch(croppedImage)
      .then(res => res.blob())
      .then(blob => {
        const file = new File([blob], 'cropped-image.png', { type: 'image/png' })
        onImageSelect(file)
      })
  }, [onImageSelect])

  const handleCropCancel = useCallback(() => {
    setShowCropper(false)
  }, [])

  const handleOpenCropper = useCallback(() => {
    if (originalImage) {
      setShowCropper(true)
    }
  }, [originalImage])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    
    const file = e.dataTransfer.files[0]
    if (file) {
      handleFile(file)
    }
  }, [handleFile])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }, [])

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      const file = files[0]
      handleFile(file)
    }
    
    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }, [handleFile])

  return (
    <>
      <div className="w-full">
        <div
          className={`
            relative border-2 border-dashed rounded-xl p-8 text-center
            transition-all duration-200 min-h-[200px] flex flex-col items-center justify-center
            ${isDragging 
              ? 'border-blue-500 bg-blue-50' 
              : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'
            }
            ${disabled || isLoading ? 'opacity-50 cursor-not-allowed' : ''}
          `}
          onDrop={disabled || isLoading ? undefined : handleDrop}
          onDragOver={disabled || isLoading ? undefined : handleDragOver}
          onDragLeave={disabled || isLoading ? undefined : handleDragLeave}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            onChange={handleChange}
            disabled={disabled || isLoading}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            style={{ zIndex: 10 }}
          />
          
          {isLoading ? (
            <div className="pointer-events-none">
              <div className="animate-spin w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-gray-600">正在加载图片...</p>
            </div>
          ) : preview ? (
            <div className="relative w-full h-full flex flex-col items-center justify-center pointer-events-none">
              <img 
                src={preview} 
                alt="预览" 
                className="max-h-[180px] mx-auto object-contain rounded-lg"
              />
              <p className="mt-2 text-sm text-gray-500">点击更换图片</p>
            </div>
          ) : (
            <div className="pointer-events-none">
              <svg 
                className="w-12 h-12 text-gray-400 mb-4 mx-auto" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth={2} 
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" 
                />
              </svg>
              <p className="text-gray-600 mb-2">点击或拖拽上传图片</p>
              <p className="text-sm text-gray-400">支持 JPG、PNG、GIF、WebP、HEIC 等图片格式</p>
            </div>
          )}
        </div>
        
        {preview && !isLoading && (
          <button
            onClick={handleOpenCropper}
            disabled={disabled}
            className="w-full mt-3 py-2 px-4 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            裁切图片 / 移除背景
          </button>
        )}
      </div>

      {showCropper && originalImage && (
        <ImageCropper
          image={originalImage}
          onCrop={handleCropComplete}
          onCancel={handleCropCancel}
        />
      )}
    </>
  )
}
