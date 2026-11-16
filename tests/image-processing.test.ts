import { test } from 'node:test'
import assert from 'node:assert/strict'
import { removeBackgroundSimple } from '../src/lib/backgroundRemover'
import { processImageForBean, calculatePrintDimensions } from '../src/lib/imageProcessor'

class TestImageData {
  data: Uint8ClampedArray
  width: number
  height: number
  constructor(data: Uint8ClampedArray, width: number, height: number) {
    this.data = data; this.width = width; this.height = height
  }
}
globalThis.ImageData = TestImageData as unknown as typeof ImageData

function image(width: number, height: number, pixels: number[]): ImageData {
  return new ImageData(new Uint8ClampedArray(pixels), width, height)
}

test('flood fill removes only connected background and preserves input', async () => {
  const white = [255, 255, 255, 255], black = [0, 0, 0, 255]
  const input = image(5, 5, Array.from({ length: 25 }, (_, i) => {
    const x = i % 5, y = Math.floor(i / 5)
    return (x === 0 || x === 4 || y === 0 || y === 4 || (x === 2 && y === 2)) ? white : black
  }).flat())
  const result = await removeBackgroundSimple(input, { tolerance: 0 })
  assert.equal(result.data[3], 0)
  assert.equal(result.data[(2 * 5 + 2) * 4 + 3], 255)
  assert.equal(input.data[3], 255)
})

test('transparent border permits flood fill of adjacent background', async () => {
  const input = image(3, 1, [0, 0, 0, 0, 255, 255, 255, 255, 0, 0, 0, 255])
  const result = await removeBackgroundSimple(input, { backgroundColor: { r: 255, g: 255, b: 255 }, tolerance: 0 })
  assert.equal(result.data[7], 0)
  assert.equal(result.data[11], 255)
})

function mockCanvas(pixel: number[]) {
  let width = 0, height = 0
  const context = {
    drawImage() {},
    getImageData() { return image(width, height, Array.from({ length: width * height }, () => pixel).flat()) },
    createImageData(w: number, h: number) { return image(w, h, new Array(w * h * 4).fill(0)) },
  }
  globalThis.document = { createElement: () => ({ get width() { return width }, set width(v) { width = v }, get height() { return height }, set height(v) { height = v }, getContext: () => context }) } as unknown as Document
}
const options = { beanSize: 2.6, colorCount: 24, maxGridWidth: 50, maxGridHeight: 50 }

test('extreme aspect ratios respect grid limits and do not invent gray colors', () => {
  mockCanvas([100, 100, 100, 255])
  const result = processImageForBean({ width: 10000, height: 1 } as HTMLImageElement, options)
  assert.equal(result.gridWidth, 50)
  assert.equal(result.gridHeight, 1)
  assert.deepEqual(result.colorPalette.map(c => c.color), ['#606060'])
  assert.equal(result.colorPalette[0].count, 50)
})

test('transparent image and invalid options are handled safely', () => {
  mockCanvas([0, 0, 0, 0])
  const source = { width: 1, height: 1 } as HTMLImageElement
  assert.deepEqual(processImageForBean(source, options).colorPalette, [])
  assert.throws(() => processImageForBean(source, { ...options, colorCount: 0 }), /无效/)
  assert.throws(() => processImageForBean(source, { ...options, maxGridWidth: NaN }), /无效/)
})

test('print dimensions reflect grid and bead size', () => {
  assert.deepEqual(calculatePrintDimensions(10, 20, 2.5), { widthMm: 25, heightMm: 50 })
})
