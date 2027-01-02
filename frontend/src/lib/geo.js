// Poligon alanı (WGS84 küresel yaklaşım, backend GeoUtil ile aynı formül).
const R = 6378137
const rad = (d) => (d * Math.PI) / 180

/** ring: [[lat, lng], ...] → m² */
export function areaM2(ring) {
  if (!ring || ring.length < 3) return 0
  let t = 0
  for (let i = 0; i < ring.length; i++) {
    const [la1, lo1] = ring[i], [la2, lo2] = ring[(i + 1) % ring.length]
    t += rad(lo2 - lo1) * (2 + Math.sin(rad(la1)) + Math.sin(rad(la2)))
  }
  return Math.abs((t * R * R) / 2)
}
export const centroid = (ring) => [ring.reduce((a, p) => a + p[0], 0) / ring.length, ring.reduce((a, p) => a + p[1], 0) / ring.length]

export function contains(ring, lat, lng) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [yi, xi] = ring[i], [yj, xj] = ring[j]
    if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

/** Noktanın poligon kenarına en yakın mesafesi (m). */
export function distanceToRingM(ring, lat, lng) {
  const kx = 111320 * Math.cos(rad(lat)), ky = 110540
  let best = Infinity
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const ax = (ring[j][1] - lng) * kx, ay = (ring[j][0] - lat) * ky, bx = (ring[i][1] - lng) * kx, by = (ring[i][0] - lat) * ky
    const dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy
    const t = len ? Math.min(1, Math.max(0, -(ax * dx + ay * dy) / len)) : 0
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy))
  }
  return best
}

/** Kenarların kesişip kesişmediği (kendini kesen poligon uyarısı için). */
export function selfIntersects(ring) {
  const n = ring.length
  if (n < 4) return false
  const cross = (a, b, c) => (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1])
  const inter = (p1, p2, p3, p4) => {
    const d1 = cross(p3, p4, p1), d2 = cross(p3, p4, p2), d3 = cross(p1, p2, p3), d4 = cross(p1, p2, p4)
    return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))
  }
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      if (Math.abs(i - j) <= 1 || (i === 0 && j === n - 1)) continue
      if (inter(ring[i], ring[(i + 1) % n], ring[j], ring[(j + 1) % n])) return true
    }
  return false
}

/** Demo: verilen alanda, merkez etrafında hafif döndürülmüş dikdörtgen (backend UpgradeSeeder ile aynı). */
export function demoRect(lat, lng, decare, id = 1) {
  const m2 = decare * 1000, w = Math.sqrt(m2 * 1.6), h = m2 / w, a = (((id * 23) % 60) - 30) * Math.PI / 180
  const kx = 111320 * Math.cos(rad(lat)), ky = 110540
  return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]
    .map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)])
    .map(([x, y]) => [+(lat + y / ky).toFixed(7), +(lng + x / kx).toFixed(7)])
}
