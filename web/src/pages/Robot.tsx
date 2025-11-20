import { useEffect, useMemo, useRef, useState } from "react";
import { getSubmissions, getLabyrinth } from "../lib/api";
import LabyrinthCanvas from "../components/LabyrinthCanvas";
import { parseWorld, Runner, type RunnerState, type Step } from "../lib/interpreter";

function useQuery(){ return useMemo(()=> new URLSearchParams(window.location.search), []); }

export default function Robot() {
  const q = useQuery();
  const id = q.get("id") || "";
  const mapQ = q.get("map") || "basic";
  const openMap = q.get("showMap") === "1"; // ← si vino de “Ver mapa”

  const [submission, setSubmission] = useState<any>(null);
  const [world, setWorld] = useState<any>(null);
  const [state, setState] = useState<RunnerState | null>(null);
  const [status, setStatus] = useState<string>("ready");
  const [stepStates, setStepStates] = useState<Array<"todo"|"doing"|"done"|"fail">>([]);
  const runnerRef = useRef<Runner | null>(null);
  const hasRunner = !!runnerRef.current;

  // Ángulo visual (animado) — en grados
  const [visualDir, setVisualDir] = useState<number>(90);
  const animRef = useRef<number| null>(null);

  // overlay “mostrar mapa a estudiantes”
  const [showMapOnly, setShowMapOnly] = useState(false);
  const [countdown, setCountdown] = useState(60);

  // helpers de animación de giro
  function animateRotation(from:number, to:number, durationMs=400){
    // cancelar animación anterior
    if (animRef.current) cancelAnimationFrame(animRef.current);
    // normalizar (evitar saltos largos)
    const norm = (a:number)=>((a%360)+360)%360;
    from = norm(from); to = norm(to);
    // tomar el camino más corto (p.ej. 270 -> 0 es -90, no +270)
    let delta = to - from;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;

    const start = performance.now();
    const step = (t:number)=>{
      const k = Math.min(1, (t - start)/durationMs);
      const ang = from + delta * k;
      setVisualDir(norm(ang));
      if (k < 1) animRef.current = requestAnimationFrame(step);
    };
    animRef.current = requestAnimationFrame(step);
  }

  // cargar envío y mapa
  useEffect(()=>{
    (async()=>{
      const subs = await getSubmissions();
      const found = subs.items.find((x:any)=> x.id === id);
      setSubmission(found || null);

      const lab = await getLabyrinth(mapQ);
      const w = parseWorld(lab.grid);
      setWorld(w);

      const steps: Step[] = found?.steps ?? [];
      if (steps.length > 0) {
        const runner = new Runner(w, steps, {
          onTick: (s)=> setState({...s}),
          onRotate: (s)=> { setState({...s}); animateRotation(visualDir, s.dir, 400); },
          onStep: (_s, idx, phase) => {
          setStepStates(prev=>{
            const next = prev.slice();
            if (phase === "start")       next[idx] = "doing";
            else if (phase === "done")   next[idx] = "done";
            else if (phase === "failed") next[idx] = "fail";
            return next;
          });
        },
          onEnd: (s, result)=>{
          setState({...s});
          setStatus(result==="success" ? "¡Éxito! Llegó a la salida 🎉" :
                   result==="wall"    ? "Chocó con pared 🧱" :
                                        "Terminó pasos (sin llegar a E) ✅");
        },
        }, 1000, "perStep");
        runnerRef.current = runner;
        setState(runner.getState());
        setStatus("ready");
        setStepStates(steps.map(()=> "todo"));
      } else {
        // 🔹 SIN ENVÍO: estado por defecto para poder dibujar el mapa y mostrar overlay
        runnerRef.current = null;
        setState({ pos: { ...w.start }, dir: 90, stepIndex: 0 });
        setStatus("ready");
        setStepStates([]);
      }
      setVisualDir(90);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[id, mapQ]);

  // Si vino de Monitor con “Ver mapa”
  useEffect(()=>{
    if (openMap) setShowMapOnly(true);
  },[openMap]);

  function start(){ if(!runnerRef.current) return; setStatus("running"); runnerRef.current.start(); }
  function stop(){ runnerRef.current?.stop(); setStatus("stopped"); }
  function reset(){
    runnerRef.current?.reset();
    const s = runnerRef.current!.getState();
    setState(s);
    setVisualDir(s.dir);
    setStatus("ready");
    if (submission?.steps) setStepStates(submission.steps.map(()=> "todo"));
  }

  // Overlay para “mostrar mapa”
  useEffect(()=>{
    if (!showMapOnly) return;
    setCountdown(60);
    const t = setInterval(()=> setCountdown(c=> c>0? c-1 : 0), 1000);
    const timeout = setTimeout(()=> setShowMapOnly(false), 60000);
    return ()=>{ clearInterval(t); clearTimeout(timeout); };
  },[showMapOnly]);

  if (!world || !state) {
    return (
      <div className="container">
        <h1 className="h1">Robot Runner</h1>
        <div className="card">Cargando mapa…</div>
      </div>
    );
  }

  const badgeClass =
    status.includes("Éxito") ? "ok" :
    status.includes("pared") ? "err" :
    status.includes("Terminó") ? "warn" : "";

  return (
    <div className="container stack">
      <h1 className="h1">Robot Runner</h1>

      <div className="card stack">
        <div className="row" style={{justifyContent:"space-between"}}>
          <div><b>Equipo:</b> {submission ? submission.team : <span className="badge">sin envío</span>}</div>
          <span className="badge">Mapa: {mapQ}</span>
        </div>

        {world && state && (
          <>
            {/* GRID: mapa izquierda, órdenes derecha */}
            <div className="robot-grid">
              {/* Panel mapa */}
              <div className="panel">
                <LabyrinthCanvas
                  world={world}
                  state={state}
                  overrideDirDeg={visualDir}
                  // robotImgSrc="/robot.png"    // <- opcional imagen en /public
                />
                <div className="row" style={{justifyContent:"space-between"}}>
                  <span className={`badge ${badgeClass}`}>{status}</span>
                  <span className="badge">Pos: ({state!.pos.x},{state!.pos.y}) · Dir: {state!.dir}°</span>
                </div>
              </div>

              {/* Panel órdenes (scrollable) */}
              <div className="panel">
                <div className="panel-scroll">
                  <b>Órdenes</b>
                  {submission && submission.steps?.length ? (
                  <ol style={{paddingLeft:18, marginTop:8}}>
                    {submission.steps.map((st:Step, i:number)=>{
                      const label = st.op === "FORWARD" || st.op === "BACK" ? `${st.op} ${st.n}` : `${st.op} ${st.deg}°`;
                      const s = stepStates[i] || "todo";
                      return (
                        <li key={i} style={{marginBottom:6, display:"flex", gap:8, alignItems:"center"}}>
                          <span className={`badge ${s==="done"?"ok": s==="fail"?"err": s==="doing"?"warn":""}`}>
                            {s==="done" ? "✓" : s==="fail" ? "✗" : s==="doing" ? "▶" : "•"}
                          </span>
                          <span>{label}</span>
                        </li>
                      );
                    })}
                  </ol>
                  ) : (
                    <p style={{color:"var(--muted)"}}>Aún no hay órdenes para este equipo.</p>
                  )}
                </div>
                <button className="btn secondary" onClick={()=>setShowMapOnly(true)}>Mostrar mapa</button>
              </div>
            </div>

            {/* Acciones abajo (sticky) */}
            <div className="sticky-actions-bottom">
              <div className="row" style={{justifyContent:"center"}}>
                <button className="btn" onClick={start} disabled={!hasRunner || status==="running"}>▶️ Iniciar</button>
                <button className="btn secondary" onClick={stop} disabled={!hasRunner || status!=="running"}>⏸️ Pausa</button>
                <button className="btn warn" onClick={reset} disabled={!hasRunner}>↩️ Reset</button>
              </div>
            </div>

            {/* Debug opcional */}
            <details>
              <summary>Ver JSON de pasos</summary>
              <pre>{JSON.stringify(submission?.steps ?? [], null, 2)}</pre>
            </details>

          </>
        )}
      </div>

      {/* Overlay solo-mapa para mostrar a estudiantes */}
      {showMapOnly && world && state && (
        <div style={{
          position:"fixed", inset:0, background:"rgba(0,0,0,.85)",
          display:"grid", placeItems:"center", zIndex:9999, padding:16
        }}>
          <div style={{position:"absolute", top:12, right:12, display:"flex", gap:8}}>
            <a className="btn secondary" href="/monitor">Volver</a>
            <span className="badge">⏳ {countdown}s</span>
            <button className="btn secondary" onClick={()=>setShowMapOnly(false)}>Cerrar</button>
          </div>
          <div className="card" style={{width:"min(96vw,1100px)"}}>
            <LabyrinthCanvas world={world} state={state} overrideDirDeg={visualDir} />
          </div>
        </div>
      )}
    </div>
  );
}
