import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { BrightnessContrast, EffectComposer } from '@react-three/postprocessing'
import { BlendFunction } from 'postprocessing'
import { Vector2 } from 'three'
import { FluidShader } from './FluidShader'
import { PixelationEffect } from './PixelationEffect'
import type { RGB } from './PixelationEffect'

const FLUID_PARAMS = {
  speed: 0.18,
  density: 0.5,
  strength: 1.8,
  frequency: 4,
  color1: [0.196, 0.941, 0.549] as RGB,
  color2: [1, 1, 1] as RGB,
  mouseRadius: 0.3,
  mouseStrength: 1.3,
  mouseEase: 0.08,
  opacity: 0.4,
}

const PIXELATION_PARAMS = {
  pixelSize: 5,
  pixelGap: 2,
  threshold: 0.87,
  greenRatio: 0.49,
  colorNoise: 0.5,
  bgColor: [0, 0, 0] as RGB,
}

interface PixelationEffectPrimitiveProps {
  pixelSize: number
  pixelGap: number
  threshold: number
  greenRatio: number
  colorNoise: number
  bgColor: RGB
  greenColor: RGB
  mouseRadius: number
  mouseStrength: number
  color1: RGB
  color2: RGB
}

function PixelationEffectPrimitive({
  pixelSize,
  pixelGap,
  threshold,
  greenRatio,
  colorNoise,
  bgColor,
  greenColor,
  mouseRadius,
  mouseStrength,
  color1,
  color2,
}: PixelationEffectPrimitiveProps) {
  const { size } = useThree()

  const [effect] = useState(
    () =>
      new PixelationEffect({
        pixelSize,
        pixelGap,
        threshold,
        greenRatio,
        colorNoise,
        bgColor,
        greenColor,
        resolution: new Vector2(size.width, size.height),
        blendFunction: BlendFunction.NORMAL,
        mousePosition: new Vector2(0.5, 0.5),
        mouseRadius,
        mouseStrength,
        color1,
        color2,
      }),
  )

  useEffect(() => {
    const onMouseMove = (event: MouseEvent) => {
      const x = event.clientX / window.innerWidth
      const y = 1 - event.clientY / window.innerHeight
      effect.setMousePosition(x, y)
    }
    window.addEventListener('mousemove', onMouseMove)
    return () => window.removeEventListener('mousemove', onMouseMove)
  }, [effect])

  const lastResizeCheck = useRef(0)
  useFrame(() => {
    const now = Date.now()
    if (now - lastResizeCheck.current > 200) {
      effect.setResolution(size.width, size.height)
      lastResizeCheck.current = now
    }
  })

  useEffect(() => {
    const numericUniforms: Array<[string, number]> = [
      ['pixelSize', pixelSize],
      ['pixelGap', pixelGap],
      ['threshold', threshold],
      ['greenRatio', greenRatio],
      ['colorNoise', colorNoise],
    ]
    for (const [name, value] of numericUniforms) {
      const uniform = effect.uniforms.get(name)
      if (uniform) uniform.value = value
    }
    const bg = effect.uniforms.get('bgColor')
    if (bg) bg.value = bgColor
    const green = effect.uniforms.get('greenColor')
    if (green) green.value = greenColor
    effect.setMouseParams(mouseRadius, mouseStrength)
    effect.setColors(color1, color2)
  }, [
    effect,
    pixelSize,
    pixelGap,
    threshold,
    greenRatio,
    colorNoise,
    bgColor,
    greenColor,
    mouseRadius,
    mouseStrength,
    color1,
    color2,
  ])

  return <primitive object={effect} dispose={null} />
}

function supportsWebGL2(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return canvas.getContext('webgl2') !== null
  } catch {
    return false
  }
}

export interface FluidBackgroundProps {
  style?: CSSProperties
}

export function FluidBackground({ style }: FluidBackgroundProps) {
  const [webgl2Supported] = useState(supportsWebGL2)

  if (!webgl2Supported) return null

  const overlayAlpha = 1 - FLUID_PARAMS.opacity

  return (
    <div style={style}>
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          background: `linear-gradient(to bottom, rgba(12, 12, 12, 1) 0%, rgba(12, 12, 12, ${overlayAlpha}) 30%, rgba(12, 12, 12, ${overlayAlpha}) 60%, rgba(12, 12, 12, 1) 100%)`,
          zIndex: 1,
          pointerEvents: 'none',
        }}
      />
      <Canvas
        style={{
          width: '100%',
          height: '100%',
          background: 'black',
          position: 'absolute',
          top: 0,
          left: 0,
          zIndex: 0,
        }}
        dpr={[0.8, 1.2]}
        performance={{ min: 0.4 }}
        resize={{ scroll: false }}
        gl={{
          antialias: false,
          powerPreference: 'high-performance',
          depth: false,
          stencil: false,
        }}
      >
        <FluidShader
          speed={FLUID_PARAMS.speed}
          density={FLUID_PARAMS.density}
          strength={FLUID_PARAMS.strength}
          frequency={FLUID_PARAMS.frequency}
          color1={FLUID_PARAMS.color1}
          color2={FLUID_PARAMS.color2}
          mouseRadius={FLUID_PARAMS.mouseRadius}
          mouseStrength={FLUID_PARAMS.mouseStrength}
          mouseEase={FLUID_PARAMS.mouseEase}
        />
        <EffectComposer multisampling={0}>
          <BrightnessContrast brightness={-0.2} />
          <PixelationEffectPrimitive
            pixelSize={PIXELATION_PARAMS.pixelSize}
            pixelGap={PIXELATION_PARAMS.pixelGap}
            threshold={PIXELATION_PARAMS.threshold}
            greenRatio={PIXELATION_PARAMS.greenRatio}
            colorNoise={PIXELATION_PARAMS.colorNoise}
            bgColor={PIXELATION_PARAMS.bgColor}
            greenColor={FLUID_PARAMS.color1}
            mouseRadius={FLUID_PARAMS.mouseRadius}
            mouseStrength={FLUID_PARAMS.mouseStrength}
            color1={FLUID_PARAMS.color1}
            color2={FLUID_PARAMS.color2}
          />
        </EffectComposer>
      </Canvas>
    </div>
  )
}
