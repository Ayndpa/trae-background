import { useEffect, useRef, useState } from 'react'
import { Color, Vector2 } from 'three'
import type { ShaderMaterial } from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { fluidFragmentShader, fluidVertexShader } from './shaders'
import type { RGB } from './PixelationEffect'

export interface FluidShaderProps {
  speed?: number
  density?: number
  strength?: number
  frequency?: number
  color1?: RGB
  color2?: RGB
  mouseRadius?: number
  mouseStrength?: number
  mouseEase?: number
}

export function FluidShader({
  speed = 0.15,
  density = 0.56,
  strength = 4.3,
  frequency = 8,
  color1 = [0.196, 0.941, 0.549],
  color2 = [1, 1, 1],
  mouseRadius = 0.3,
  mouseStrength = 1.3,
  mouseEase = 0.08,
}: FluidShaderProps) {
  const materialRef = useRef<ShaderMaterial>(null)
  const { size, viewport } = useThree()
  const [mouseTarget, setMouseTarget] = useState(() => new Vector2(0.5, 0.5))
  const smoothedMouse = useRef(new Vector2(0.5, 0.5))

  const [uniforms] = useState(() => ({
    uTime: { value: 0 },
    uResolution: { value: new Vector2(size.width, size.height) },
    uSpeed: { value: speed },
    uDensity: { value: density },
    uStrength: { value: strength },
    uFrequency: { value: frequency },
    uColor1: { value: new Color(...color1) },
    uColor2: { value: new Color(...color2) },
    uMouse: { value: new Vector2(0.5, 0.5) },
    uMouseRadius: { value: mouseRadius },
    uMouseStrength: { value: mouseStrength },
  }))

  useEffect(() => {
    const material = materialRef.current
    if (!material) return
    material.uniforms.uSpeed.value = speed
    material.uniforms.uDensity.value = density
    material.uniforms.uStrength.value = strength
    material.uniforms.uFrequency.value = frequency
    material.uniforms.uColor1.value = new Color(...color1)
    material.uniforms.uColor2.value = new Color(...color2)
    material.uniforms.uMouseRadius.value = mouseRadius
    material.uniforms.uMouseStrength.value = mouseStrength
  }, [speed, density, strength, frequency, color1, color2, mouseRadius, mouseStrength])

  useEffect(() => {
    const onMouseMove = (event: MouseEvent) => {
      const x = event.clientX / window.innerWidth
      const y = 1 - event.clientY / window.innerHeight
      setMouseTarget(new Vector2(x, y))
    }
    window.addEventListener('mousemove', onMouseMove)
    return () => window.removeEventListener('mousemove', onMouseMove)
  }, [])

  useFrame(({ clock }) => {
    const material = materialRef.current
    if (!material) return
    material.uniforms.uResolution.value.set(size.width, size.height)
    material.uniforms.uTime.value = clock.elapsedTime
    const dx = mouseTarget.x - smoothedMouse.current.x
    const dy = mouseTarget.y - smoothedMouse.current.y
    smoothedMouse.current.x += dx * mouseEase
    smoothedMouse.current.y += dy * mouseEase
    ;(material.uniforms.uMouse.value as Vector2).copy(smoothedMouse.current)
  })

  return (
    <mesh
      position={[0, 0, 0]}
      scale={[viewport.width, viewport.height, 1]}
      frustumCulled={false}
    >
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={materialRef}
        args={[
          {
            vertexShader: fluidVertexShader,
            fragmentShader: fluidFragmentShader,
            uniforms,
          },
        ]}
      />
    </mesh>
  )
}
