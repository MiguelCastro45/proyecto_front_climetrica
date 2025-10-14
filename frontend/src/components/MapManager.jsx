import React, { useEffect, useState } from "react";
import axios from "axios";
import { MapContainer, TileLayer, CircleMarker, Tooltip, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

function MapManager() {
  const [mapas, setMapas] = useState([]);
  const [csvData, setCsvData] = useState([]);
  const [stats, setStats] = useState(null);
  const [selectedMapaId, setSelectedMapaId] = useState(null); // 🔹 Nuevo estado para saber cuál está seleccionado
  const token = localStorage.getItem("access_token");

  // Cargar lista de archivos desde backend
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

  // Subir nuevo archivo
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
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
      fetchMapas();
    } catch (err) {
      console.error("Error subiendo archivo:", err);
    }
  };

  // Eliminar archivo
  const handleDelete = async (id) => {
    if (!window.confirm("¿Seguro que deseas eliminar este archivo?")) return;
    try {
      await axios.delete(`http://localhost:8000/api/mapas/${id}/`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      // 🔹 Limpiar datos solo si el archivo eliminado era el que se estaba visualizando
      if (id === selectedMapaId) {
        setCsvData([]);
        setStats(null);
        setSelectedMapaId(null);
      }

      fetchMapas();
    } catch (err) {
      console.error("Error al eliminar archivo:", err);
    }
  };

  // Ver archivo en el mapa
  const handleView = async (mapa) => {
    const url = mapa.archivo.startsWith("http")
      ? mapa.archivo
      : `http://localhost:8000${mapa.archivo}`;

    try {
      const res = await fetch(url);
      const text = await res.text();
      const rows = text.split("\n").slice(1); // omitir encabezado
      const data = rows
        .map((row) => {
          const [valid_time, latitude, longitude, value] = row.split(",");
          if (!latitude || !longitude || isNaN(latitude) || isNaN(longitude))
            return null;
          return {
            valid_time,
            latitude: parseFloat(latitude),
            longitude: parseFloat(longitude),
            value: parseFloat(value),
          };
        })
        .filter(Boolean);

      setCsvData(data);
      setSelectedMapaId(mapa.id); // 🔹 Guardar el id del mapa actual

      if (data.length > 0) {
        const values = data.map((d) => d.value).filter((v) => !isNaN(v));
        const avg = values.reduce((a, b) => a + b, 0) / values.length;
        const min = Math.min(...values);
        const max = Math.max(...values);

        setStats({
          total: data.length,
          promedio: avg.toFixed(2),
          minimo: min.toFixed(2),
          maximo: max.toFixed(2),
          color: "blue",
        });
      } else {
        setStats(null);
      }
    } catch (error) {
      console.error("Error al leer CSV:", error);
    }
  };

  useEffect(() => {
    fetchMapas();
  }, []);

  // 🔹 Leyenda dinámica dentro del mapa
  const MapLegend = ({ stats }) => {
    const map = useMap();

    useEffect(() => {
      if (!stats) return;

      const legend = L.control({ position: "bottomright" });
      legend.onAdd = function () {
        const div = L.DomUtil.create("div", "info legend");
        div.style.backgroundColor = "rgba(255, 255, 255, 0.9)";
        div.style.padding = "10px";
        div.style.borderRadius = "8px";
        div.style.boxShadow = "0 2px 6px rgba(0,0,0,0.2)";
        div.style.fontSize = "13px";
        div.innerHTML = `
          <h4 style="margin: 0 0 5px; text-align:center;">📊 Leyenda</h4>
          <table style="border-collapse: collapse; width: 100%;">
            <tr><td><b>Total:</b></td><td>${stats.total}</td></tr>
            <tr><td><b>Promedio:</b></td><td>${stats.promedio}</td></tr>
            <tr><td><b>Mínimo:</b></td><td>${stats.minimo}</td></tr>
            <tr><td><b>Máximo:</b></td><td>${stats.maximo}</td></tr>
            <tr><td><b>Color:</b></td>
              <td><div style="width:20px; height:12px; background:${stats.color}; border:1px solid #333; border-radius:3px;"></div></td>
            </tr>
          </table>
        `;
        return div;
      };

      legend.addTo(map);

      return () => {
        legend.remove();
      };
    }, [stats, map]);

    return null;
  };

  return (
    <div>
      <h2 className="text-xl font-bold mb-2">Mis Mapas y Series de Tiempo</h2>

      {/* Subida */}
      <input type="file" accept=".csv" onChange={handleFileUpload} />
      <ul>
        {mapas.map((m) => (
          <li key={m.id}>
            {m.nombre}{" "}
            <button
              onClick={() => handleView(m)}
              className="text-blue-600 underline ml-2"
            >
              Ver
            </button>
            <button
              onClick={() => handleDelete(m.id)}
              className="text-red-600 underline ml-2"
            >
              Eliminar
            </button>
          </li>
        ))}
      </ul>

      {/* Mapa */}
      <div style={{ height: "500px", marginTop: "20px" }}>
        <MapContainer
          center={[2.44, -76.61]}
          zoom={8}
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

          {csvData.map((d, i) => (
            <CircleMarker
              key={i}
              center={[d.latitude, d.longitude]}
              radius={4}
              color="blue"
            >
              <Tooltip>
                <div>
                  <strong>Tiempo:</strong> {d.valid_time}
                  <br />
                  <strong>Valor:</strong> {d.value}
                </div>
              </Tooltip>
            </CircleMarker>
          ))}

          {/* Agrega la leyenda solo si hay datos */}
          {stats && <MapLegend stats={stats} />}
        </MapContainer>
      </div>
    </div>
  );
}

export default MapManager;
