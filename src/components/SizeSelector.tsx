'use client'

import { BeanSize, PRESET_BEAN_SIZES } from '@/lib/types'

interface SizeSelectorProps {
  selectedSize: number
  onSizeChange: (size: number) => void
  customSize: number
  onCustomSizeChange: (size: number) => void
  disabled?: boolean
}

export default function SizeSelector({
  selectedSize,
  onSizeChange,
  customSize,
  onCustomSizeChange,
  disabled,
}: SizeSelectorProps) {
  const isCustomSelected = !PRESET_BEAN_SIZES.some(s => s.size === selectedSize)

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          拼豆尺寸
        </label>
        <div className="flex flex-wrap gap-2">
          {PRESET_BEAN_SIZES.map((size) => (
            <button
              key={size.id}
              onClick={() => onSizeChange(size.size)}
              disabled={disabled}
              className={`
                px-4 py-2 rounded-lg font-medium transition-all duration-200
                ${selectedSize === size.size
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }
                ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
              `}
            >
              {size.name}
            </button>
          ))}
          <button
            onClick={() => onSizeChange(customSize)}
            disabled={disabled}
            className={`
              px-4 py-2 rounded-lg font-medium transition-all duration-200
              ${isCustomSelected
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }
              ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
            `}
          >
            自定义
          </button>
        </div>
      </div>

      {isCustomSelected && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            自定义尺寸 (mm)
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="1"
              max="20"
              step="0.1"
              value={customSize}
              onChange={(e) => {
                const value = parseFloat(e.target.value)
                if (!isNaN(value) && value > 0) {
                  onCustomSizeChange(value)
                  onSizeChange(value)
                }
              }}
              disabled={disabled}
              className="input-field w-32"
              placeholder="输入尺寸"
            />
            <span className="text-gray-500">mm</span>
          </div>
        </div>
      )}

      <div className="bg-blue-50 rounded-lg p-4">
        <p className="text-sm text-blue-800">
          <span className="font-medium">当前选择：</span>
          {selectedSize}mm 拼豆
        </p>
      </div>
    </div>
  )
}
