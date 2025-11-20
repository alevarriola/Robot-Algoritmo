import { BrowserRouter, Routes, Route } from "react-router-dom";
import Alumno from "./pages/Alumno";
import Monitor from "./pages/Monitor";
import Robot from "./pages/Robot";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={
          <div className="container stack">
            <h1 className="h1">AlgoritmoRobot</h1>
            <div className="card stack">
              <p>Elegí una opción:</p>
              <div className="row">
                <a className="btn full" href="/alumno">Soy Alumno</a>
                <a className="btn secondary full" href="/monitor">Monitor</a>
              </div>
            </div>
          </div>
        }/>
        <Route path="/alumno" element={<Alumno/>}/>
        <Route path="/monitor" element={<Monitor/>}/>
        <Route path="/robot" element={<Robot/>}/>
      </Routes>
    </BrowserRouter>
  );
}
