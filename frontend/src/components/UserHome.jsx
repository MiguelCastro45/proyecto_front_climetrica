import React, { useEffect, useState } from "react";
import api from "../services/api";
import { useNavigate } from "react-router-dom";
import MapManager from "./MapManager";
//import MapView from "./MapView";


export default function UserHome() {
  const [user, setUser] = useState(null);
  const nav = useNavigate();

  useEffect(() => {
    api
      .get("accounts/profile/")
      .then((r) => {
        setUser(r.data);
        localStorage.setItem("user", JSON.stringify(r.data));
      })
      .catch(() => nav("/login"));
  }, [nav]);

  const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user");
    nav("/login");
  };

  if (!user) return <div>Cargando...</div>;

  return (
    <div style={{ padding: "20px" }}>
      <header className="bg-blue-600 text-white p-4 rounded-lg mb-4 flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">
            👋 Hola {user.nombres} {user.apellidos}
          </h2>
          <p className="text-sm">Rol: {user.rol}</p>
        </div>
        <button
          onClick={logout}
          className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded-md"
        >
          Cerrar sesión
        </button>
      </header>

      {/* 📊 Series de tiempo */}
      <section className="mb-8">
        <MapManager />
      </section>

      {/* 🗺️ Mapas GeoJSON 
      <section className="mb-8">
        <MapView />
      </section>*/}
    </div>
  );
}
