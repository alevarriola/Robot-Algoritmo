import { useState } from "react";
import { postSubmit } from "../lib/api";

type Op = "FORWARD" | "BACK" | "LEFT" | "RIGHT";
type Step = { op: Op; n?: number; deg?: number };

const OP_LABEL: Record<Op,string> = {
  FORWARD: "Avanzar",
  BACK: "Atras",
  LEFT: "Girar Izq",
  RIGHT: "Girar Der",
};

const OP_EMOJI: Record<Op,string> = {
  FORWARD: "⬆️",
  BACK: "⬇️",
  LEFT: "↩️",
  RIGHT: "↪️",
};

function stepText(s: Step): string {
  if (s.op === "FORWARD" || s.op === "BACK") return `${s.n} paso(s)`;
  return `${s.deg}°`;
}

export default function Alumno() {
  const [team, setTeam] = useState("");
  const [steps, setSteps] = useState<Step[]>([]);
  const [op, setOp] = useState<Op>("FORWARD");
  const [n, setN] = useState(1);
  const [deg, setDeg] = useState(90);
  const [sending, setSending] = useState(false);

  function addStep() {
    if ((op === "FORWARD" || op === "BACK") && (n < 1 || n > 10)) {
      alert("n debe estar entre 1 y 10"); return;
    }
    const s: Step = op === "FORWARD" || op === "BACK" ? { op, n } : { op, deg };
    setSteps(prev => [...prev, s]);
  }
  function removeAt(i:number){ const next=[...steps]; next.splice(i,1); setSteps(next); }
  function move(i:number, dir:number){
    const j=i+dir; if(j<0||j>=steps.length) return;
    const next=[...steps]; [next[i],next[j]]=[next[j],next[i]]; setSteps(next);
  }

  async function enviar() {
    if (!team.trim()) return alert("Poné el nombre del equipo");
    if (!steps.length) return alert("Agregá al menos un paso");
    setSending(true);
    try{
      const data = await postSubmit({ team: team.trim(), steps });
      alert(`¡Enviado! ID: ${data.id}`);
      setSteps([]);
    }catch(e:any){
      alert(`Error al enviar: ${e?.message||e}`);
      console.error(e);
    }finally{ setSending(false); }
  }

  return (
    <div className="container stack">
      <h1 className="h1">Construí tu algoritmo</h1>

      <div className="card stack">
        <div className="stack">
          <label>Nombre del Equipo</label>
          <input className="input" placeholder="Ej: Mesa 3" value={team} onChange={e=>setTeam(e.target.value)} />
        </div>

        {/* Selector de operación (segmentado simple) */}
        <div className="stack">
          <label>Operación</label>
          <div className="row">
            {(["FORWARD","BACK","LEFT","RIGHT"] as Op[]).map(k=>(
              <button key={k}
                className={`btn ${op===k?'':'secondary'}`} style={{flex:1}}
                onClick={()=>setOp(k)}>{k}</button>
            ))}
          </div>
        </div>

        {/* Parámetros según op */}
        { (op==="FORWARD"||op==="BACK") && (
          <div className="stack">
            <label>n (1 a 10)</label>
            <input className="input" type="number" min={1} max={10} value={n} onChange={e=>setN(Number(e.target.value))}/>
          </div>
        )}
        { (op==="LEFT"||op==="RIGHT") && (
          <div className="stack">
            <label>deg</label>
            <select className="input" value={deg} onChange={e=>setDeg(Number(e.target.value))}>
              <option value={90}>90</option><option value={180}>180</option><option value={270}>270</option>
            </select>
          </div>
        )}

        <div className="sticky-actions">
          <div className="row">
            <button className="btn full" onClick={addStep}>➕ Agregar instrucción</button>
          </div>
        </div>
      </div>

      {/* Lista de pasos */}
      <div className="card stack">
        <div className="row" style={{justifyContent:"space-between"}}>
          <h2 className="h2">Pasos ({steps.length})</h2>
          {steps.length>0 && <button className="btn secondary" onClick={()=>setSteps([])}>Vaciar</button>}
        </div>

        {steps.length === 0 ? (
            <p style={{color:"var(--muted)"}}>Aún no agregaste pasos.</p>
          ) : (
            <div className="steps-list">
              {steps.map((s, i) => (
                <div key={i} className="step-row">
                  <div className="step-left">
                    <span className={`chip ${s.op.toLowerCase()}`}>
                      {OP_EMOJI[s.op]} {OP_LABEL[s.op]}
                    </span>
                    <span className="muted">· {stepText(s)}</span>
                  </div>
                  <div className="step-actions">
                    <button className="btn secondary" onClick={()=>move(i,-1)}>⬆️</button>
                    <button className="btn secondary" onClick={()=>move(i, 1)}>⬇️</button>
                    <button className="btn danger" onClick={()=>removeAt(i)}>🗑️</button>
                  </div>
                </div>
              ))}
            </div>
          )}


        <div className="sticky-actions">
          <button className="btn full" disabled={sending} onClick={enviar}>
            {sending ? "Enviando..." : "Enviar"}
          </button>
        </div>
      </div>
    </div>
  );
}
