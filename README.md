# Robot Algoritmo

Juego educativo para practicar **algoritmos, secuencias de instrucciones y pensamiento computacional**, diseñado para usarse en **aulas presenciales** mediante intranet.

El docente muestra un **laberinto en pantalla**, y cada estudiante accede desde su celular (mediante un QR) a un **formulario web** donde debe escribir un algoritmo para que el robot llegue a la meta.

El servidor corre en LAN (FastAPI) y recibe los algoritmos enviados por los estudiantes para validarlos paso a paso.

---

## Objetivo del juego

El estudiante debe escribir un **algoritmo** usando instrucciones básicas para guiar a un robot a través de un laberinto 2D.

Ejemplo de comandos:

- `avanzar`
- `girar_izquierda`
- `girar_derecha`
- `repetir N { ... }`

Al enviar su programa:

1. El servidor interpreta el algoritmo.
2. Simula el recorrido dentro del laberinto.
3. Devuelve si llegó a la meta o si se estrelló contra una pared.
4. El docente puede ver todas las respuestas en tiempo real (modo Monitor).

Es una práctica perfecta para que los estudiantes entiendan **qué es un algoritmo**, **cómo se compone**, y **qué pasa cuando las instrucciones no son precisas**.

---

## Arquitectura general

El proyecto está dividido en dos partes:

### Backend — FastAPI (`app/`)
- Endpoints para enviar y validar algoritmos.
- Intérprete que ejecuta los comandos paso a paso.
- Carga de laberintos desde archivos `.txt`.
- Sistema de almacenamiento simple para registrar envíos.

### Frontend — React + TypeScript + Vite (`web/`)
- Página **Alumno**: formulario donde el estudiante ingresa instrucciones.
- Página **Robot**: animación del recorrido del robot paso a paso.
- Página **Monitor**: vista del docente para ver intentos y resultados.
- Comunicación con el backend vía fetch/JSON.

Todo el frontend se **compila** y se sirve desde FastAPI en producción mediante `/app/static/`.

---

## Estructura del proyecto

```text
Robot-Algoritmo-main/
├─ app/
│  ├─ main.py            # Servidor FastAPI
│  ├─ models.py          # Modelos Pydantic para peticiones/respuestas
│  ├─ utils.py           # Intérprete del robot + parsing de comandos
│  ├─ storage.py         # Registro de intentos de alumnos
│  ├─ labyrinths/
│  │   ├─ basic.txt      # Laberinto simple
│  │   └─ medium.txt     # Laberinto mediano
│  └─ static/            # Build del frontend (HTML/CSS/JS)
│
└─ web/
   ├─ src/
   │  ├─ lib/
   │  │   ├─ api.ts            # Cliente del backend
   │  │   └─ interpreter.ts    # Lógica del robot del lado del cliente
   │  ├─ pages/
   │  │   ├─ Alumno.tsx       # Formulario para escribir el algoritmo
   │  │   ├─ Monitor.tsx      # Pantalla para docentes
   │  │   └─ Robot.tsx        # Vista animada del robot
   │  ├─ styles/global.css
   │  └─ main.tsx
   ├─ vite.config.ts
   └─ package.json
```

---

## Cómo funciona el juego

### 1. El laberinto
Los laberintos son archivos `.txt` donde:
- `#` = muro
- `.` = camino libre
- `S` = posición inicial
- `G` = meta

Ejemplo:

```
#######
#S...G#
#.#.#.#
#######
```

### 2. El algoritmo del alumno
El alumno rellena formulario que se transforma en un json con estas caracteristicas:

```json
{
      "id": "1761065481555-2001",
      "team": "Equipo 1",
      "steps": [
        {
          "op": "FORWARD",
          "n": 2,
          "deg": null
        }
      ],
      "ts": 1761065481.555601
    },
```

`utils.py` interpreta estas instrucciones, validando:

- sintaxis
- movimientos legales
- colisiones

### 3. Validación en el servidor
FastAPI recibe el algoritmo mediante:

```
POST /run
```


### 4. Vista Monitor
El docente puede ver:

- qué alumnos enviaron instrucciones
- si sus algoritmos funcionaron o no
- cuántos pasos usaron

---

## Ejecutar el proyecto

### 1. Crear entorno virtual

```bash
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
```

### 2. Instalar dependencias

```bash
pip install fastapi uvicorn pydantic
```

Si querés reconstruir el frontend:

```bash
cd web
npm install
npm run build
```

Esto generará los archivos dentro de `app/static/`.

### 3. Ejecutar el servidor

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Ahora cada alumno puede acceder desde su celular vía LAN:

```
http://TU-IP-LOCAL:8000
```

**Al correr el servidor automaticamente te genera un html con el QR para que los alumnos puedan acceder a la web**

---

## Uso en clase

1. Mostrás el laberinto en pantalla.
2. Compartís el QR generado por el servidor.
3. Los estudiantes ingresan desde su dispositivo.
4. Escriben su algoritmo y lo envían.
5. Ven la simulación de su robot en tiempo real.
6. En el modo Monitor ves:
   - Quién resolvió el laberinto
   - Cuántos pasos usaron
   - Qué errores cometieron (colisiones, loops, etc.)

Perfecto para aprender:

- secuencias
- selección
- repetición
- depuración básica

---


## Autor

**Alejandro Arriola**  
Docente de programación y desarrollador de experiencias educativas jugables en constante formación.

- GitHub: [@alevarriola](https://github.com/alevarriola)
