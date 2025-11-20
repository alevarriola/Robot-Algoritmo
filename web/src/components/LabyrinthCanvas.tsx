import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { World, RunnerState } from "../lib/interpreter";

type Props = { world: World; state: RunnerState; maxCell?: number; overrideDirDeg?: number; robotImgSrc?: string };

export default function LabyrinthCanvas({ world, state, maxCell = 56, overrideDirDeg, robotImgSrc }: Props) {
  const wrapRef = useRef<HTMLDivElement|null>(null);
  const canvasRef = useRef<HTMLCanvasElement|null>(null);
  const [cell, setCell] = useState(40);
  const [img, setImg] = useState<HTMLImageElement|null>(null);

  useLayoutEffect(()=>{
    if(!wrapRef.current) return;
    const ro = new ResizeObserver(entries=>{
      const w = entries[0].contentRect.width;
      const cellSize = Math.max(24, Math.min(maxCell, Math.floor(w / world.cols)));
      setCell(cellSize);
    });
    ro.observe(wrapRef.current);
    return ()=>ro.disconnect();
  },[world.cols, maxCell]);

  // Si pasás un robotImgSrc, precargamos la imagen
  useEffect(()=>{
    if (!robotImgSrc) { setImg(null); return; }
    const i = new Image();
    i.onload = ()=> setImg(i);
    i.src = robotImgSrc;
  },[robotImgSrc]);

  useEffect(()=>{
    const canvas = canvasRef.current!;
    const W = world.cols * cell;
    const H = world.rows * cell;
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;

    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0,0,W,H);
    ctx.fillStyle="#0b1220"; ctx.fillRect(0,0,W,H);

    for(let y=0;y<world.rows;y++){
      const row = world.grid[y];
      for(let x=0;x<world.cols;x++){
        const c = row[x];
        const px = x*cell, py = y*cell;
        if (c==="#"){ ctx.fillStyle="#1f2937"; ctx.fillRect(px,py,cell,cell); }
        else{
          ctx.fillStyle="#111827"; ctx.fillRect(px,py,cell,cell);
          ctx.strokeStyle="rgba(255,255,255,.05)"; ctx.strokeRect(px,py,cell,cell);
        }
        if (c==="S"){ ctx.fillStyle="#10b981"; ctx.fillRect(px+6,py+6,cell-12,cell-12); }
        if (c==="E"){ ctx.fillStyle="#f59e0b"; ctx.fillRect(px+6,py+6,cell-12,cell-12); }
      }
    }

    // Robot
    const cx = state.pos.x*cell + cell/2;
    const cy = state.pos.y*cell + cell/2;
    const angleRad = (overrideDirDeg ?? state.dir) * Math.PI / 180;

    ctx.save(); ctx.translate(cx,cy); ctx.rotate(angleRad);
    if (img) {
      const r = cell*0.42;
      ctx.drawImage(img, -r, -r, r*2, r*2);
    } else {
      const r = cell*0.32;
      ctx.fillStyle="#60a5fa";
      ctx.beginPath(); ctx.moveTo(0,-r); ctx.lineTo(r*0.7, r); ctx.lineTo(-r*0.7, r);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  },[world, state, cell, overrideDirDeg, img]);

  return (
    <div ref={wrapRef} className="canvas-wrap">
      <canvas ref={canvasRef} style={{borderRadius:8, boxShadow:"0 8px 24px rgba(0,0,0,.3)"}} />
    </div>
  );
}
