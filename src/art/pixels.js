// Egyszerű pixelrajzoló: képpontonként rajzol egy memóriában lévő képre, így a
// Phaser nélkül is kipróbálható.

const clamp = (value) => Math.max(0, Math.min(255, Math.round(value)));

// Két szín keveréke. amount: 0 = csak az első, 1 = csak a második.
export function mix(a, b, amount) {
  const channel = (shift) => clamp(((a >> shift) & 255) * (1 - amount) + ((b >> shift) & 255) * amount);
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}

// Egy szín négy árnyalata a legsötétebbtől a legvilágosabbig. Az árnyék lilás,
// a fény sárgás, ettől élőbbek a színek.
export function shades(color) {
  return [mix(color, 0x1c1038, 0.55), mix(color, 0x2a1848, 0.28), color, mix(color, 0xfff2c8, 0.38)];
}

// Ismételhető „véletlen” 0 és 1 között: ugyanarra a helyre mindig ugyanaz.
export function noise(x, y, seed = 0) {
  const value = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return value - Math.floor(value);
}

export class Pixels {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.data = new Uint8ClampedArray(width * height * 4);
    // Ezen a téglalapon belül van minden rajzolt képpont: elég ezt átnézni.
    this.left = width;
    this.top = height;
    this.right = -1;
    this.bottom = -1;
  }

  has(x, y) {
    return x >= 0 && y >= 0 && x < this.width && y < this.height && this.data[(y * this.width + x) * 4 + 3] > 0;
  }

  set(x, y, color, alpha = 255) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const i = (y * this.width + x) * 4;
    this.data[i] = color >> 16;
    this.data[i + 1] = (color >> 8) & 255;
    this.data[i + 2] = color & 255;
    this.data[i + 3] = alpha;
    if (x < this.left) this.left = x;
    if (x > this.right) this.right = x;
    if (y < this.top) this.top = y;
    if (y > this.bottom) this.bottom = y;
  }

  rect(x, y, width, height, color) {
    for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) this.set(x + i, y + j, color);
  }

  line(x0, y0, x1, y1, color, thickness = 1) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / steps);
      const y = Math.round(y0 + ((y1 - y0) * i) / steps);
      this.rect(x, y, thickness, thickness, color);
    }
  }

  // Gömbölyű folt, balról fentről megvilágítva. tones: a shades() eredménye.
  ball(cx, cy, rx, ry, tones) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        if (nx * nx + ny * ny > 1) continue;
        const light = -nx * 0.55 - ny * 0.75;
        this.set(x, y, tones[light > 0.5 ? 3 : light > -0.3 ? 2 : light > -0.75 ? 1 : 0]);
      }
    }
  }

  // Sokszög. Ha tones több szín, balról jobbra sötétedik.
  shape(points, tones) {
    const list = Array.isArray(tones) ? tones : null;
    const xs = points.map(([x]) => x);
    const ys = points.map(([, y]) => y);
    const [left, right] = [Math.min(...xs), Math.max(...xs)];
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      // Két metszéspont között belül vagyunk a sokszögben.
      const crossings = crossingsAt(points, y + 0.01);
      for (let n = 0; n + 1 < crossings.length; n += 2) {
        for (let x = Math.max(Math.floor(left), Math.ceil(crossings[n] - 0.01)); x <= right && x + 0.01 < crossings[n + 1]; x++) {
          const across = (x - left) / Math.max(1, right - left);
          this.set(x, y, list ? list[across < 0.22 ? 3 : across < 0.65 ? 2 : across < 0.88 ? 1 : 0] : tones);
        }
      }
    }
  }

  // Kitörli azokat a képpontokat, amelyekre a feltétel igaz.
  erase(shouldErase) {
    for (let y = this.top; y <= this.bottom; y++) {
      for (let x = this.left; x <= this.right; x++) if (shouldErase(x, y)) this.data[(y * this.width + x) * 4 + 3] = 0;
    }
  }

  // Rárajzol egy réteget, és sötét körvonalat húz köré.
  stamp(layer, outline = 0x1a1226) {
    if (outline !== null) {
      for (let y = layer.top - 1; y <= layer.bottom + 1; y++) {
        for (let x = layer.left - 1; x <= layer.right + 1; x++) {
          if (!layer.has(x, y) && (layer.has(x - 1, y) || layer.has(x + 1, y) || layer.has(x, y - 1) || layer.has(x, y + 1))) this.set(x, y, outline);
        }
      }
    }
    for (let y = layer.top; y <= layer.bottom; y++) {
      for (let x = layer.left; x <= layer.right; x++) {
        const i = (y * this.width + x) * 4;
        if (layer.data[i + 3]) this.set(x, y, (layer.data[i] << 16) | (layer.data[i + 1] << 8) | layer.data[i + 2], layer.data[i + 3]);
      }
    }
  }

  // Ugyanez a kép a (cx, cy) pont körül elforgatva (radián, az óra járása szerint).
  rotated(cx, cy, angle) {
    const turned = new Pixels(this.width, this.height);
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const reach = Math.ceil(Math.hypot(Math.max(cx - this.left, this.right - cx), Math.max(cy - this.top, this.bottom - cy)));
    for (let y = Math.floor(cy - reach); y <= cy + reach; y++) {
      for (let x = Math.floor(cx - reach); x <= cx + reach; x++) {
        const fromX = Math.round(cx + (x - cx) * cos + (y - cy) * sin);
        const fromY = Math.round(cy - (x - cx) * sin + (y - cy) * cos);
        if (!this.has(fromX, fromY)) continue;
        const i = (fromY * this.width + fromX) * 4;
        turned.set(x, y, (this.data[i] << 16) | (this.data[i + 1] << 8) | this.data[i + 2], this.data[i + 3]);
      }
    }
    return turned;
  }

  // Átveszi egy másik, ugyanekkora kép tartalmát.
  take({ data, left, top, right, bottom }) {
    Object.assign(this, { data, left, top, right, bottom });
  }

  // Minden képpont színét átalakítja.
  recolor(change) {
    for (let i = 0; i < this.data.length; i += 4) {
      if (!this.data[i + 3]) continue;
      const color = change((this.data[i] << 16) | (this.data[i + 1] << 8) | this.data[i + 2]);
      this.data.set([color >> 16, (color >> 8) & 255, color & 255], i);
    }
  }
}

// Hol metszi a sokszög éleit az y magasságú vízszintes vonal, balról jobbra.
function crossingsAt(points, y) {
  const found = [];
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    if (yi > y !== yj > y) found.push(((xj - xi) * (y - yi)) / (yj - yi) + xi);
  }
  return found.sort((a, b) => a - b);
}
