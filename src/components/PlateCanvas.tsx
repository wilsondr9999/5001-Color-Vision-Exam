// Draws a plate on a <canvas> at the screen's real pixel density.
//
// Colour accuracy matters more than usual here: if the browser scaled or smoothed the
// plate, the edges of the dots would blend into in-between colours that could give
// away the number. So the canvas's backing store is sized to whole device pixels, its
// CSS size is set to match exactly, and every dot is filled on whole-pixel boundaries.

import { useEffect, useRef } from 'react'
import { GRID_COLS, GRID_ROWS, PLATE_HEIGHT, PLATE_WIDTH, type Plate, dotRect } from '../engine/plate'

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
      const width = Math.max(PLATE_WIDTH / 4, Math.floor(cssWidth * dpr))
      const height = Math.round((width * PLATE_HEIGHT) / PLATE_WIDTH)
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

      const scale = width / PLATE_WIDTH
      const px = (v: number) => Math.round(v * scale)
      for (let y = 0; y < GRID_ROWS; y++) {
        for (let x = 0; x < GRID_COLS; x++) {
          const i = (y * GRID_COLS + x) * 3
          const r = dotRect(x, y)
          const x0 = px(r.x)
          const y0 = px(r.y)
          ctx.fillStyle = `rgb(${plate.dots[i]},${plate.dots[i + 1]},${plate.dots[i + 2]})`
          ctx.fillRect(x0, y0, px(r.x + r.w) - x0, px(r.y + r.h) - y0)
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
