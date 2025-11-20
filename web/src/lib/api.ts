// SIN variables de entorno. Siempre mismo origen.
async function jfetch(path: string, init?: RequestInit) {
  const r = await fetch(path, init);
  // Si NO es ok, intentamos leer el texto para diagnosticar
  if (!r.ok) {
    const txt = await r.text().catch(() => "");
    throw new Error(`HTTP ${r.status} ${r.statusText} - ${txt}`);
  }
  return r.json();
}

export function getSubmissions() {
  return jfetch(`/api/submissions`);
}

export function postSubmit(payload: {team: string; steps: any[]}) {
  return jfetch(`/api/submit`, {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify(payload),
  });
}

export function getLabyrinth(map = "basic") {
  return jfetch(`/api/labyrinth?map=${encodeURIComponent(map)}`);
}
