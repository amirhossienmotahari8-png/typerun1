import { CarBodyStyle, PaintColor, RacerState, RimId, TrackSpec } from "./types";

/** Safe rounded-rect path helper compatible with all Android WebViews & browsers */
function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.arcTo(x + w, y, x + w, y + rad, rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
  ctx.lineTo(x + rad, y + h);
  ctx.arcTo(x, y + h, x, y + h - rad, rad);
  ctx.lineTo(x, y + rad);
  ctx.arcTo(x, y, x + rad, y, rad);
  ctx.closePath();
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  kind: "dust" | "spark" | "smoke" | "confetti";
}

export class RaceCanvasEffects {
  public particles: Particle[] = [];
  public shakeTime = 0;
  public shakeIntensity = 0;
  public confettiSpawned = false;

  public reset(): void {
    this.particles = [];
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.confettiSpawned = false;
  }

  public triggerShake(intensity = 5, duration = 0.18): void {
    this.shakeIntensity = intensity;
    this.shakeTime = duration;
  }

  public spawnDust(x: number, y: number, speedRatio: number): void {
    if (this.particles.length > 140) return;
    this.particles.push({
      x: x + (Math.random() - 0.5) * 6,
      y: y + (Math.random() - 0.5) * 4,
      vx: -60 - speedRatio * 120 - Math.random() * 40,
      vy: -8 - Math.random() * 24,
      size: 3 + Math.random() * 5,
      life: 0,
      maxLife: 0.35 + Math.random() * 0.25,
      color: "rgba(226, 232, 240, 0.32)",
      kind: "dust",
    });
  }

  public spawnBrakeSmoke(x: number, y: number): void {
    for (let i = 0; i < 4; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 6,
        vx: -30 - Math.random() * 50,
        vy: -16 - Math.random() * 28,
        size: 5 + Math.random() * 6,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.2,
        color: "rgba(248, 113, 113, 0.36)",
        kind: "smoke",
      });
    }
  }

  public spawnBoostSparks(x: number, y: number): void {
    for (let i = 0; i < 3; i++) {
      this.particles.push({
        x,
        y: y + (Math.random() - 0.5) * 5,
        vx: -140 - Math.random() * 140,
        vy: (Math.random() - 0.5) * 50,
        size: 2 + Math.random() * 2.5,
        life: 0,
        maxLife: 0.22 + Math.random() * 0.14,
        color: i % 2 === 0 ? "#38bdf8" : "#fbbf24",
        kind: "spark",
      });
    }
  }

  public spawnFinishConfetti(width: number, height: number): void {
    if (this.confettiSpawned) return;
    this.confettiSpawned = true;
    const colors = ["#fbbf24", "#10b981", "#38bdf8", "#f43f5e", "#e2e8f0"];
    for (let i = 0; i < 70; i++) {
      this.particles.push({
        x: Math.random() * width,
        y: -10 - Math.random() * 40,
        vx: (Math.random() - 0.5) * 90,
        vy: 80 + Math.random() * 130,
        size: 4 + Math.random() * 5,
        life: 0,
        maxLife: 2.2 + Math.random() * 1.4,
        color: colors[i % colors.length],
        kind: "confetti",
      });
    }
    void height;
  }

  public update(dt: number): void {
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === "confetti") {
        p.vx += Math.sin(p.life * 8) * 18 * dt;
      } else if (p.kind === "dust" || p.kind === "smoke") {
        p.size += 10 * dt;
      }
    }
  }
}

function drawWheel2D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  angle: number,
  rimId: RimId
): void {
  ctx.save();
  ctx.translate(x, y);

  // Tire shadow/arch rim
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
  ctx.fillStyle = "#090b10";
  ctx.fill();

  // Tire rubber
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = "#18181b";
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = "#3f3f46";
  ctx.stroke();

  // Inner dark barrel
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.fillStyle = "#0b0f19";
  ctx.fill();

  // Red brake caliper visible inside wheel
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.45, -0.5, 0.7);
  ctx.lineWidth = Math.max(2, r * 0.22);
  ctx.strokeStyle = "#ef4444";
  ctx.stroke();

  // Rotating rim spokes
  ctx.rotate(angle);
  const rimCol =
    rimId === "chrome"
      ? "#f8fafc"
      : rimId === "carbon"
      ? "#475569"
      : rimId === "honeycomb"
      ? "#e4e4e7"
      : "#cbd5e1";

  ctx.strokeStyle = rimCol;
  ctx.lineWidth = rimId === "chrome" ? 1.2 : rimId === "honeycomb" ? 1.4 : 2.1;

  const spokes =
    rimId === "sport5"
      ? 5
      : rimId === "carbon"
      ? 6
      : rimId === "turbine"
      ? 8
      : rimId === "honeycomb"
      ? 10
      : 12;

  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    if (rimId === "turbine") {
      ctx.quadraticCurveTo(
        Math.cos(a + 0.45) * r * 0.42,
        Math.sin(a + 0.45) * r * 0.42,
        Math.cos(a + 0.22) * r * 0.69,
        Math.sin(a + 0.22) * r * 0.69
      );
    } else {
      ctx.lineTo(Math.cos(a) * r * 0.68, Math.sin(a) * r * 0.68);
    }
    ctx.stroke();
  }

  // Rim outer ring
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = rimId === "chrome" ? "#ffffff" : "#94a3b8";
  ctx.stroke();

  // Center cap
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = rimId === "carbon" ? "#f59e0b" : "#334155";
  ctx.fill();

  ctx.restore();
}

export function drawSideCar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  bodyStyle: CarBodyStyle,
  paint: PaintColor,
  rimId: RimId,
  wheelAngle: number,
  isBraking: boolean,
  isBoosting: boolean,
  isNight: boolean,
  label?: string,
  isPlayer?: boolean
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Subtle suspension bounce at speed
  const bodyW =
    bodyStyle === "hatchback"
      ? 104
      : bodyStyle === "sedan"
      ? 114
      : bodyStyle === "coupe"
      ? 116
      : bodyStyle === "muscle"
      ? 122
      : bodyStyle === "supercar"
      ? 124
      : 128;

  const halfW = bodyW * 0.5;
  const wheelR = bodyStyle === "muscle" || bodyStyle === "hypercar" ? 13.5 : 12.2;
  const wheelY = 12;
  const rearWX = -halfW + 25;
  const frontWX = halfW - 24;

  // Soft asphalt contact shadow under car
  const sh = ctx.createRadialGradient(0, wheelY + wheelR - 1, 6, 0, wheelY + wheelR - 1, halfW + 14);
  sh.addColorStop(0, "rgba(0,0,0,0.68)");
  sh.addColorStop(0.65, "rgba(0,0,0,0.34)");
  sh.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.ellipse(0, wheelY + wheelR - 1, halfW + 14, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Headlight beam forward cone on dusk/night tracks
  if (isNight) {
    const beam = ctx.createLinearGradient(halfW, 0, halfW + 125, 16);
    beam.addColorStop(0, "rgba(254, 249, 195, 0.42)");
    beam.addColorStop(1, "rgba(254, 249, 195, 0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(halfW - 2, -2);
    ctx.lineTo(halfW + 125, -18);
    ctx.lineTo(halfW + 125, 28);
    ctx.lineTo(halfW - 2, 10);
    ctx.closePath();
    ctx.fill();
  }

  // Boost exhaust flame behind car!
  if (isBoosting) {
    const flicker = 0.8 + Math.random() * 0.45;
    const flame = ctx.createLinearGradient(-halfW, 8, -halfW - 44 * flicker, 8);
    flame.addColorStop(0, "#ffffff");
    flame.addColorStop(0.25, "#38bdf8");
    flame.addColorStop(0.65, "#f59e0b");
    flame.addColorStop(1, "rgba(239, 68, 68, 0)");
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-halfW + 2, 4);
    ctx.quadraticCurveTo(-halfW - 22 * flicker, 8, -halfW - 42 * flicker, 9);
    ctx.quadraticCurveTo(-halfW - 22 * flicker, 12, -halfW + 2, 13);
    ctx.closePath();
    ctx.fill();
  }

  // Metallic body paint gradient
  const grad = ctx.createLinearGradient(0, -28, 0, 14);
  grad.addColorStop(0, paint.highlight);
  grad.addColorStop(0.32, paint.hex);
  grad.addColorStop(0.8, paint.dark);
  grad.addColorStop(1, "#0f172a");

  // Rear Wing Spoiler for sporty classes
  if (bodyStyle === "coupe" || bodyStyle === "muscle" || bodyStyle === "supercar" || bodyStyle === "hypercar") {
    const spoilerLift = bodyStyle === "hypercar" ? 18 : bodyStyle === "supercar" ? 14 : 9;
    ctx.fillStyle = "#18181b";
    ctx.beginPath();
    ctx.moveTo(-halfW + 6, -4);
    ctx.lineTo(-halfW + 10, -4 - spoilerLift);
    ctx.lineTo(-halfW - 5, -4 - spoilerLift - 2);
    ctx.lineTo(-halfW + 2, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-halfW - 8, -6 - spoilerLift, 20, 4);
  }

  // Main Sculpted Body Silhouette
  ctx.beginPath();
  ctx.moveTo(-halfW, 11);
  if (bodyStyle === "hatchback") {
    ctx.lineTo(-halfW - 1, -8);
    ctx.quadraticCurveTo(-halfW + 4, -23, -halfW + 24, -24);
    ctx.lineTo(6, -24);
    ctx.lineTo(24, -6);
    ctx.lineTo(halfW - 3, -3);
    ctx.quadraticCurveTo(halfW + 3, 2, halfW + 1, 11);
  } else if (bodyStyle === "sedan") {
    ctx.lineTo(-halfW, -6);
    ctx.lineTo(-halfW + 24, -8);
    ctx.lineTo(-halfW + 34, -22);
    ctx.lineTo(8, -22);
    ctx.lineTo(28, -7);
    ctx.lineTo(halfW - 2, -3);
    ctx.quadraticCurveTo(halfW + 3, 3, halfW + 1, 11);
  } else if (bodyStyle === "coupe") {
    ctx.lineTo(-halfW, -6);
    ctx.lineTo(-halfW + 18, -9);
    ctx.quadraticCurveTo(-halfW + 32, -23, -6, -21);
    ctx.lineTo(18, -7);
    ctx.lineTo(halfW, -1);
    ctx.quadraticCurveTo(halfW + 4, 4, halfW, 11);
  } else if (bodyStyle === "muscle") {
    ctx.lineTo(-halfW, -8);
    ctx.lineTo(-halfW + 24, -10);
    ctx.lineTo(-halfW + 36, -22);
    ctx.lineTo(10, -21);
    ctx.lineTo(22, -9);
    ctx.lineTo(halfW - 1, -6);
    ctx.lineTo(halfW + 2, 11);
  } else if (bodyStyle === "supercar") {
    ctx.lineTo(-halfW, -5);
    ctx.lineTo(-halfW + 20, -10);
    ctx.quadraticCurveTo(-halfW + 42, -22, 4, -19);
    ctx.lineTo(28, -5);
    ctx.lineTo(halfW + 2, 1);
    ctx.quadraticCurveTo(halfW + 5, 6, halfW, 11);
  } else {
    // hypercar
    ctx.lineTo(-halfW, -6);
    ctx.quadraticCurveTo(-halfW + 18, -14, -halfW + 34, -13);
    ctx.quadraticCurveTo(-6, -24, 16, -15);
    ctx.lineTo(36, -4);
    ctx.lineTo(halfW + 4, 3);
    ctx.lineTo(halfW + 2, 11);
  }
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = "rgba(0,0,0,0.45)";
  ctx.stroke();

  // Lower dark carbon aero skirt
  ctx.fillStyle = "#111827";
  ctx.fillRect(-halfW + 3, 7, bodyW - 6, 4.5);

  // Tinted Cabin Window Glass
  ctx.beginPath();
  if (bodyStyle === "hatchback") {
    ctx.moveTo(-halfW + 12, -8);
    ctx.lineTo(-halfW + 23, -20);
    ctx.lineTo(4, -20);
    ctx.lineTo(19, -7);
  } else if (bodyStyle === "supercar" || bodyStyle === "hypercar") {
    ctx.moveTo(-halfW + 34, -10);
    ctx.quadraticCurveTo(-6, -20, 12, -13);
    ctx.lineTo(25, -5);
    ctx.lineTo(-halfW + 34, -6);
  } else {
    ctx.moveTo(-halfW + 28, -9);
    ctx.lineTo(-halfW + 37, -19);
    ctx.lineTo(5, -19);
    ctx.lineTo(21, -8);
  }
  ctx.closePath();
  const winGrad = ctx.createLinearGradient(0, -21, 0, -6);
  winGrad.addColorStop(0, "#334155");
  winGrad.addColorStop(0.5, "#0f172a");
  winGrad.addColorStop(1, "#020617");
  ctx.fillStyle = winGrad;
  ctx.fill();

  // Crisp glossy specular streak along body shoulder
  ctx.beginPath();
  ctx.moveTo(-halfW + 10, -2);
  ctx.lineTo(halfW - 14, -1);
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Side intake vent for muscle/supercar/hypercar
  if (bodyStyle === "supercar" || bodyStyle === "hypercar" || bodyStyle === "coupe") {
    ctx.fillStyle = "#0b0e14";
    ctx.beginPath();
    ctx.moveTo(-14, 1);
    ctx.lineTo(-2, -1);
    ctx.lineTo(-8, 5);
    ctx.lineTo(-16, 4);
    ctx.closePath();
    ctx.fill();
  }

  // Headlight lens
  ctx.fillStyle = "#fef9c3";
  ctx.shadowColor = "#fef08a";
  ctx.shadowBlur = isNight ? 12 : 4;
  ctx.beginPath();
  ctx.ellipse(halfW - 4, 1, 5.5, 2.8, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Taillight & glowing brake light flare!
  ctx.fillStyle = isBraking ? "#ff2a2a" : "#b91c1c";
  ctx.shadowColor = "#ef4444";
  ctx.shadowBlur = isBraking ? 18 : 5;
  roundedRectPath(ctx, -halfW - 1, -2, 6, 5, 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Spinning custom alloy wheels
  drawWheel2D(ctx, rearWX, wheelY, wheelR, wheelAngle, rimId);
  drawWheel2D(ctx, frontWX, wheelY, wheelR, wheelAngle, rimId);

  // Driver label tag above car
  if (label) {
    ctx.save();
    ctx.font = isPlayer ? "700 10.5px Vazirmatn, Tahoma, sans-serif" : "600 9.5px Vazirmatn, Tahoma, sans-serif";
    const textW = ctx.measureText(label).width;
    const pillW = textW + 12;
    const pillH = 16;
    const pillY = -44;

    ctx.fillStyle = isPlayer ? "rgba(245, 158, 11, 0.94)" : "rgba(15, 23, 42, 0.78)";
    ctx.strokeStyle = isPlayer ? "#fef08a" : "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1;
    roundedRectPath(ctx, -pillW * 0.5, pillY, pillW, pillH, 999);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isPlayer ? "#0f172a" : "#f1f5f9";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 0, pillY + pillH * 0.5 + 0.5);
    ctx.restore();
  }

  ctx.restore();
}

/** Shared horizon helper so particle emitters align cleanly with rendered lanes */
export function getHorizonY(height: number): number {
  return height > 380
    ? Math.round(height * 0.54)
    : Math.max(72, Math.round(height * 0.42));
}

export function renderRaceWorld(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  track: TrackSpec,
  racers: RacerState[],
  cameraDistance: number,
  effects: RaceCanvasEffects,
  countdownValue: number | null,
  enableShake: boolean,
  ambientTime: number
): void {
  ctx.save();

  // Optional crisp micro camera shake on error stutter
  if (enableShake && effects.shakeTime > 0) {
    const mag = effects.shakeIntensity * (effects.shakeTime / 0.18);
    ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 1.4);
  }

  const isTallCanvas = height > 380;
  const horizonY = getHorizonY(height);
  const roadTop = horizonY + 8;
  const roadBottom = height;
  const roadHeight = roadBottom - roadTop;

  // Pixel scale: how many canvas pixels correspond to 1 meter on the road
  const pxPerMeter = Math.max(12, Math.min(20, width * 0.025));
  const playerAnchorX = Math.max(82, Math.min(width * 0.28, 220));
  const isNight = track.environment === "night-circuit" || track.environment === "city-dusk";

  // Helper: natural layered mountain range using harmonic ridge curves + atmospheric sunlit slope highlight
  const drawMountainLayer = (opts: {
    scroll: number;
    baseY: number;
    minH: number;
    maxH: number;
    freq: number;
    seed: number;
    fillTop: string;
    fillBottom: string;
    rimColor?: string;
    rimAlpha?: number;
    snowCapColor?: string;
  }) => {
    const step = 10;
    const sampleH = (wx: number) => {
      const t = wx * opts.freq + opts.seed;
      const ridge1 = Math.abs(Math.sin(t));
      const ridge2 = Math.abs(Math.sin(t * 2.13 + 1.4)) * 0.42;
      const ridge3 = Math.sin(t * 4.7 + 0.6) * 0.1;
      const shape = Math.pow(Math.max(0, Math.min(1, (ridge1 + ridge2) / 1.38)), 1.18);
      return opts.minH + (opts.maxH - opts.minH) * shape + ridge3 * (opts.maxH - opts.minH) * 0.12;
    };

    // Main mountain mass
    const mGrad = ctx.createLinearGradient(0, opts.baseY - opts.maxH, 0, opts.baseY + 8);
    mGrad.addColorStop(0, opts.fillTop);
    mGrad.addColorStop(1, opts.fillBottom);
    ctx.fillStyle = mGrad;

    ctx.beginPath();
    ctx.moveTo(-20, opts.baseY + 10);
    const pts: { x: number; y: number; h: number }[] = [];
    for (let x = -20; x <= width + 24; x += step) {
      const h = sampleH(x + opts.scroll);
      const y = opts.baseY - h;
      pts.push({ x, y, h });
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width + 24, opts.baseY + 10);
    ctx.closePath();
    ctx.fill();

    // Rim-light sunlit ridge crest
    if (opts.rimColor) {
      ctx.save();
      ctx.strokeStyle = opts.rimColor;
      ctx.globalAlpha = opts.rimAlpha ?? 0.55;
      ctx.lineWidth = isTallCanvas ? 2.4 : 1.6;
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
        else ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Optional sunlit alpine snow crests on tallest peaks
    if (opts.snowCapColor) {
      ctx.fillStyle = opts.snowCapColor;
      const snowThreshold = opts.minH + (opts.maxH - opts.minH) * 0.62;
      for (let i = 1; i < pts.length - 1; i++) {
        const p = pts[i];
        if (p.h >= snowThreshold && p.h >= pts[i - 1].h && p.h >= pts[i + 1].h) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - 16, p.y + 18);
          ctx.lineTo(p.x - 5, p.y + 12);
          ctx.lineTo(p.x + 5, p.y + 19);
          ctx.lineTo(p.x + 17, p.y + 15);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
  };

  // Helper: wispy backlit sunset clouds illuminated along their bottom edges
  const drawScenicClouds = (
    topColor: string,
    bottomGlowColor: string,
    count: number,
    scrollFactor: number
  ) => {
    for (let i = 0; i < count; i++) {
      const span = width + 260;
      const rawX = (i * 230 + ambientTime * (3.5 + (i % 3) * 1.4) - cameraDistance * scrollFactor) % span;
      const cx = rawX < -140 ? rawX + span - 120 : rawX - 60;
      const cy = horizonY * (0.18 + ((i * 37) % 45) / 100);
      const cw = 68 + (i % 3) * 34;
      const ch = isTallCanvas ? 13 + (i % 2) * 5 : 8 + (i % 2) * 3;

      // Glowing underside rim
      ctx.fillStyle = bottomGlowColor;
      ctx.beginPath();
      ctx.ellipse(cx, cy + ch * 0.25, cw * 0.62, ch * 0.72, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + cw * 0.34, cy + ch * 0.28, cw * 0.38, ch * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();

      // Main cloud body
      ctx.fillStyle = topColor;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw * 0.58, ch * 0.72, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - cw * 0.28, cy + ch * 0.14, cw * 0.36, ch * 0.54, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + cw * 0.3, cy + ch * 0.12, cw * 0.4, ch * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  // Helper: dramatic glowing sunset sun with soft volumetric rays
  const drawSunsetSun = (sunX: number, sunY: number, radius: number) => {
    // Wide outer warm atmospheric glow
    const outerGlow = ctx.createRadialGradient(sunX, sunY, radius * 0.25, sunX, sunY, radius * 5.8);
    outerGlow.addColorStop(0, "rgba(254, 243, 199, 0.92)");
    outerGlow.addColorStop(0.18, "rgba(251, 146, 60, 0.65)");
    outerGlow.addColorStop(0.45, "rgba(234, 88, 12, 0.28)");
    outerGlow.addColorStop(0.75, "rgba(190, 24, 93, 0.1)");
    outerGlow.addColorStop(1, "rgba(190, 24, 93, 0)");
    ctx.fillStyle = outerGlow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, radius * 5.8, 0, Math.PI * 2);
    ctx.fill();

    // Soft radiating volumetric light shafts fanning upward
    ctx.save();
    ctx.translate(sunX, sunY);
    for (let i = 0; i < 9; i++) {
      const ang = -Math.PI * 0.96 + (i / 8) * Math.PI * 0.92 + Math.sin(ambientTime * 0.25 + i) * 0.025;
      const len = Math.max(width, horizonY) * (0.65 + (i % 2) * 0.22);
      const rayGrad = ctx.createLinearGradient(0, 0, Math.cos(ang) * len, Math.sin(ang) * len);
      rayGrad.addColorStop(0, "rgba(254, 240, 138, 0.14)");
      rayGrad.addColorStop(1, "rgba(251, 146, 60, 0)");
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(ang - 0.045) * len, Math.sin(ang - 0.045) * len);
      ctx.lineTo(Math.cos(ang + 0.045) * len, Math.sin(ang + 0.045) * len);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Crisp layered sunset solar disc
    const discGrad = ctx.createLinearGradient(sunX, sunY - radius, sunX, sunY + radius);
    discGrad.addColorStop(0, "#fffbeb");
    discGrad.addColorStop(0.55, "#fde047");
    discGrad.addColorStop(1, "#f97316");
    ctx.fillStyle = discGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, radius, 0, Math.PI * 2);
    ctx.fill();

    // Subtle atmospheric cloud slice bands across lower solar disc
    ctx.fillStyle = "rgba(180, 56, 36, 0.22)";
    ctx.fillRect(sunX - radius * 1.15, sunY + radius * 0.22, radius * 2.3, Math.max(1.5, radius * 0.09));
    ctx.fillRect(sunX - radius * 1.15, sunY + radius * 0.48, radius * 2.3, Math.max(2, radius * 0.12));
  };

  // Helper: subtle flying birds drifting across sky
  const drawBirds = (count: number, color: string) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.lineCap = "round";
    for (let i = 0; i < count; i++) {
      const bx = ((width * 0.85 - ambientTime * (12 + i * 2.2) + i * 110 + 4000) % (width + 80)) - 40;
      const by = horizonY * (0.28 + (i % 3) * 0.1) + Math.sin(ambientTime * 2 + i) * 3;
      const wing = Math.sin(ambientTime * 5 + i * 1.7) * 3.2;
      ctx.beginPath();
      ctx.moveTo(bx - 6, by + wing);
      ctx.quadraticCurveTo(bx - 2, by - 3, bx, by);
      ctx.quadraticCurveTo(bx + 2, by - 3, bx + 6, by + wing);
      ctx.stroke();
    }
    ctx.restore();
  };

  // 1. MULTI-STOP RICH SKY GRADIENT
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  if (track.environment === "city-dusk") {
    skyGrad.addColorStop(0, "#0d0f26");
    skyGrad.addColorStop(0.28, "#291842");
    skyGrad.addColorStop(0.56, "#7e2249");
    skyGrad.addColorStop(0.8, "#d95d24");
    skyGrad.addColorStop(1, "#fcd34d");
  } else if (track.environment === "mountain-day") {
    skyGrad.addColorStop(0, "#0c4a6e");
    skyGrad.addColorStop(0.45, "#0284c7");
    skyGrad.addColorStop(0.78, "#7dd3fc");
    skyGrad.addColorStop(1, "#fef3c7");
  } else if (track.environment === "coastal") {
    skyGrad.addColorStop(0, "#134e4a");
    skyGrad.addColorStop(0.36, "#0f766e");
    skyGrad.addColorStop(0.7, "#fb923c");
    skyGrad.addColorStop(1, "#fde68a");
  } else {
    skyGrad.addColorStop(0, "#060814");
    skyGrad.addColorStop(0.55, "#151a33");
    skyGrad.addColorStop(0.88, "#312e81");
    skyGrad.addColorStop(1, "#4c1d95");
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, horizonY + 12);

  // Subtle high-altitude twinkling stars for dusk & night
  if (track.environment === "city-dusk" || track.environment === "night-circuit") {
    const starCount = track.environment === "night-circuit" ? 42 : 24;
    const maxStarY = track.environment === "night-circuit" ? horizonY - 18 : horizonY * 0.45;
    ctx.fillStyle = "#fffbeb";
    for (let i = 0; i < starCount; i++) {
      const sx = (i * 97 + i * i * 7 - cameraDistance * 0.1 + 4000) % width;
      const sy = (i * 43) % Math.max(20, maxStarY);
      const tw = 0.35 + (Math.sin(ambientTime * 2.1 + i * 1.3) * 0.5 + 0.5) * 0.65;
      ctx.globalAlpha = track.environment === "city-dusk" ? tw * 0.65 : tw;
      const sz = i % 5 === 0 ? 2.2 : 1.4;
      ctx.fillRect(sx, sy, sz, sz);
    }
    ctx.globalAlpha = 1;
  }

  // 2. SUN, CLOUDS & LAYERED PARALLAX MOUNTAIN LANDSCAPES
  const farScroll = cameraDistance * 1.25;
  const sunX = width * 0.66;

  if (track.environment === "city-dusk") {
    const sunRadius = isTallCanvas ? Math.min(54, width * 0.08) : Math.min(32, horizonY * 0.34);
    const sunY = horizonY - sunRadius * 0.92;
    drawSunsetSun(sunX, sunY, sunRadius);
    drawScenicClouds("rgba(59, 21, 58, 0.58)", "rgba(253, 186, 116, 0.48)", 5, 0.35);
    drawBirds(4, "rgba(30, 12, 32, 0.65)");

    // Layer 1: Distant purple-rose misty Alborz peaks behind sunset haze
    drawMountainLayer({
      scroll: farScroll * 0.45,
      baseY: horizonY + 4,
      minH: isTallCanvas ? 48 : 26,
      maxH: isTallCanvas ? 148 : 74,
      freq: 0.0055,
      seed: 1.2,
      fillTop: "#4c1d4b",
      fillBottom: "#8a2c47",
      rimColor: "#fb923c",
      rimAlpha: 0.5,
    });

    // Warm golden valley fog haze separating mountain layers
    const mist1 = ctx.createLinearGradient(0, horizonY - (isTallCanvas ? 75 : 40), 0, horizonY + 6);
    mist1.addColorStop(0, "rgba(251, 146, 60, 0)");
    mist1.addColorStop(1, "rgba(251, 146, 60, 0.28)");
    ctx.fillStyle = mist1;
    ctx.fillRect(0, horizonY - (isTallCanvas ? 75 : 40), width, isTallCanvas ? 82 : 46);

    // Layer 2: Dramatic mid-distance Zagros/Alborz peaks with sunlit amber rim
    drawMountainLayer({
      scroll: farScroll * 0.9,
      baseY: horizonY + 6,
      minH: isTallCanvas ? 28 : 16,
      maxH: isTallCanvas ? 98 : 50,
      freq: 0.009,
      seed: 4.8,
      fillTop: "#271635",
      fillBottom: "#171128",
      rimColor: "#f59e0b",
      rimAlpha: 0.62,
    });

    // Layer 3: Subtle Tehran skyline tucked gracefully along the foothills + Milad tower landmark
    ctx.fillStyle = "#120e21";
    const blockW = 46;
    const off = (farScroll * 1.4) % blockW;
    for (let x = -blockW; x < width + blockW; x += blockW) {
      const idx = Math.floor((x + farScroll * 1.4) / blockW);
      if (idx % 3 === 0) continue; // open gaps so mountain silhouettes breathe!
      const h = (isTallCanvas ? 20 : 12) + Math.abs(Math.cos(idx * 2.3)) * (isTallCanvas ? 38 : 22);
      const bx = x - off;
      ctx.fillRect(bx, horizonY - h + 6, blockW - 10, h + 4);
      ctx.fillStyle = "rgba(253, 224, 71, 0.45)";
      for (let wy = horizonY - h + 11; wy < horizonY; wy += 8) {
        if ((idx + wy) % 3 === 0) {
          ctx.fillRect(bx + 7, wy, 3.5, 2.5);
          ctx.fillRect(bx + 17, wy, 3.5, 2.5);
        }
      }
      ctx.fillStyle = "#120e21";
    }

    // Stylized tall observation tower silhouette against golden sunset
    const towerX = ((width * 1.15 - cameraDistance * 0.75) % (width + 260)) - 60;
    const tx = towerX < -60 ? towerX + width + 260 : towerX;
    const towerH = isTallCanvas ? 96 : 58;
    ctx.fillStyle = "#130f24";
    ctx.fillRect(tx - 3, horizonY - towerH, 6, towerH + 6);
    ctx.beginPath();
    ctx.ellipse(tx, horizonY - towerH * 0.76, isTallCanvas ? 16 : 12, isTallCanvas ? 8 : 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(tx - 1.5, horizonY - towerH - 11, 3, 12);

    // Near dark foothills framing highway
    drawMountainLayer({
      scroll: farScroll * 1.85,
      baseY: horizonY + 8,
      minH: 6,
      maxH: isTallCanvas ? 34 : 18,
      freq: 0.015,
      seed: 9.1,
      fillTop: "#141022",
      fillBottom: "#0a0814",
      rimColor: "#fb923c",
      rimAlpha: 0.25,
    });
  } else if (track.environment === "mountain-day") {
    const sunRadius = isTallCanvas ? 38 : 24;
    drawSunsetSun(width * 0.72, horizonY * 0.34, sunRadius);
    drawScenicClouds("rgba(255, 255, 255, 0.85)", "rgba(254, 243, 199, 0.65)", 5, 0.45);
    drawBirds(3, "rgba(15, 23, 42, 0.48)");

    // High snowy Alborz mountain peaks
    drawMountainLayer({
      scroll: farScroll * 0.55,
      baseY: horizonY + 6,
      minH: isTallCanvas ? 52 : 28,
      maxH: isTallCanvas ? 148 : 74,
      freq: 0.0065,
      seed: 2.4,
      fillTop: "#334155",
      fillBottom: "#64748b",
      rimColor: "#e0f2fe",
      rimAlpha: 0.65,
      snowCapColor: "rgba(248, 250, 252, 0.92)",
    });

    // Alpine morning mist
    const mist = ctx.createLinearGradient(0, horizonY - 45, 0, horizonY + 6);
    mist.addColorStop(0, "rgba(224, 242, 254, 0)");
    mist.addColorStop(1, "rgba(224, 242, 254, 0.34)");
    ctx.fillStyle = mist;
    ctx.fillRect(0, horizonY - 45, width, 52);

    // Mid green forested mountain foothills
    drawMountainLayer({
      scroll: farScroll * 1.1,
      baseY: horizonY + 8,
      minH: isTallCanvas ? 18 : 10,
      maxH: isTallCanvas ? 66 : 36,
      freq: 0.011,
      seed: 6.2,
      fillTop: "#14532d",
      fillBottom: "#064e3b",
      rimColor: "#86efac",
      rimAlpha: 0.25,
    });
  } else if (track.environment === "coastal") {
    const sunRadius = isTallCanvas ? 42 : 25;
    const sunY = horizonY - (isTallCanvas ? 30 : 20);
    drawSunsetSun(sunX, sunY, sunRadius);
    drawScenicClouds("rgba(124, 45, 18, 0.35)", "rgba(253, 224, 71, 0.55)", 4, 0.3);
    drawBirds(3, "rgba(255,255,255,0.65)");

    // Distant coastal island headland silhouette
    drawMountainLayer({
      scroll: farScroll * 0.4,
      baseY: horizonY - (isTallCanvas ? 28 : 18),
      minH: 4,
      maxH: isTallCanvas ? 42 : 24,
      freq: 0.0045,
      seed: 3.1,
      fillTop: "#115e59",
      fillBottom: "#0f766e",
      rimColor: "#fdba74",
      rimAlpha: 0.45,
    });

    // Shimmering Persian Gulf water band reflecting golden sunset
    const seaH = isTallCanvas ? 42 : 26;
    const seaGrad = ctx.createLinearGradient(0, horizonY - seaH, 0, horizonY + 8);
    seaGrad.addColorStop(0, "#0284c7");
    seaGrad.addColorStop(0.55, "#0d9488");
    seaGrad.addColorStop(1, "#0f766e");
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, horizonY - seaH, width, seaH + 8);

    // Sun reflection path dancing on waves
    for (let i = 0; i < 12; i++) {
      const ratio = i / 11;
      const wy = horizonY - seaH + 4 + ratio * (seaH - 4);
      const waveW = 18 + ratio * 64 + Math.sin(ambientTime * 3 + i) * 8;
      ctx.fillStyle = `rgba(254, 240, 138, ${0.55 - ratio * 0.25})`;
      ctx.fillRect(sunX - waveW * 0.5, wy, waveW, 2.2);
    }
  } else {
    // Night circuit with distant dark mountains behind stadium floodlights
    drawMountainLayer({
      scroll: farScroll * 0.6,
      baseY: horizonY + 6,
      minH: isTallCanvas ? 22 : 12,
      maxH: isTallCanvas ? 76 : 40,
      freq: 0.007,
      seed: 5.5,
      fillTop: "#1e1b4b",
      fillBottom: "#0f172a",
      rimColor: "#818cf8",
      rimAlpha: 0.3,
    });

    // Grandstand silhouette
    ctx.fillStyle = "#0b1120";
    ctx.fillRect(0, horizonY - 22, width, 30);

    const step = 180;
    const off = (cameraDistance * 3.2) % step;
    for (let x = -step; x < width + step; x += step) {
      const px = x - off;
      ctx.fillStyle = "#334155";
      ctx.fillRect(px, horizonY - 64, 5, 70);
      ctx.fillStyle = "#e0f2fe";
      ctx.shadowColor = "#38bdf8";
      ctx.shadowBlur = 16;
      ctx.fillRect(px - 10, horizonY - 68, 25, 8);
      ctx.shadowBlur = 0;

      const cone = ctx.createLinearGradient(px, horizonY - 60, px, roadBottom);
      cone.addColorStop(0, "rgba(186, 230, 253, 0.16)");
      cone.addColorStop(1, "rgba(186, 230, 253, 0)");
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(px - 8, horizonY - 60);
      ctx.lineTo(px + 14, horizonY - 60);
      ctx.lineTo(px + 75, roadBottom);
      ctx.lineTo(px - 65, roadBottom);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 3. NEAR SHOULDER PROPS (Lamps with warm light pools / Pines / Palms)
  const propStep = track.environment === "coastal" ? 130 : 120;
  const propScroll = (cameraDistance * pxPerMeter * 0.55) % propStep;
  for (let x = -propStep; x <= width + propStep; x += propStep) {
    const px = x - propScroll;
    if (track.environment === "city-dusk") {
      // Soft glowing sunset lamp halo
      const halo = ctx.createRadialGradient(px - 11, horizonY - 38, 1, px - 11, horizonY - 38, 26);
      halo.addColorStop(0, "rgba(254, 240, 138, 0.7)");
      halo.addColorStop(1, "rgba(251, 146, 60, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(px - 11, horizonY - 38, 26, 0, Math.PI * 2);
      ctx.fill();

      // Modern highway street lamp
      ctx.fillStyle = "#1f2937";
      ctx.fillRect(px, horizonY - 40, 3, 50);
      ctx.fillRect(px - 12, horizonY - 40, 15, 2.5);
      ctx.fillStyle = "#fef9c3";
      ctx.beginPath();
      ctx.arc(px - 11, horizonY - 38, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (track.environment === "mountain-day") {
      // Layered alpine pine tree
      ctx.fillStyle = "#451a03";
      ctx.fillRect(px - 2, horizonY - 6, 4, 14);
      ctx.fillStyle = "#14532d";
      ctx.beginPath();
      ctx.moveTo(px, horizonY - 40);
      ctx.lineTo(px - 14, horizonY - 12);
      ctx.lineTo(px + 14, horizonY - 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#166534";
      ctx.beginPath();
      ctx.moveTo(px, horizonY - 46);
      ctx.lineTo(px - 10, horizonY - 22);
      ctx.lineTo(px + 10, horizonY - 22);
      ctx.closePath();
      ctx.fill();
    } else if (track.environment === "coastal") {
      // Palm tree silhouetted against sunset
      ctx.strokeStyle = "#2b1710";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(px, horizonY + 8);
      ctx.quadraticCurveTo(px - 8, horizonY - 18, px + 4, horizonY - 42);
      ctx.stroke();
      ctx.strokeStyle = "#14532d";
      ctx.lineWidth = 2.6;
      for (const ang of [-2.4, -1.6, -0.7, 0.2, 0.9]) {
        ctx.beginPath();
        ctx.moveTo(px + 4, horizonY - 42);
        ctx.quadraticCurveTo(
          px + 4 + Math.cos(ang) * 16,
          horizonY - 48 + Math.sin(ang) * 6,
          px + 4 + Math.cos(ang) * 26,
          horizonY - 34 + Math.sin(ang) * 12
        );
        ctx.stroke();
      }
    }
  }

  // 4. ROAD SHOULDER / CURB
  ctx.fillStyle = track.environment === "coastal" ? "#d6b888" : "#334155";
  ctx.fillRect(0, horizonY, width, 10);
  if (track.environment === "night-circuit") {
    const curbW = 28;
    const curbOff = (cameraDistance * pxPerMeter) % (curbW * 2);
    for (let x = -curbW * 2; x < width + curbW * 2; x += curbW) {
      const idx = Math.floor((x + curbOff) / curbW);
      ctx.fillStyle = idx % 2 === 0 ? "#dc2626" : "#f8fafc";
      ctx.fillRect(x - (curbOff % curbW), horizonY + 1, curbW, 8);
    }
  } else {
    // Metallic highway guardrail
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(0, horizonY + 2, width, 3);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(0, horizonY + 5, width, 3);
  }

  // 5. MULTI-LANE ASPHALT HIGHWAY
  const roadGrad = ctx.createLinearGradient(0, roadTop, 0, roadBottom);
  roadGrad.addColorStop(0, track.environment === "city-dusk" ? "#261e2e" : "#1f2430");
  roadGrad.addColorStop(0.5, track.environment === "city-dusk" ? "#2a2433" : "#262c3a");
  roadGrad.addColorStop(1, "#171b26");
  ctx.fillStyle = roadGrad;
  ctx.fillRect(0, roadTop, width, roadHeight);

  // Warm sunset / horizon light sheen reflected across the asphalt!
  if (track.environment === "city-dusk" || track.environment === "coastal") {
    const sheen = ctx.createRadialGradient(
      sunX,
      roadTop + 10,
      20,
      sunX,
      roadTop + roadHeight * 0.35,
      width * 0.55
    );
    sheen.addColorStop(0, "rgba(251, 146, 60, 0.2)");
    sheen.addColorStop(0.45, "rgba(245, 158, 11, 0.08)");
    sheen.addColorStop(1, "rgba(245, 158, 11, 0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, roadTop, width, roadHeight);
  }

  // Subtle asphalt grain streaks moving with speed
  ctx.fillStyle = "rgba(255,255,255,0.035)";
  const dashBase = (cameraDistance * pxPerMeter) % 90;
  for (let i = 0; i < 16; i++) {
    const gx = ((i * 110 - dashBase * 2 + 4000) % width);
    const gy = roadTop + ((i * 37) % Math.max(20, roadHeight - 6));
    ctx.fillRect(gx, gy, 24, 1.5);
  }

  // 4 Lane Dividers
  const laneCount = 4;
  const laneH = roadHeight / laneCount;
  const dashLen = 36;
  const gapLen = 40;
  const totalDash = dashLen + gapLen;
  const dashOff = (cameraDistance * pxPerMeter) % totalDash;

  for (let l = 1; l < laneCount; l++) {
    const ly = roadTop + laneH * l;
    ctx.fillStyle = "rgba(226, 232, 240, 0.38)";
    for (let x = -totalDash; x < width + totalDash; x += totalDash) {
      ctx.fillRect(x - dashOff, ly - 1.5, dashLen, 3);
    }
  }

  // Bottom solid road edge line
  ctx.fillStyle = "rgba(245, 158, 11, 0.6)";
  ctx.fillRect(0, roadBottom - 4, width, 3);

  // 6. REAL START LINE (distance = 0) & FINISH LINE (distance = track.lengthMeters)
  const drawGateLine = (worldMeters: number, isFinish: boolean) => {
    const screenX = playerAnchorX + (worldMeters - cameraDistance) * pxPerMeter;
    if (screenX < -120 || screenX > width + 120) return;

    // Painted asphalt checkerboard across all 4 lanes
    const cell = 12;
    const cols = isFinish ? 3 : 2;
    const rows = Math.ceil(roadHeight / cell);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle =
          (r + c) % 2 === 0
            ? "#f8fafc"
            : isFinish
            ? "#0f172a"
            : "#f59e0b";
        ctx.fillRect(screenX + c * cell - cols * cell * 0.5, roadTop + r * cell, cell, cell);
      }
    }

    // Overhead Start / Finish truss gantry banner
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(screenX - 4, horizonY - 58, 8, 66);

    const bannerW = isFinish ? 92 : 84;
    ctx.fillStyle = isFinish ? "#0f172a" : "#1e293b";
    ctx.strokeStyle = isFinish ? "#fbbf24" : "#10b981";
    ctx.lineWidth = 2;
    roundedRectPath(ctx, screenX - bannerW * 0.5, horizonY - 72, bannerW, 24, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isFinish ? "#fbbf24" : "#34d399";
    ctx.font = "800 12px Vazirmatn, Tahoma, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(isFinish ? "خط پایان" : "خط شروع", screenX, horizonY - 59.5);
  };

  drawGateLine(0, false);
  drawGateLine(track.lengthMeters, true);

  // 7. DRAW PARTICLES BEHIND CARS (dust/smoke/sparks)
  for (const p of effects.particles) {
    if (p.kind === "confetti") continue;
    const alpha = 1 - p.life / p.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 8. DRAW ALL RACER CARS (ordered top lane -> bottom lane for correct perspective overlap)
  const orderedRacers = [...racers].sort((a, b) => a.lane - b.lane);
  const carScale = Math.max(0.62, Math.min(0.95, laneH / 46));

  for (const r of orderedRacers) {
    const laneCenterY = roadTop + laneH * r.lane + laneH * 0.52;
    const screenX = playerAnchorX + (r.distance - cameraDistance) * pxPerMeter;
    // Skip cars way off-screen for performance
    if (screenX < -160 || screenX > width + 180) continue;

    drawSideCar(
      ctx,
      screenX,
      laneCenterY,
      carScale,
      r.carSpec.bodyStyle,
      r.paint,
      r.rimId,
      r.wheelAngle,
      r.isBraking,
      r.boostTimer > 0,
      isNight,
      r.isPlayer ? "شما" : r.name,
      r.isPlayer
    );
  }

  // 9. HIGH-SPEED WIND LINES when player drives fast!
  const player = racers.find((r) => r.isPlayer);
  if (player && player.speed * 3.6 > 150) {
    const intensity = Math.min(1, (player.speed * 3.6 - 150) / 140);
    ctx.strokeStyle = `rgba(255,255,255,${0.22 * intensity})`;
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) {
      const ly = roadTop + ((i * 53 + ambientTime * 20) % roadHeight);
      const lx = width - ((ambientTime * 1400 + i * 240) % (width + 200));
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx - 45 - intensity * 45, ly);
      ctx.stroke();
    }
  }

  // 10. CELEBRATION CONFETTI ON FINISH
  for (const p of effects.particles) {
    if (p.kind !== "confetti") continue;
    const alpha = 1 - p.life / p.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.life * 6);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size * 0.5, -p.size * 0.35, p.size, p.size * 0.7);
    ctx.restore();
  }

  // 11. COUNTDOWN TRAFFIC LIGHTS AT START (compact, atmospheric!)
  if (countdownValue !== null && countdownValue >= 0) {
    const boxW = 132;
    const boxH = 44;
    const bx = width * 0.5 - boxW * 0.5;
    const by = 14;
    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 1.5;
    roundedRectPath(ctx, bx, by, boxW, boxH, 12);
    ctx.fill();
    ctx.stroke();

    const lights = [
      { active: countdownValue <= 3 && countdownValue > 0, color: "#ef4444" },
      { active: countdownValue <= 2 && countdownValue > 0, color: "#f59e0b" },
      { active: countdownValue === 0, color: "#10b981" },
    ];
    lights.forEach((l, i) => {
      const lx = bx + 28 + i * 38;
      const ly = by + boxH * 0.5;
      ctx.beginPath();
      ctx.arc(lx, ly, 11, 0, Math.PI * 2);
      ctx.fillStyle = l.active ? l.color : "#1e293b";
      if (l.active) {
        ctx.shadowColor = l.color;
        ctx.shadowBlur = 16;
      }
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255,255,255,0.2)";
      ctx.lineWidth = 1;
      ctx.stroke();
    });
  }

  ctx.restore();
}
