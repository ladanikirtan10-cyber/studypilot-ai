import * as THREE from 'three'

const W = 560
const H = 784
const INK = '#17212b'
const SOFT = '#71818a'
const TEAL = '#237f78'
const GOLD = '#c98a2b'

type Draw = (c: CanvasRenderingContext2D) => void

function text(c: CanvasRenderingContext2D, s: string, x: number, y: number, font: string, color = INK) {
  c.font = font
  c.fillStyle = color
  c.fillText(s, x, y)
}
const serif = (size: number, weight = 400) => `${weight} ${size}px "Literata Variable", Georgia, serif`
const sans = (size: number, weight = 500) => `${weight} ${size}px "Instrument Sans Variable", sans-serif`

function paragraph(c: CanvasRenderingContext2D, s: string, x: number, y: number, width: number, size = 21, lh = 33) {
  c.font = serif(size)
  c.fillStyle = '#33404a'
  let line = ''
  for (const word of s.split(' ')) {
    if (c.measureText(`${line}${word}`).width > width) {
      c.fillText(line, x, y)
      line = ''
      y += lh
    }
    line += `${word} `
  }
  c.fillText(line, x, y)
  return y + lh
}

function panel(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, r = 16) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fillStyle = fill
  c.fill()
}

function network(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const layers = [3, 4, 4, 2]
  const pts = layers.map((n, i) =>
    Array.from({ length: n }, (_, j) => [x + (w * i) / 3, y + (h * (j + 0.5)) / n] as const),
  )
  c.strokeStyle = 'rgba(35,127,120,.28)'
  c.lineWidth = 1.5
  pts.slice(0, -1).forEach((layer, i) =>
    layer.forEach((a) =>
      pts[i + 1].forEach((b) => {
        c.beginPath()
        c.moveTo(a[0], a[1])
        c.lineTo(b[0], b[1])
        c.stroke()
      }),
    ),
  )
  pts.forEach((layer, i) =>
    layer.forEach(([px, py]) => {
      c.beginPath()
      c.arc(px, py, 11, 0, 7)
      c.fillStyle = i === 3 ? '#e8c98b' : '#32b6a5'
      c.fill()
      c.lineWidth = 3
      c.strokeStyle = '#fff'
      c.stroke()
    }),
  )
}

const M = 58
const PAGES: Draw[] = [
  // Spread 1: the source material
  (c) => {
    text(c, 'Chapter 4', M, 92, sans(20, 600), TEAL)
    text(c, 'Neural networks', M, 142, serif(43, 600))
    const y = paragraph(c, 'A neural network is a stack of simple units. Each one weighs its inputs, adds them up and passes the result through a curve.', M, 198, W - M * 2)
    network(c, M + 22, y + 6, W - M * 2 - 44, 240)
    paragraph(c, 'Figure 4.1. Three inputs, two hidden layers and two outputs.', M, y + 296, W - M * 2, 17, 27)
  },
  (c) => {
    text(c, 'How a network learns', M, 100, serif(31, 600))
    let y = paragraph(c, 'Training compares each prediction with the right answer. The gap between them is the loss.', M, 152, W - M * 2)
    y = paragraph(c, 'Backpropagation sends that error backward, layer by layer, so every weight learns how much of the mistake was its own.', M, y + 16, W - M * 2)
    panel(c, M, y + 6, W - M * 2, 96, '#fbf4e4')
    text(c, 'w  =  w − η · ∂L / ∂w', M + 82, y + 64, serif(30, 500))
    paragraph(c, 'Repeat over many examples and the loss falls, usually quickly at first and then in smaller and smaller steps.', M, y + 154, W - M * 2)
  },
  // Spread 2: read and indexed
  (c) => {
    text(c, 'Read and indexed', M, 100, serif(33, 600))
    const rows = ['Neural network', 'Hidden layer', 'Loss function', 'Backpropagation', 'Learning rate']
    rows.forEach((r, i) => {
      const y = 146 + i * 98
      panel(c, M, y, W - M * 2, 78, i % 2 ? '#fbf4e4' : '#e6f6f1')
      text(c, r, M + 24, y + 48, sans(24, 600))
      text(c, `p. ${62 + i * 3}`, W - M - 80, y + 48, sans(20), SOFT)
    })
  },
  (c) => {
    text(c, 'Concepts found', M, 100, serif(33, 600))
    const n: [number, number, string, string][] = [
      [280, 250, '#32b6a5', 'Network'],
      [130, 380, '#7fd6c8', 'Layers'],
      [430, 370, '#e8c98b', 'Loss'],
      [200, 550, '#7fd6c8', 'Weights'],
      [400, 570, '#e8c98b', 'Gradient'],
    ]
    c.strokeStyle = 'rgba(35,127,120,.4)'
    c.lineWidth = 3
    for (const [a, b] of [[0, 1], [0, 2], [1, 3], [2, 4], [3, 4], [0, 3]]) {
      c.beginPath()
      c.moveTo(n[a][0], n[a][1])
      c.lineTo(n[b][0], n[b][1])
      c.stroke()
    }
    n.forEach(([x, y, f, l], i) => {
      c.beginPath()
      c.arc(x, y, i ? 30 : 44, 0, 7)
      c.fillStyle = f
      c.fill()
      c.lineWidth = 6
      c.strokeStyle = '#fff'
      c.stroke()
      c.textAlign = 'center'
      text(c, l, x, y + (i ? 60 : 76), sans(21, 600))
      c.textAlign = 'left'
    })
  },
  // Spread 3: notes and cards
  (c) => {
    text(c, 'Your notes', M, 100, serif(33, 600))
    panel(c, M, 134, W - M * 2, 156, '#e6f6f1')
    text(c, 'Definition', M + 24, 174, sans(18, 600), TEAL)
    paragraph(c, 'Loss: a single number for how wrong the model is right now.', M + 24, 212, W - M * 2 - 48)
    text(c, 'Key points', M, 346, sans(22, 650))
    let y = 392
    for (const s of ['Each unit is a weighted sum and a curve.', 'Error travels backward through the layers.', 'A smaller learning rate is slower but steadier.']) {
      c.beginPath()
      c.arc(M + 8, y - 7, 6, 0, 7)
      c.fillStyle = '#32b6a5'
      c.fill()
      y = paragraph(c, s, M + 32, y, W - M * 2 - 40) + 16
    }
  },
  (c) => {
    text(c, 'Flashcard 4 of 18', M, 100, serif(33, 600))
    c.save()
    c.shadowColor = 'rgba(35,90,90,.22)'
    c.shadowBlur = 30
    c.shadowOffsetY = 14
    c.translate(W / 2, 390)
    c.rotate(0.07)
    panel(c, -196, -200, 392, 390, '#fffdf8', 24)
    c.rotate(-0.1)
    panel(c, -202, -204, 404, 400, '#ffffff', 24)
    c.restore()
    c.textAlign = 'center'
    text(c, 'What does', W / 2, 330, serif(32, 500))
    text(c, 'backpropagation', W / 2, 376, serif(36, 650), TEAL)
    text(c, 'work out?', W / 2, 422, serif(32, 500))
    text(c, 'Tap to turn over', W / 2, 536, sans(19), SOFT)
    c.textAlign = 'left'
    text(c, 'Next review in 4 days', M, 690, sans(21, 600), GOLD)
  },
  // Spread 4: progress and plan
  (c) => {
    text(c, 'Mastery', M, 100, serif(33, 600))
    const rows: [string, number][] = [['Python', 0.86], ['Machine learning', 0.74], ['Data structures', 0.68], ['Artificial intelligence', 0.61], ['Deep learning', 0.46]]
    rows.forEach(([l, v], i) => {
      const y = 160 + i * 104
      text(c, l, M, y + 14, sans(23, 600))
      text(c, `${Math.round(v * 100)}%`, W - M - 50, y + 14, sans(22), SOFT)
      panel(c, M, y + 32, W - M * 2, 16, '#e8ece9', 8)
      panel(c, M, y + 32, (W - M * 2) * v, 16, v < 0.5 ? '#e0a948' : '#32b6a5', 8)
    })
  },
  (c) => {
    text(c, 'This week', M, 100, serif(33, 600))
    const rows: [string, string, boolean][] = [['Mon', 'Backpropagation', true], ['Tue', 'Practice quiz', true], ['Wed', 'Convolutions', false], ['Thu', 'Review 18 cards', false], ['Fri', 'Attention', false]]
    rows.forEach(([d, l, done], i) => {
      const y = 146 + i * 98
      panel(c, M, y, W - M * 2, 78, done ? '#e6f6f1' : '#ffffff')
      c.strokeStyle = '#d5dcd8'
      c.lineWidth = 2
      c.stroke()
      text(c, d, M + 24, y + 48, sans(20), SOFT)
      text(c, l, M + 90, y + 48, sans(24, 600))
      c.beginPath()
      c.arc(W - M - 36, y + 39, 14, 0, 7)
      c.fillStyle = done ? '#32b6a5' : '#fff'
      c.fill()
      c.strokeStyle = done ? '#32b6a5' : '#c3ccc8'
      c.lineWidth = 3
      c.stroke()
    })
  },
]

let cached: Promise<THREE.CanvasTexture[]> | null = null

export function bookTextures(): Promise<THREE.CanvasTexture[]> {
  cached ??= Promise.all([
    document.fonts.load('600 30px "Literata Variable"'),
    document.fonts.load('600 20px "Instrument Sans Variable"'),
  ])
    .catch(() => [])
    .then(() =>
      PAGES.map((draw, i) => {
        const canvas = document.createElement('canvas')
        canvas.width = W
        canvas.height = H
        const c = canvas.getContext('2d')!
        c.fillStyle = '#fefcf6'
        c.fillRect(0, 0, W, H)
        const left = i % 2 === 0
        // Paper falls into shadow toward the gutter.
        const g = c.createLinearGradient(left ? W : 0, 0, left ? W - 110 : 110, 0)
        g.addColorStop(0, 'rgba(92,82,58,.26)')
        g.addColorStop(1, 'rgba(92,82,58,0)')
        draw(c)
        c.fillStyle = g
        c.fillRect(0, 0, W, H)
        text(c, String(62 + i), left ? M : W - M - 22, H - 36, serif(17), SOFT)
        const t = new THREE.CanvasTexture(canvas)
        t.colorSpace = THREE.SRGBColorSpace
        t.anisotropy = 8
        return t
      }),
    )
  return cached
}
