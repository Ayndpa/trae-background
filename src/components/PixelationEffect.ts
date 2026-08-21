import { Color, Uniform, Vector2 } from 'three'
import type { WebGLRenderer, WebGLRenderTarget } from 'three'
import { BlendFunction, Effect } from 'postprocessing'
import { pixelationFragmentShader } from './shaders'

export type RGB = [number, number, number]

export interface PixelationEffectOptions {
  pixelSize?: number
  pixelGap?: number
  threshold?: number
  greenRatio?: number
  colorNoise?: number
  bgColor?: RGB
  greenColor?: RGB
  resolution?: Vector2
  blendFunction?: BlendFunction
  mousePosition?: Vector2
  mouseRadius?: number
  mouseStrength?: number
  color1?: RGB
  color2?: RGB
}

let lastInputTextureUpdate = 0

export class PixelationEffect extends Effect {
  currentTime = 0
  frameCounter = 0

  constructor({
    pixelSize = 10,
    pixelGap = 2,
    threshold = 0.65,
    greenRatio = 0.35,
    colorNoise = 0.7,
    bgColor = [0, 0, 0],
    greenColor = [0.196, 0.941, 0.549],
    resolution = new Vector2(window.innerWidth, window.innerHeight),
    blendFunction = BlendFunction.NORMAL,
    mousePosition = new Vector2(0.5, 0.5),
    mouseRadius = 0.1,
    mouseStrength = 1,
    color1 = [0.196, 0.941, 0.549],
    color2 = [1, 1, 1],
  }: PixelationEffectOptions = {}) {
    const uniforms = new Map<string, Uniform>([
      ['inputTexture', new Uniform(null)],
      ['resolution', new Uniform(resolution)],
      ['pixelSize', new Uniform(pixelSize)],
      ['pixelGap', new Uniform(pixelGap)],
      ['threshold', new Uniform(threshold)],
      ['greenRatio', new Uniform(greenRatio)],
      ['colorNoise', new Uniform(colorNoise)],
      ['bgColor', new Uniform(bgColor)],
      ['greenColor', new Uniform(greenColor)],
      ['uTime', new Uniform(0)],
      ['uMouse', new Uniform(mousePosition)],
      ['uMouseRadius', new Uniform(mouseRadius)],
      ['uMouseStrength', new Uniform(mouseStrength)],
      ['uColor1', new Uniform(new Color(...color1))],
      ['uColor2', new Uniform(new Color(...color2))],
    ])

    super('PixelationEffect', pixelationFragmentShader, {
      blendFunction,
      uniforms,
    })
  }

  update(_renderer: WebGLRenderer, inputBuffer: WebGLRenderTarget, deltaTime: number): void {
    const now = Date.now()

    this.frameCounter++
    if (this.frameCounter % 2 === 0) {
      this.currentTime += deltaTime
      const uTime = this.uniforms.get('uTime')
      if (uTime) uTime.value = this.currentTime
    }

    if (now - lastInputTextureUpdate > 200) {
      const inputTexture = this.uniforms.get('inputTexture')
      if (inputTexture) inputTexture.value = inputBuffer.texture
      lastInputTextureUpdate = now
    }
  }

  setMousePosition(x: number, y: number): void {
    const uMouse = this.uniforms.get('uMouse')
    if (uMouse) (uMouse.value as Vector2).set(x, y)
  }

  setMouseParams(radius: number, strength: number): void {
    const uMouseRadius = this.uniforms.get('uMouseRadius')
    const uMouseStrength = this.uniforms.get('uMouseStrength')
    if (uMouseRadius) uMouseRadius.value = radius
    if (uMouseStrength) uMouseStrength.value = strength
  }

  setColors(color1: RGB, color2: RGB): void {
    const uColor1 = this.uniforms.get('uColor1')
    const uColor2 = this.uniforms.get('uColor2')
    if (uColor1) uColor1.value = new Color(...color1)
    if (uColor2) uColor2.value = new Color(...color2)
  }

  setResolution(width: number, height: number): void {
    const resolution = this.uniforms.get('resolution')
    if (resolution) (resolution.value as Vector2).set(width, height)
  }
}
