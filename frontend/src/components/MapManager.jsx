import React, { useEffect, useState } from "react";
import axios from "axios";
import { MapContainer, TileLayer, CircleMarker, Tooltip } from "react-leaflet";
import "leaflet/dist/leaflet.css";

function MapManager() {
  const [mapas, setMapas] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [csvData, setCsvData] = useState([]);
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
      setCsvData([]);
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
    } catch (error) {
      console.error("Error al leer CSV:", error);
    }
  };

  useEffect(() => {
    fetchMapas();
  }, []);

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
        </MapContainer>
      </div>
    </div>
  );
}

export default MapManager;
