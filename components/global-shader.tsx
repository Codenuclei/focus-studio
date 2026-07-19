'use client'

import dynamic from 'next/dynamic'
import { useTheme } from '@/components/theme-provider'

// Dynamically import shader components to prevent SSR window reference errors in Next.js
const Shader = dynamic(() => import('shaders/react').then(mod => mod.Shader), { ssr: false })
const Swirl = dynamic(() => import('shaders/react').then(mod => mod.Swirl), { ssr: false })
const ChromaFlow = dynamic(() => import('shaders/react').then(mod => mod.ChromaFlow), { ssr: false })
const FlutedGlass = dynamic(() => import('shaders/react').then(mod => mod.FlutedGlass), { ssr: false })
const Dither = dynamic(() => import('shaders/react').then(mod => mod.Dither), { ssr: false })

export default function GlobalShader() {
  const { accentColor, darkMode } = useTheme()
  const activeColor = accentColor || '#f26522'

  return (
    <Shader className="w-full h-full">
      <Swirl colorA={darkMode ? "#0f0f14" : "#ffffff"} colorB={darkMode ? "#1a1a24" : "#f0f0f0"} detail={1.7} />
      <ChromaFlow
        baseColor={darkMode ? "#0f0f14" : "#ffffff"}
        downColor={activeColor}
        leftColor={activeColor}
        rightColor={activeColor}
        upColor={activeColor}
        momentum={13}
        radius={3.5}
      />
      <FlutedGlass
        aberration={0.61}
        angle={31}
        frequency={8}
        highlight={darkMode ? 0.05 : 0.12}
        highlightSoftness={0}
        lightAngle={-90}
        refraction={4}
        shape="rounded"
        softness={1}
        speed={0.15}
      />
      <Dither
        pattern="blueNoise"
        pixelSize={1}
        colorMode="source"
        opacity={0.03}
      />
    </Shader>
  )
}
