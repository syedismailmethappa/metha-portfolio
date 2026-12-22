import { useState } from 'react'

function detectWebGL() {
  if (typeof document === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

export default function useWebGL() {
  const [supported] = useState(detectWebGL)
  return supported
}
