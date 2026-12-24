import React, { useEffect, useRef } from "react";
import { CarBodyStyle, PaintColor, RimId } from "../game/types";
import { drawSideCar } from "../game/raceRenderer";

interface CarPreviewCanvasProps {
  bodyStyle: CarBodyStyle;
  paint: PaintColor;
  rimId: RimId;
  width?: number;
  height?: number;
  scale?: number;
  animateSpin?: boolean;
  className?: string;
}

export const CarPreviewCanvas: React.FC<CarPreviewCanvasProps> = ({
  bodyStyle,
  paint,
  rimId,
  width = 220,
  height = 88,
  scale = 1.0,
  animateSpin = false,
  className = "",
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    let angle = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      drawSideCar(
        ctx,
        width * 0.5,
        height * 0.58,
        scale,
        bodyStyle,
        paint,
        rimId,
        angle,
        false,
        false,
        false
      );
      if (animateSpin) {
        angle += 0.08;
        rafId = requestAnimationFrame(render);
      }
    };

    render();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [bodyStyle, paint, rimId, width, height, scale, animateSpin]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: `${width}px`, height: `${height}px` }}
      className={className}
    />
  );
};
