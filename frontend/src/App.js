import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";

import Login from "./components/Login";
import Register from "./components/Register";
import UserHome from "./components/UserHome";
import AdminUsers from "./components/AdminUsers";
import MapManager from "./components/MapManager";
import MapView from "./components/MapView";

function App() {
  // función helper para saber si hay sesión
  const isLoggedIn = () => !!localStorage.getItem("access_token");

  return (
    <Router>
      <Routes>
        {/* Ruta principal: redirige al login */}
        <Route path="/" element={<Navigate to="/login" />} />

        {/* Login y registro */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Home para usuarios logueados */}
        <Route
          path="/home"
          element={isLoggedIn() ? <UserHome /> : <Navigate to="/login" />}
        />

        {/* Panel admin */}
        <Route
          path="/admin"
          element={isLoggedIn() ? <AdminUsers /> : <Navigate to="/login" />}
        />

        {/* Páginas para cargar datos */}
        
        <Route
          path="/map"
          element={isLoggedIn() ? <MapManager /> : <Navigate to="/login" />}
        />

        <Route
          path="/mapas"
          element={isLoggedIn() ? <MapManager /> : <Navigate to="/login" />}
        />
              

        {/* Ruta por defecto si no coincide ninguna */}
        <Route path="*" element={<Navigate to="/login" />} />

        <Route
          path="/mapas"
           element={isLoggedIn() ? <MapView /> : <Navigate to="/login" />}
        />
      </Routes>
    </Router>
  );
}

export default App;
