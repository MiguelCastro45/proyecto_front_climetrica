import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Tooltip,
  useMap,
  LayersControl,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

function MapManager() {
  const [mapas, setMapas] = useState([]);
  const [csvDataMap, setCsvDataMap] = useState({});
  const [statsList, setStatsList] = useState([]);
  const token = localStorage.getItem("access_token");

  const colors = [
    "#1f77b4", "#ff7f0e", "#2ca02c", "#d62728",
    "#9467bd", "#17becf", "#bcbd22", "#8c564b"
  ];

  // 🔹 Cargar lista de archivos desde backend
  const fetchMapas = async () => {
    try {
      const res = await axios.get("http://localhost:8000/api/mapas/", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMapas(res.data);
    } catch (error) {
      console.error("Error cargando mapas:", error);
    }
  };

  // 🔸 Subir uno o varios archivos
  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    for (const file of files) {
      const formData = new FormData();
      formData.append("archivo", file);
      formData.append("nombre", file.name);

      try {
        await axios.post("http://localhost:8000/api/mapas/", formData, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        });
      } catch (err) {
        console.error("Error subiendo archivo:", err);
      }
    }
    fetchMapas();
  };

  // 🔴 Eliminar un archivo del backend y del mapa
  const handleDelete = async (id) => {
    if (!window.confirm("¿Seguro que deseas eliminar este archivo?")) return;
    try {
      await axios.delete(`http://localhost:8000/api/mapas/${id}/`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setCsvDataMap((prev) => {
        const newData = { ...prev };
        delete newData[id];
        return newData;
      });

      setStatsList((prev) => prev.filter((s) => s.id !== id));
      fetchMapas();
    } catch (err) {
      console.error("Error al eliminar archivo:", err);
    }
  };

  // 🟢 Ver u ocultar un archivo en el mapa
  const handleToggleView = async (mapa, color) => {
    const isActive = csvDataMap[mapa.id];
    if (isActive) {
      setCsvDataMap((prev) => {
        const newData = { ...prev };
        delete newData[mapa.id];
        return newData;
      });
      setStatsList((prev) => prev.filter((s) => s.id !== mapa.id));
      return;
    }

    const url = mapa.archivo.startsWith("http")
      ? mapa.archivo
      : `http://localhost:8000${mapa.archivo}`;

    try {
      const res = await fetch(url);
      const text = await res.text();
      const rows = text.split("\n").slice(1);
      const data = rows
        .map((row) => {
          const [valid_time, latitude, longitude, value] = row.split(",");
          if (!latitude || !longitude || isNaN(latitude) || isNaN(longitude)) return null;
          return {
            valid_time,
            latitude: parseFloat(latitude),
            longitude: parseFloat(longitude),
            value: parseFloat(value),
          };
        })
        .filter(Boolean);

      setCsvDataMap((prev) => ({
        ...prev,
        [mapa.id]: { data, color, nombre: mapa.nombre },
      }));

      if (data.length > 0) {
        const values = data.map((d) => d.value).filter((v) => !isNaN(v));
        const avg = values.reduce((a, b) => a + b, 0) / values.length;
        const min = Math.min(...values);
        const max = Math.max(...values);

        const newStats = {
          id: mapa.id,
          nombre: mapa.nombre,
          total: data.length,
          promedio: avg.toFixed(2),
          minimo: min.toFixed(2),
          maximo: max.toFixed(2),
          color,
        };
        setStatsList((prev) => [...prev, newStats]);
      }
    } catch (error) {
      console.error("Error al leer CSV:", error);
    }
  };

  useEffect(() => {
    fetchMapas();
  }, []);

  // 📘 Leyenda dinámica
  const MultiLegend = ({ statsList }) => {
    const map = useMap();
    useEffect(() => {
      if (!statsList.length) return;
      const legend = L.control({ position: "bottomright" });
      legend.onAdd = function () {
        const div = L.DomUtil.create("div", "info legend");
        div.style.backgroundColor = "rgba(255,255,255,0.95)";
        div.style.padding = "10px";
        div.style.borderRadius = "8px";
        div.style.boxShadow = "0 2px 6px rgba(0,0,0,0.2)";
        div.style.fontSize = "12px";
        div.innerHTML = `
          <h4 style="margin-bottom:5px;text-align:center;">📊 Leyenda</h4>
          <table style="border-collapse: collapse; width:100%;">
            ${statsList
              .map(
                (s) => `
              <tr>
                <td><div style="width:15px;height:10px;background:${s.color};
                border:1px solid #333;border-radius:2px;margin-right:5px;"></div></td>
                <td><b>${s.nombre}</b></td>
              </tr>
              <tr><td colspan="2">
                <small>Total: ${s.total} | Prom: ${s.promedio} | Min: ${s.minimo} | Max: ${s.maximo}</small>
              </td></tr>
            `
              )
              .join("")}
          </table>
        `;
        return div;
      };
      legend.addTo(map);
      return () => legend.remove();
    }, [statsList, map]);
    return null;
  };

  // 🔹 Formatear fecha legible
  const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    const date = new Date(dateStr);
    return date.toLocaleString("es-CO", {
      dateStyle: "short",
      timeStyle: "short",
    });
  };

  const { BaseLayer } = LayersControl;

  return (
    <div>
      <h2 className="text-xl font-bold mb-2">Mis Mapas y Series de Tiempo</h2>

      <input
        type="file"
        accept=".csv"
        multiple
        onChange={handleFileUpload}
        className="mb-4 p-2 border border-gray-300 rounded-md cursor-pointer"
      />
      
      {/* 🌐 Tabla de archivos */}
      <div className="overflow-x-auto mt-4">
        <table className="min-w-full border border-gray-300 bg-white rounded-lg shadow-sm">
          <thead className="bg-gray-100 border-b border-gray-300">
            <br></br>
            <tr>
              <th className="text-left px-4 py-2 font-semibold text-gray-700">Color</th>
              <th className="text-left px-4 py-2 font-semibold text-gray-700">Archivo</th>
              <th className="text-left px-4 py-2 font-semibold text-gray-700">Fecha de subida</th>
              <th className="text-left px-4 py-2 font-semibold text-gray-700">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {mapas.length === 0 ? (
              <tr>
                <td colSpan="4" className="text-center text-gray-500 py-4">
                  No hay archivos subidos.
                </td>
              </tr>
            ) : (
              mapas.map((m, index) => {
                const color = colors[index % colors.length];
                const isActive = !!csvDataMap[m.id];
                return (
                  <tr
                    key={m.id}
                    className={`hover:bg-gray-50 transition-all duration-150 ${
                      isActive ? "bg-blue-50" : ""
                    }`}
                  >
                    <td className="px-4 py-2 text-center">
                      <div
                        style={{
                          width: "16px",
                          height: "16px",
                          background: color,
                          borderRadius: "50%",
                          margin: "0 auto",
                          border: "1px solid #444",
                        }}
                      ></div>
                    </td>
                    <td className="px-4 py-2 font-medium text-gray-800">{m.nombre}</td>
                    <td className="px-4 py-2 text-gray-600">
                      {formatDate(m.fecha_subida || m.created_at)}
                    </td>
                    <td className="px-4 py-2">
                      <button
                        onClick={() => handleToggleView(m, color)}
                        className={`px-3 py-1 text-sm rounded-md font-semibold ${
                          isActive
                            ? "bg-red-100 text-red-700 hover:bg-red-200"
                            : "bg-blue-100 text-blue-700 hover:bg-blue-200"
                        } transition-all duration-150`}
                      >
                        {isActive ? "Ocultar" : "Ver"}
                      </button>
                      <button
                        onClick={() => handleDelete(m.id)}
                        className="ml-2 px-3 py-1 text-sm rounded-md bg-gray-100 text-gray-700 hover:bg-gray-200 font-semibold transition-all duration-150"
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* 🗺️ Contenedor del mapa */}
      <div style={{ height: "500px", marginTop: "20px" }}>
        <MapContainer center={[2.44, -76.61]} zoom={8} style={{ height: "100%", width: "100%" }}>
          
          {/* 🌍 Capas base */}
          <LayersControl position="topright">
            <BaseLayer checked name="OpenStreetMap">
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            </BaseLayer>

            <BaseLayer name="Relieve (OpenTopoMap)">
              <TileLayer url="https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png" />
            </BaseLayer>

            <BaseLayer name="Satélite (Esri)">
              <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" />
            </BaseLayer>

            <BaseLayer name="Vial (CartoDB Positron)">
              <TileLayer url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" />
            </BaseLayer>
          </LayersControl>

          {/* 🔵 Puntos cargados */}
          {Object.entries(csvDataMap).map(([id, { data, color }]) =>
            data.map((d, i) => (
              <CircleMarker key={`${id}-${i}`} center={[d.latitude, d.longitude]} radius={4} color={color}>
                <Tooltip>
                  <div>
                    <strong>Tiempo:</strong> {d.valid_time}
                    <br />
                    <strong>Valor:</strong> {d.value}
                  </div>
                </Tooltip>
              </CircleMarker>
            ))
          )}
          {statsList.length > 0 && <MultiLegend statsList={statsList} />}
        </MapContainer>
      </div>
    </div>
  );
}

export default MapManager;
