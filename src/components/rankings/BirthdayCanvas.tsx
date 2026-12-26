import { useEffect, useRef } from 'react'

const COLORS = [
  { light: '#93c5fd', base: '#3b82f6', dark: '#1d4ed8' },
  { light: '#fdba74', base: '#f97316', dark: '#c2410c' },
  { light: '#f9a8d4', base: '#ec4899', dark: '#be185d' },
  { light: '#fde68a', base: '#facc15', dark: '#ca8a04' },
  { light: '#86efac', base: '#22c55e', dark: '#15803d' },
  { light: '#c4b5fd', base: '#8b5cf6', dark: '#6d28d9' },
]

type Balloon = {
  x: number
  y: number
  size: number
  speed: number
  phase: number
  sway: number
  swaySpeed: number
  color: (typeof COLORS)[number]
}

const FIREWORK_COLORS = ['#2563eb', '#f97316', '#ec4899', '#eab308', '#16a34a', '#8b5cf6', '#0891b2']

type Rocket = {
  startX: number
  startY: number
  targetX: number
  targetY: number
  x: number
  y: number
  age: number
  duration: number
  color: string
}

type Spark = {
  x: number
  y: number
  vx: number
  vy: number
  age: number
  life: number
  size: number
  color: string
}

function random(min: number, max: number) {
  return min + Math.random() * (max - min)
}

/** Decorative canvas drawing fireworks behind continuously rising balloons. */
export function BirthdayCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let width = window.innerWidth
    let height = window.innerHeight
    let top = 0
    let balloons: Balloon[] = []
    let raf = 0
    let last = performance.now()
    let time = 0
    let rockets: Rocket[] = []
    let sparks: Spark[] = []
    let nextLaunch = 0
    const header = document.querySelector('header')

    const createBalloon = (initial: boolean, x?: number): Balloon => {
      const size = random(width < 640 ? 14 : 18, width < 640 ? 26 : 38)
      return {
        x: x ?? random(0.03, 0.97),
        y: initial ? random(0, height + size * 3) : height + size * 1.5 + random(0, 160),
        size,
        speed: random(35, 75),
        phase: random(0, Math.PI * 2),
        sway: random(8, 26),
        swaySpeed: random(0.6, 1.3),
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
      }
    }

    const count = () => Math.round(Math.min(24, Math.max(10, width / 65)))

    const drawBalloon = (balloon: Balloon) => {
      const r = balloon.size
      const ry = r * 1.2
      const x = balloon.x * width + Math.sin(time * balloon.swaySpeed + balloon.phase) * balloon.sway
      const y = balloon.y
      const tilt = Math.sin(time * balloon.swaySpeed + balloon.phase + 0.6) * 0.08

      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(tilt)

      const knotY = ry + r * 0.2
      const stringLength = r * 2.4
      const wave = Math.sin(time * 1.8 + balloon.phase) * r * 0.35

      ctx.beginPath()
      ctx.moveTo(0, knotY)
      ctx.bezierCurveTo(
        wave + r * 0.35,
        knotY + stringLength * 0.35,
        -wave - r * 0.35,
        knotY + stringLength * 0.65,
        wave,
        knotY + stringLength,
      )
      ctx.strokeStyle = 'rgba(120, 120, 120, 0.75)'
      ctx.lineWidth = 1
      ctx.stroke()

      ctx.beginPath()
      ctx.moveTo(0, ry - 2)
      ctx.lineTo(-r * 0.16, knotY + 2)
      ctx.lineTo(r * 0.16, knotY + 2)
      ctx.closePath()
      ctx.fillStyle = balloon.color.dark
      ctx.fill()

      const gradient = ctx.createRadialGradient(-r * 0.35, -ry * 0.4, r * 0.1, 0, 0, ry * 1.15)
      gradient.addColorStop(0, balloon.color.light)
      gradient.addColorStop(0.45, balloon.color.base)
      gradient.addColorStop(1, balloon.color.dark)

      ctx.beginPath()
      ctx.moveTo(0, ry)
      ctx.bezierCurveTo(-r * 0.35, ry * 0.85, -r, ry * 0.35, -r, -ry * 0.15)
      ctx.bezierCurveTo(-r, -ry * 1.25, r, -ry * 1.25, r, -ry * 0.15)
      ctx.bezierCurveTo(r, ry * 0.35, r * 0.35, ry * 0.85, 0, ry)
      ctx.closePath()
      ctx.fillStyle = gradient
      ctx.fill()

      ctx.beginPath()
      ctx.ellipse(-r * 0.38, -ry * 0.38, r * 0.13, r * 0.28, 0.5, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)'
      ctx.fill()

      ctx.restore()
    }

    const launch = () => {
      // Favor the open areas beside the centered player content on wider screens.
      let targetX = random(0.08, 0.92) * width
      if (width >= 768 && Math.random() < 0.75) {
        const side = Math.max(width * 0.15, (width - 500) / 2)
        targetX = Math.random() < 0.5 ? random(30, side) : width - random(30, side)
      }
      const upper = Math.min(height * 0.5, top + 100)
      const lower = Math.max(upper, height * 0.65)
      const startX = targetX + random(-50, 50)
      rockets.push({
        startX,
        startY: height + 10,
        targetX,
        targetY: random(upper, lower),
        x: startX,
        y: height + 10,
        age: 0,
        duration: random(0.7, 1.1),
        color: FIREWORK_COLORS[Math.floor(Math.random() * COLORS.length)],
      })
    }

    const explode = (rocket: Rocket) => {
      const total = width < 640 ? 40 : 70
      const power = Math.min(1.2, Math.max(0.65, Math.min(width, height) / 650))
      const secondary = FIREWORK_COLORS[Math.floor(Math.random() * COLORS.length)]
      for (let i = 0; i < total; i++) {
        const angle = (i / total) * Math.PI * 2 + random(-0.08, 0.08)
        const speed = random(140, 340) * power
        sparks.push({
          x: rocket.x,
          y: rocket.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          age: 0,
          life: random(1.1, 1.9),
          size: random(2, 3.4),
          color: i % 4 === 0 ? secondary : rocket.color,
        })
      }
    }

    const fadeAt = (y: number) => Math.min(1, Math.max(0, (y - top) / 30))

    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, top, width, Math.max(0, height - top))
      ctx.clip()
      ctx.lineCap = 'round'

      for (const rocket of rockets) {
        ctx.globalAlpha = 0.9 * fadeAt(rocket.y)
        ctx.strokeStyle = rocket.color
        ctx.lineWidth = 2.5
        ctx.beginPath()
        ctx.moveTo(rocket.x, rocket.y + 18)
        ctx.lineTo(rocket.x, rocket.y)
        ctx.stroke()
      }

      for (const spark of sparks) {
        const remaining = 1 - spark.age / spark.life
        if (remaining <= 0) continue
        const twinkle = remaining < 0.35 ? 0.65 + 0.35 * Math.sin(spark.age * 40) : 1
        ctx.globalAlpha = Math.min(1, remaining * 1.4) * twinkle * fadeAt(spark.y)
        ctx.strokeStyle = spark.color
        ctx.fillStyle = spark.color
        ctx.lineWidth = spark.size
        ctx.beginPath()
        ctx.moveTo(spark.x - spark.vx * 0.045, spark.y - spark.vy * 0.045)
        ctx.lineTo(spark.x, spark.y)
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(spark.x, spark.y, spark.size * 0.65, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()

      ctx.save()
      for (const balloon of balloons) {
        const fade = Math.min(1, Math.max(0, (balloon.y - balloon.size * 1.2 - top) / 80))
        if (fade <= 0) continue
        ctx.globalAlpha = 0.85 * fade
        drawBalloon(balloon)
      }
      ctx.restore()
    }

    const resize = () => {
      const previousHeight = height
      width = window.innerWidth
      height = window.innerHeight
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      top = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0

      if (balloons.length === 0) {
        const total = count()
        balloons = Array.from({ length: total }, (_, i) =>
          createBalloon(true, (i + random(0.1, 0.9)) / total),
        ).sort((a, b) => a.size - b.size)
      } else {
        if (previousHeight > 0 && previousHeight !== height) {
          for (const balloon of balloons) balloon.y *= height / previousHeight
        }
        const total = count()
        while (balloons.length < total) balloons.push(createBalloon(false))
        if (balloons.length > total) balloons.length = total
      }
      draw()
    }

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      time += dt

      for (let i = 0; i < balloons.length; i++) {
        const balloon = balloons[i]
        balloon.y -= balloon.speed * dt
        if (balloon.y + balloon.size * 4.5 < top) {
          balloons[i] = createBalloon(false)
        }
      }

      nextLaunch -= dt
      if (nextLaunch <= 0) {
        launch()
        nextLaunch = random(0.45, 1.1)
      }

      rockets = rockets.filter((rocket) => {
        rocket.age += dt
        const progress = Math.min(1, rocket.age / rocket.duration)
        const eased = 1 - (1 - progress) * (1 - progress)
        rocket.x = rocket.startX + (rocket.targetX - rocket.startX) * eased
        rocket.y = rocket.startY + (rocket.targetY - rocket.startY) * eased
        if (progress >= 1) {
          explode(rocket)
          return false
        }
        return true
      })

      const drag = Math.exp(-1.6 * dt)
      sparks = sparks.filter((spark) => {
        spark.age += dt
        spark.vx *= drag
        spark.vy = spark.vy * drag + 65 * dt
        spark.x += spark.vx * dt
        spark.y += spark.vy * dt
        return spark.age < spark.life
      })

      draw()
      raf = window.requestAnimationFrame(frame)
    }

    const start = () => {
      window.cancelAnimationFrame(raf)
      raf = 0
      if (motion.matches) {
        rockets = []
        sparks = []
        draw()
        return
      }
      last = performance.now()
      nextLaunch = 0
      raf = window.requestAnimationFrame(frame)
    }

    const onScroll = () => {
      const nextTop = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0
      if (nextTop !== top) {
        top = nextTop
        if (motion.matches) draw()
      }
    }

    resize()
    start()
    window.addEventListener('resize', resize)
    window.addEventListener('scroll', onScroll, { passive: true })
    motion.addEventListener('change', start)

    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('scroll', onScroll)
      motion.removeEventListener('change', start)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      data-birthday-canvas
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  )
}
