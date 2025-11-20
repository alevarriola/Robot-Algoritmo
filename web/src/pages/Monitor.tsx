import { useEffect, useState } from "react";
import { getSubmissions } from "../lib/api";

export default function Monitor() {
  const [items, setItems] = useState<any[]>([]);
  const [map,setMap]=useState("basic");

  async function load() {
    try{
      const data = await getSubmissions();
      setItems(data.items.slice().sort((a:any,b:any)=>b.ts-a.ts));
    }catch{}
  }
  async function clearAll(){ await fetch('/api/clear', {method:'POST'}); load(); }

  useEffect(()=>{ load(); const t=setInterval(load,2000); return ()=>clearInterval(t); },[]);

  return (
    <div className="container stack">
      <h1 className="h1">Monitor de Equipos</h1>

      <div className="row">
        <button className="btn" onClick={clearAll}>Limpiar envíos</button>
        <select className="input" value={map} onChange={e=>setMap(e.target.value)} style={{maxWidth:200}}>
          <option value="basic">Básico</option>
          <option value="medium">Medio</option>
        </select>
        <a className="btn secondary" href={`/robot?map=${encodeURIComponent(map)}&showMap=1`}>Ver mapa</a>
      </div>

      <div className="cards">
        {items.map(it=>(
          <div key={it.id} className="card stack">
            <div className="row" style={{justifyContent:"space-between"}}>
              <div><b>{it.team}</b></div>
              <span className="badge">{new Date(it.ts*1000).toLocaleTimeString()}</span>
            </div>
            <div className="row" style={{justifyContent:"space-between", gap:8}}>
              <span className="badge ok">Pasos: {it.steps.length}</span>
              <div className="row" style={{gap:8}}>
                <a className="btn" href={`/robot?id=${encodeURIComponent(it.id)}&map=${encodeURIComponent(map)}`}>Abrir Robot</a>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
