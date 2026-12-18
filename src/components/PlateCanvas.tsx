// Draws a plate on a <canvas> at the screen's real pixel density.
//
// Colour accuracy matters more than usual here: if the browser scaled or smoothed the
// plate, the edges of the dots would blend into in-between colours that could give
// away the number. So the canvas's backing store is sized to whole device pixels, its
// CSS size is set to match exactly, and every dot is filled on whole-pixel boundaries.
// Each dot's cell is the same whole number of device pixels (plateLayout), so every dot
// and every black gap between dots is the same size at any plate size.

import { useEffect, useRef } from 'react'
import { GRID_COLS, GRID_ROWS, type Plate, plateLayout } from '../engine/plate'

interface Props {
  plate: Plate | null
  /** Largest width to draw at, in CSS pixels. */
  maxWidth?: number
  label: string
}

export function PlateCanvas({ plate, maxWidth = 800, label }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return

    const draw = () => {
      const dpr = window.devicePixelRatio || 1
      const cssWidth = Math.min(wrap.clientWidth, maxWidth)
      const { pitch, gap, width, height } = plateLayout(Math.floor(cssWidth * dpr))
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
      canvas.style.width = `${width / dpr}px`
      canvas.style.height = `${height / dpr}px`

      const ctx = canvas.getContext('2d', { alpha: false })
      if (!ctx) return
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.fillStyle = '#000'
      ctx.fillRect(0, 0, width, height)
      if (!plate) return

      // Each dot fills its cell except a black gap on the right and bottom.
      const dot = pitch - gap
      for (let y = 0; y < GRID_ROWS; y++) {
        for (let x = 0; x < GRID_COLS; x++) {
          const i = (y * GRID_COLS + x) * 3
          ctx.fillStyle = `rgb(${plate.dots[i]},${plate.dots[i + 1]},${plate.dots[i + 2]})`
          ctx.fillRect(x * pitch, y * pitch, dot, dot)
        }
      }
    }

    draw()
    const observer = new ResizeObserver(draw)
    observer.observe(wrap)
    // Browser zoom changes devicePixelRatio, which a ResizeObserver may not report.
    window.addEventListener('resize', draw)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', draw)
    }
  }, [plate, maxWidth])

  return (
    <div ref={wrapRef} className="plate-wrap">
      <canvas ref={canvasRef} className="plate" role="img" aria-label={label} />
    </div>
  )
}
