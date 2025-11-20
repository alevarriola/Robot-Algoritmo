import os
from typing import Dict
from fastapi import FastAPI, Request, Response, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, HTMLResponse, PlainTextResponse
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException
from starlette.responses import FileResponse

from .models import SubmissionIn
from .storage import load_submissions, all_submissions, add_submission, clear_submissions
from .utils import get_local_ip, qr_png_base64

APP_TITLE = "AlgoRobot API"
PORT_DEFAULT = 8000

app = FastAPI(title=APP_TITLE)

# CORS abierto en dev; cuando sirvamos React desde el mismo origen, ya no hará falta.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # en producción, acotá si querés
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_start():
    load_submissions()

@app.get("/api/health")
def health():
    return {"ok": True}

@app.post("/api/submit")
def submit(item: SubmissionIn):
    out = add_submission(item)
    return JSONResponse(out.dict())

@app.get("/api/submissions")
def submissions():
    items = all_submissions()
    return JSONResponse({"items": items})

def read_labyrinth(name: str = "basic") -> Dict:
    base = os.path.join(os.path.dirname(__file__), "labyrinths")
    path_txt = os.path.join(base, f"{name}.txt")
    if not os.path.isfile(path_txt):
        raise HTTPException(status_code=404, detail="Labyrinth not found")
    with open(path_txt, "r", encoding="utf-8") as f:
        lines = [line.rstrip("\n") for line in f]
    return {"grid": lines}

@app.get("/api/labyrinth")
def get_labyrinth(map: str = "basic"):
    return JSONResponse(read_labyrinth(map))

@app.post("/api/clear")
def api_clear():
    clear_submissions()
    return {"ok": True}

@app.get("/qr")
def qr_page(request: Request):
    # Detecta host:puerto actual (útil si cambiaste el puerto)
    url = str(request.url)
    # reconstruye raíz LAN con IP local pero mantiene el puerto del request
    port = request.url.port or PORT_DEFAULT
    lan_root = f"http://{get_local_ip()}:{port}/alumno"
    b64 = qr_png_base64(lan_root)
    html = f"""<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Unirse al juego</title>
<style>
  body{{margin:0;background:#0b1220;color:#e2e8f0;font-family:system-ui,Segoe UI,Roboto,sans-serif;}}
  .wrap{{min-height:100dvh;display:grid;place-items:center;padding:16px}}
  .card{{background:#0b1220cc;border:1px solid rgba(255,255,255,.1);border-radius:14px;
         padding:16px;max-width:720px;width:min(720px,94vw);box-shadow:0 18px 40px rgba(0,0,0,.45)}}
  h1{{margin:0 0 8px 0;font-size:22px}}
  .grid{{display:grid;gap:16px;grid-template-columns:1fr;align-items:center}}
  .qr{{width:min(320px,70vw);aspect-ratio:1/1;background:#fff;border-radius:12px;padding:8px;margin:0 auto}}
  .qr img{{width:100%;height:100%;object-fit:contain;display:block}}
  .url{{text-align:center;margin-top:8px;word-break:break-all}}
  .btn{{display:inline-block;margin-top:8px;padding:10px 14px;border-radius:10px;
       background:#111827;border:1px solid rgba(255,255,255,.1);color:#e5e7eb;text-decoration:none}}
  @media(min-width:800px){{ .grid{{grid-template-columns:320px 1fr}} .qr{{margin:0}} }}
</style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <h1>Conectate al juego</h1>
      <div class="grid">
        <div class="qr"><img src="data:image/png;base64,{b64}" alt="QR"/></div>
        <div>
          <p>Escaneá el QR con la cámara del celular, o abrí este enlace:</p>
          <p class="url"><a class="btn" href="{lan_root}" target="_blank" rel="noopener">{lan_root}</a></p>
        </div>
      </div>
    </div>
  </div>
</body>
</html>"""
    return HTMLResponse(html)

STATIC_DIR = os.path.join(os.path.dirname(__file__), "static")
if os.path.isdir(STATIC_DIR):
    app.mount("/", StaticFiles(directory=STATIC_DIR, html=True), name="static")
else:
    @app.get("/")
    def root_placeholder():
        return HTMLResponse("<h2>AlgoRobot API</h2><p>Usá <a href='/qr'>/qr</a>.</p>")



@app.exception_handler(StarletteHTTPException)
async def spa_fallback(request: Request, exc: StarletteHTTPException):
    # Si es 404 y es una ruta del SPA (no /api ni /qr),
    # devolvemos el index.html para que React Router resuelva el path.
    if exc.status_code == 404 and request.method == "GET":
        path = request.url.path or "/"
        if STATIC_DIR and os.path.isdir(STATIC_DIR):
            if not path.startswith("/api") and path != "/qr":
                index_path = os.path.join(STATIC_DIR, "index.html")
                if os.path.isfile(index_path):
                    return FileResponse(index_path)
    # Caso contrario, devolvemos el error original
    return JSONResponse({"detail": exc.detail}, status_code=exc.status_code)
