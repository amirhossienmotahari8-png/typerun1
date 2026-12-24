import { CarBodyStyle, PaintColor, RimId } from "./types";

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface Face {
  verts: Vec3[];
  color: string;
  stroke?: string;
  isGlass?: boolean;
  isLight?: "head" | "tail" | "brake";
  shininess?: number;
  priority?: number;
}

function rotateY(v: Vec3, angle: number): Vec3 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return {
    x: v.x * c + v.z * s,
    y: v.y,
    z: -v.x * s + v.z * c,
  };
}

function rotateX(v: Vec3, angle: number): Vec3 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return {
    x: v.x,
    y: v.y * c - v.z * s,
    z: v.y * s + v.z * c,
  };
}

function normalize(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function sub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, "$1$1") : clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function shadeColor(hex: string, factor: number, spec = 0): string {
  const [r, g, b] = hexToRgb(hex);
  const rr = Math.min(255, Math.max(0, Math.round(r * factor + 255 * spec)));
  const gg = Math.min(255, Math.max(0, Math.round(g * factor + 255 * spec)));
  const bb = Math.min(255, Math.max(0, Math.round(b * factor + 255 * spec)));
  return `rgb(${rr},${gg},${bb})`;
}

/**
 * Defines a 2D longitudinal silhouette (x = length from rear to front, y = height up)
 * and extrudes it across half-width `w`, with slight upper cabin taper!
 */
interface CarDims {
  length: number;
  width: number;
  hoodH: number;
  cabinH: number;
  deckH: number;
  rearX: number;
  rearGlassX: number;
  roofRearX: number;
  roofFrontX: number;
  frontGlassX: number;
  noseX: number;
  spoilerH: number;
  wheelRadius: number;
  frontWheelX: number;
  rearWheelX: number;
}

function getCarDims(style: CarBodyStyle): CarDims {
  switch (style) {
    case "hatchback":
      return {
        length: 3.9,
        width: 1.72,
        hoodH: 0.72,
        cabinH: 1.38,
        deckH: 0.85,
        rearX: -1.85,
        rearGlassX: -1.78,
        roofRearX: -1.35,
        roofFrontX: 0.35,
        frontGlassX: 0.95,
        noseX: 1.9,
        spoilerH: 0.06,
        wheelRadius: 0.34,
        frontWheelX: 1.24,
        rearWheelX: -1.24,
      };
    case "sedan":
      return {
        length: 4.35,
        width: 1.76,
        hoodH: 0.72,
        cabinH: 1.32,
        deckH: 0.76,
        rearX: -2.15,
        rearGlassX: -1.45,
        roofRearX: -0.95,
        roofFrontX: 0.32,
        frontGlassX: 1.0,
        noseX: 2.15,
        spoilerH: 0.08,
        wheelRadius: 0.35,
        frontWheelX: 1.34,
        rearWheelX: -1.32,
      };
    case "coupe":
      return {
        length: 4.35,
        width: 1.84,
        hoodH: 0.68,
        cabinH: 1.22,
        deckH: 0.72,
        rearX: -2.15,
        rearGlassX: -1.62,
        roofRearX: -0.92,
        roofFrontX: 0.25,
        frontGlassX: 0.92,
        noseX: 2.2,
        spoilerH: 0.16,
        wheelRadius: 0.36,
        frontWheelX: 1.35,
        rearWheelX: -1.32,
      };
    case "muscle":
      return {
        length: 4.6,
        width: 1.96,
        hoodH: 0.76,
        cabinH: 1.24,
        deckH: 0.78,
        rearX: -2.28,
        rearGlassX: -1.52,
        roofRearX: -0.82,
        roofFrontX: 0.2,
        frontGlassX: 0.85,
        noseX: 2.3,
        spoilerH: 0.18,
        wheelRadius: 0.38,
        frontWheelX: 1.44,
        rearWheelX: -1.4,
      };
    case "supercar":
      return {
        length: 4.55,
        width: 2.02,
        hoodH: 0.6,
        cabinH: 1.1,
        deckH: 0.68,
        rearX: -2.25,
        rearGlassX: -1.5,
        roofRearX: -0.6,
        roofFrontX: 0.28,
        frontGlassX: 1.05,
        noseX: 2.3,
        spoilerH: 0.25,
        wheelRadius: 0.37,
        frontWheelX: 1.4,
        rearWheelX: -1.38,
      };
    case "hypercar":
      return {
        length: 4.7,
        width: 2.1,
        hoodH: 0.56,
        cabinH: 1.04,
        deckH: 0.7,
        rearX: -2.35,
        rearGlassX: -1.58,
        roofRearX: -0.5,
        roofFrontX: 0.32,
        frontGlassX: 1.12,
        noseX: 2.36,
        spoilerH: 0.32,
        wheelRadius: 0.38,
        frontWheelX: 1.46,
        rearWheelX: -1.44,
      };
  }
}

function buildCarFaces(dims: CarDims, paintHex: string): Face[] {
  const faces: Face[] = [];
  const hw = dims.width * 0.5;
  const hwt = hw * 0.78; // top cabin taper
  const base = 0.24; // ground clearance

  const addQuad = (
    p1: Vec3,
    p2: Vec3,
    p3: Vec3,
    p4: Vec3,
    color: string,
    extra: Partial<Face> = {}
  ) => {
    faces.push({ verts: [p1, p2, p3, p4], color, ...extra });
  };

  // Lower body profile (left/right mirror across z)
  const lowerPts: [number, number][] = [
    [dims.rearX, base],
    [dims.noseX, base],
    [dims.noseX + 0.05, base + 0.22],
    [dims.noseX - 0.14, dims.hoodH],
    [dims.frontGlassX, dims.hoodH + 0.04],
    [dims.rearGlassX, dims.deckH],
    [dims.rearX + 0.06, dims.deckH - 0.05],
    [dims.rearX - 0.04, base + 0.22],
  ];

  // Add side panels
  for (const side of [-1, 1]) {
    const z = side * hw;
    const verts = lowerPts.map(([x, y]) => ({ x, y, z }));
    if (side === -1) verts.reverse();
    faces.push({ verts, color: paintHex, shininess: 0.45 });
  }

  // Front fascia / bumper / hood / deck / rear fascia
  for (let i = 0; i < lowerPts.length; i++) {
    const a = lowerPts[i];
    const b = lowerPts[(i + 1) % lowerPts.length];
    addQuad(
      { x: a[0], y: a[1], z: -hw },
      { x: b[0], y: b[1], z: -hw },
      { x: b[0], y: b[1], z: hw },
      { x: a[0], y: a[1], z: hw },
      i === 0 ? "#11131a" : paintHex,
      { shininess: i >= 2 && i <= 5 ? 0.65 : 0.25 }
    );
  }

  // Upper Cabin Glass House
  const cabinPts: [number, number][] = [
    [dims.rearGlassX, dims.deckH],
    [dims.frontGlassX, dims.hoodH + 0.04],
    [dims.roofFrontX, dims.cabinH],
    [dims.roofRearX, dims.cabinH],
  ];

  // Cabin left & right windows
  for (const side of [-1, 1]) {
    const zBot = side * (hw * 0.94);
    const zTop = side * hwt;
    const v1 = { x: cabinPts[0][0], y: cabinPts[0][1], z: zBot };
    const v2 = { x: cabinPts[1][0], y: cabinPts[1][1], z: zBot };
    const v3 = { x: cabinPts[2][0], y: cabinPts[2][1], z: zTop };
    const v4 = { x: cabinPts[3][0], y: cabinPts[3][1], z: zTop };
    faces.push({
      verts: side === -1 ? [v4, v3, v2, v1] : [v1, v2, v3, v4],
      color: "#0f172a",
      isGlass: true,
      shininess: 0.9,
      priority: 1,
    });
  }

  // Windshield (front glass)
  addQuad(
    { x: cabinPts[1][0], y: cabinPts[1][1], z: -hw * 0.94 },
    { x: cabinPts[2][0], y: cabinPts[2][1], z: -hwt },
    { x: cabinPts[2][0], y: cabinPts[2][1], z: hwt },
    { x: cabinPts[1][0], y: cabinPts[1][1], z: hw * 0.94 },
    "#0f172a",
    { isGlass: true, shininess: 0.95, priority: 1 }
  );

  // Rear window
  addQuad(
    { x: cabinPts[3][0], y: cabinPts[3][1], z: -hwt },
    { x: cabinPts[0][0], y: cabinPts[0][1], z: -hw * 0.94 },
    { x: cabinPts[0][0], y: cabinPts[0][1], z: hw * 0.94 },
    { x: cabinPts[3][0], y: cabinPts[3][1], z: hwt },
    "#0f172a",
    { isGlass: true, shininess: 0.85, priority: 1 }
  );

  // Roof
  addQuad(
    { x: cabinPts[3][0], y: cabinPts[3][1], z: -hwt },
    { x: cabinPts[2][0], y: cabinPts[2][1], z: -hwt },
    { x: cabinPts[2][0], y: cabinPts[2][1], z: hwt },
    { x: cabinPts[3][0], y: cabinPts[3][1], z: hwt },
    paintHex,
    { shininess: 0.85, priority: 1 }
  );

  // Headlights (front left & right)
  for (const side of [-1, 1]) {
    const zIn = side * (hw * 0.42);
    const zOut = side * (hw * 0.88);
    addQuad(
      { x: dims.noseX + 0.02, y: base + 0.25, z: Math.min(zIn, zOut) },
      { x: dims.noseX + 0.02, y: base + 0.25, z: Math.max(zIn, zOut) },
      { x: dims.noseX - 0.06, y: dims.hoodH - 0.06, z: Math.max(zIn, zOut) },
      { x: dims.noseX - 0.06, y: dims.hoodH - 0.06, z: Math.min(zIn, zOut) },
      "#FEF08A",
      { isLight: "head", priority: 2 }
    );
  }

  // Front grille
  addQuad(
    { x: dims.noseX + 0.055, y: base + 0.08, z: -hw * 0.46 },
    { x: dims.noseX + 0.055, y: base + 0.08, z: hw * 0.46 },
    { x: dims.noseX + 0.02, y: base + 0.34, z: hw * 0.46 },
    { x: dims.noseX + 0.02, y: base + 0.34, z: -hw * 0.46 },
    "#0f172a",
    { priority: 2 }
  );

  // Taillights (rear left & right)
  for (const side of [-1, 1]) {
    const zIn = side * (hw * 0.42);
    const zOut = side * (hw * 0.9);
    addQuad(
      { x: dims.rearX - 0.03, y: base + 0.28, z: Math.max(zIn, zOut) },
      { x: dims.rearX - 0.03, y: base + 0.28, z: Math.min(zIn, zOut) },
      { x: dims.rearX + 0.02, y: dims.deckH - 0.12, z: Math.min(zIn, zOut) },
      { x: dims.rearX + 0.02, y: dims.deckH - 0.12, z: Math.max(zIn, zOut) },
      "#EF4444",
      { isLight: "tail", priority: 2 }
    );
  }

  // Rear sporty diffuser & dual exhaust tips
  addQuad(
    { x: dims.rearX - 0.05, y: base + 0.04, z: hw * 0.62 },
    { x: dims.rearX - 0.05, y: base + 0.04, z: -hw * 0.62 },
    { x: dims.rearX - 0.02, y: base + 0.24, z: -hw * 0.62 },
    { x: dims.rearX - 0.02, y: base + 0.24, z: hw * 0.62 },
    "#11131a",
    { priority: 2 }
  );

  // Rear Wing Spoiler (if sporty!)
  if (dims.spoilerH > 0.1) {
    const wingY = dims.deckH + dims.spoilerH;
    const wingX1 = dims.rearX - 0.04;
    const wingX2 = dims.rearX + 0.34;
    addQuad(
      { x: wingX1, y: wingY, z: -hw * 0.88 },
      { x: wingX2, y: wingY - 0.02, z: -hw * 0.88 },
      { x: wingX2, y: wingY - 0.02, z: hw * 0.88 },
      { x: wingX1, y: wingY, z: hw * 0.88 },
      "#18181b",
      { shininess: 0.7, priority: 3 }
    );
    // Struts
    for (const side of [-0.55, 0.55]) {
      const zs = side * hw;
      addQuad(
        { x: dims.rearX + 0.1, y: dims.deckH - 0.02, z: zs },
        { x: dims.rearX + 0.24, y: dims.deckH - 0.02, z: zs },
        { x: dims.rearX + 0.24, y: wingY, z: zs },
        { x: dims.rearX + 0.08, y: wingY, z: zs },
        "#09090b",
        { priority: 2 }
      );
    }
  }

  return faces;
}

function drawRimPattern2D(
  ctx: CanvasRenderingContext2D,
  r: number,
  rimId: RimId,
  spinAngle: number
) {
  ctx.save();
  ctx.rotate(spinAngle);

  const rimColor =
    rimId === "chrome"
      ? "#f8fafc"
      : rimId === "carbon"
      ? "#334155"
      : rimId === "honeycomb"
      ? "#d4d4d8"
      : "#cbd5e1";

  const hubAccent =
    rimId === "carbon" ? "#f59e0b" : rimId === "chrome" ? "#94a3b8" : "#1e293b";

  // Dark inner barrel
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.fillStyle = "#090d16";
  ctx.fill();

  // Outer lip ring
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.lineWidth = Math.max(1.5, r * 0.12);
  ctx.strokeStyle = rimId === "chrome" ? "#ffffff" : "#94a3b8";
  ctx.stroke();

  // Brake caliper peeking through
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.48, -0.6, 0.75);
  ctx.lineWidth = r * 0.18;
  ctx.strokeStyle = "#dc2626";
  ctx.stroke();

  // Spokes
  ctx.strokeStyle = rimColor;
  if (rimId === "sport5") {
    ctx.lineWidth = Math.max(1.8, r * 0.14);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r * 0.68, Math.sin(a) * r * 0.68);
      ctx.stroke();
    }
  } else if (rimId === "turbine") {
    ctx.lineWidth = Math.max(1.5, r * 0.1);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.18, Math.sin(a) * r * 0.18);
      ctx.quadraticCurveTo(
        Math.cos(a + 0.45) * r * 0.42,
        Math.sin(a + 0.45) * r * 0.42,
        Math.cos(a + 0.25) * r * 0.69,
        Math.sin(a + 0.25) * r * 0.69
      );
      ctx.stroke();
    }
  } else if (rimId === "honeycomb") {
    ctx.lineWidth = Math.max(1.2, r * 0.08);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.14, Math.sin(a) * r * 0.14);
      ctx.lineTo(Math.cos(a + 0.22) * r * 0.68, Math.sin(a + 0.22) * r * 0.68);
      ctx.moveTo(Math.cos(a) * r * 0.14, Math.sin(a) * r * 0.14);
      ctx.lineTo(Math.cos(a - 0.22) * r * 0.68, Math.sin(a - 0.22) * r * 0.68);
      ctx.stroke();
    }
  } else if (rimId === "carbon") {
    ctx.lineWidth = Math.max(2, r * 0.15);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r * 0.68, Math.sin(a) * r * 0.68);
      ctx.stroke();
    }
  } else {
    // chrome 12-spoke
    ctx.lineWidth = Math.max(1, r * 0.07);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r * 0.68, Math.sin(a) * r * 0.68);
      ctx.stroke();
    }
  }

  // Center nut / hub
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
  ctx.fillStyle = hubAccent;
  ctx.fill();
  ctx.restore();
}

export function renderGarageTurntable(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  bodyStyle: CarBodyStyle,
  paint: PaintColor,
  rimId: RimId,
  yaw: number,
  pitch = 0.24,
  wheelSpin = 0
): void {
  ctx.clearRect(0, 0, width, height);

  // Studio background gradient
  const bg = ctx.createRadialGradient(
    width * 0.5,
    height * 0.36,
    20,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.72
  );
  bg.addColorStop(0, "#2b3245");
  bg.addColorStop(0.55, "#191e2c");
  bg.addColorStop(1, "#0f121b");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Ambient overhead light beam
  const beam = ctx.createLinearGradient(width * 0.5, 0, width * 0.5, height * 0.7);
  beam.addColorStop(0, "rgba(255, 255, 255, 0.14)");
  beam.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(width * 0.28, 0);
  ctx.lineTo(width * 0.72, 0);
  ctx.lineTo(width * 0.9, height * 0.72);
  ctx.lineTo(width * 0.1, height * 0.72);
  ctx.closePath();
  ctx.fill();

  const cx = width * 0.5;
  const cy = height * 0.62;
  const scale = Math.min(width, height * 1.45) * 0.195;
  const camDist = 8.4;

  const project = (v: Vec3): { x: number; y: number; z: number; factor: number } => {
    const r1 = rotateY(v, yaw);
    const r2 = rotateX(r1, -pitch);
    const z = r2.z + camDist;
    const factor = camDist / Math.max(1.2, z);
    return {
      x: cx + r2.x * scale * factor,
      y: cy - r2.y * scale * factor,
      z: r2.z,
      factor,
    };
  };

  // Studio turntable platform disk
  const discRx = scale * 2.75;
  const discRy = scale * 0.68;
  ctx.save();
  ctx.translate(cx, cy + scale * 0.22);

  // Outer golden glow ring
  const glow = ctx.createRadialGradient(0, 0, discRx * 0.4, 0, 0, discRx * 1.08);
  glow.addColorStop(0, "rgba(245, 158, 11, 0.18)");
  glow.addColorStop(0.85, "rgba(245, 158, 11, 0.08)");
  glow.addColorStop(1, "rgba(245, 158, 11, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(0, 0, discRx * 1.15, discRy * 1.35, 0, 0, Math.PI * 2);
  ctx.fill();

  // Turntable body edge
  ctx.beginPath();
  ctx.ellipse(0, 12, discRx, discRy, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#0b0e16";
  ctx.fill();

  // Turntable top surface
  const topGrad = ctx.createRadialGradient(0, -10, 10, 0, 0, discRx);
  topGrad.addColorStop(0, "#333a4f");
  topGrad.addColorStop(0.7, "#1a1f2e");
  topGrad.addColorStop(1, "#0f131f");
  ctx.beginPath();
  ctx.ellipse(0, 0, discRx, discRy, 0, 0, Math.PI * 2);
  ctx.fillStyle = topGrad;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(245, 158, 11, 0.55)";
  ctx.stroke();

  // Inner concentric degree ticks
  ctx.save();
  ctx.scale(1, discRy / discRx);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2 + yaw;
    const len = i % 3 === 0 ? 12 : 6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (discRx - 18), Math.sin(a) * (discRx - 18));
    ctx.lineTo(Math.cos(a) * (discRx - 18 + len), Math.sin(a) * (discRx - 18 + len));
    ctx.strokeStyle = i % 9 === 0 ? "#fbbf24" : "rgba(255,255,255,0.2)";
    ctx.lineWidth = i % 9 === 0 ? 2.5 : 1;
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();

  // Car ground soft contact shadow
  ctx.save();
  ctx.translate(cx, cy + scale * 0.14);
  ctx.rotate(Math.sin(yaw) * 0.08);
  const sh = ctx.createRadialGradient(0, 0, 10, 0, 0, scale * 2.25);
  sh.addColorStop(0, "rgba(0,0,0,0.72)");
  sh.addColorStop(0.7, "rgba(0,0,0,0.28)");
  sh.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.ellipse(0, 0, scale * (1.35 + Math.abs(Math.cos(yaw)) * 0.9), scale * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const dims = getCarDims(bodyStyle);
  const faces = buildCarFaces(dims, paint.hex);
  const lightDir = normalize({ x: 0.45, y: 0.82, z: -0.35 });

  // Prepare 3D wheels
  const wheelDefs: Vec3[] = [
    { x: dims.frontWheelX, y: dims.wheelRadius, z: dims.width * 0.5 },
    { x: dims.frontWheelX, y: dims.wheelRadius, z: -dims.width * 0.5 },
    { x: dims.rearWheelX, y: dims.wheelRadius, z: dims.width * 0.5 },
    { x: dims.rearWheelX, y: dims.wheelRadius, z: -dims.width * 0.5 },
  ];

  // Collect renderables (car faces + wheels) sorted by depth z (far -> near)
  type RenderItem = {
    depth: number;
    draw: () => void;
  };
  const renderList: RenderItem[] = [];

  for (const face of faces) {
    const transformed = face.verts.map((v) => {
      const r1 = rotateY(v, yaw);
      return rotateX(r1, -pitch);
    });
    const avgZ = transformed.reduce((sum, v) => sum + v.z, 0) / transformed.length;

    // Normal in camera space
    const e1 = sub(transformed[1], transformed[0]);
    const e2 = sub(transformed[2], transformed[0]);
    const normal = normalize(cross(e1, e2));

    // Shading against directional studio light
    const lightTransformed = normalize(rotateX(rotateY(lightDir, 0), 0));
    const ndl = Math.max(0, Math.abs(dot(normal, lightTransformed)));
    const ambient = 0.42;
    const diffuse = ndl * 0.55;
    const spec =
      face.shininess && normal.z < 0.2
        ? Math.pow(Math.max(0, dot(normal, normalize({ x: 0.2, y: 0.72, z: -0.7 }))), 8) *
          face.shininess *
          0.42
        : 0;

    const projPts = face.verts.map(project);
    const draw = () => {
      ctx.beginPath();
      projPts.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();

      if (face.isLight === "head") {
        ctx.fillStyle = "#fef08a";
        ctx.shadowColor = "#fef08a";
        ctx.shadowBlur = 14;
      } else if (face.isLight === "tail") {
        ctx.fillStyle = "#ef4444";
        ctx.shadowColor = "#ef4444";
        ctx.shadowBlur = 12;
      } else if (face.isGlass) {
        ctx.fillStyle = shadeColor("#1e293b", ambient + diffuse * 0.8, spec * 1.4);
        ctx.shadowBlur = 0;
      } else {
        ctx.fillStyle = shadeColor(face.color, ambient + diffuse, spec);
        ctx.shadowBlur = 0;
      }
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.strokeStyle = face.isGlass ? "rgba(148,163,184,0.35)" : "rgba(0,0,0,0.18)";
      ctx.lineWidth = 0.9;
      ctx.stroke();
    };

    renderList.push({ depth: avgZ - (face.priority ?? 0) * 0.08, draw });
  }

  // Push wheel items
  for (const w of wheelDefs) {
    const centerT = rotateX(rotateY(w, yaw), -pitch);
    const proj = project(w);
    const facingZ = Math.abs(Math.sin(yaw));
    const r = dims.wheelRadius * scale * proj.factor;
    const rx = Math.max(r * 0.28, r * Math.abs(Math.cos(yaw)));

    const draw = () => {
      ctx.save();
      ctx.translate(proj.x, proj.y);
      // Tire rubber body
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, r, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#111318";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#272b36";
      ctx.stroke();

      // Custom Alloy Rim face visible when side faces camera
      if (facingZ < 0.96) {
        ctx.save();
        ctx.scale(Math.max(0.18, Math.abs(Math.cos(yaw))), 1);
        drawRimPattern2D(ctx, r, rimId, wheelSpin);
        ctx.restore();
      }
      ctx.restore();
    };

    // Slightly pull nearer wheels forward in depth
    renderList.push({ depth: centerT.z - 0.14, draw });
  }

  // Sort back-to-front (largest z first since +z is away from camera)
  renderList.sort((a, b) => b.depth - a.depth);
  for (const item of renderList) {
    item.draw();
  }
}
