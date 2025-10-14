import React, { useEffect, useState } from "react";
import axios from "axios";
import Papa from "papaparse";
import {
  MapContainer,
  TileLayer,
  Polyline,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";
import L from "leaflet";

function MapView() {
  const [mapas, setMapas] = useState([]);
  const [selectedMap, setSelectedMap] = useState(null);
  const [csvData, setCsvData] = useState([]);
  const [stats, setStats] = useState(null);
  const token = localStorage.getItem("access_token");

  const fetchMapas = async () => {
    const res = await axios.get("http://localhost:8000/api/mapas/", {
      headers: { Authorization: `Bearer ${token}` },
    });
    setMapas(res.data);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("archivo", file);
    formData.append("nombre", file.name);

    await axios.post("http://localhost:8000/api/mapas/", formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "multipart/form-data",
      },
    });

    fetchMapas();
  };

  const handleMapSelect = async (mapa) => {
    if (!mapa.archivo.endsWith(".csv")) {
      alert("El archivo no es un CSV.");
      return;
    }

    try {
      const res = await axios.get(mapa.archivo, {
        headers: { Authorization: `Bearer ${token}` },
      });

      // Analizar CSV
      Papa.parse(res.data, {
        header: true,
        skipEmptyLines: true,
        complete: (result) => {
          const rows = result.data
            .map((row) => ({
              lat: parseFloat(row.latitude),
              lon: parseFloat(row.longitude),
              valor: parseFloat(row.stl1),
              tiempo: row.valid_time,
            }))
            .filter((r) => !isNaN(r.lat) && !isNaN(r.lon));

          if (rows.length === 0) {
            alert("No se encontraron columnas válidas de latitud/longitud.");
            return;
          }

          // Calcular estadísticas para la leyenda
          const valores = rows.map((r) => r.valor).filter((v) => !isNaN(v));
          const promedio =
            valores.reduce((a, b) => a + b, 0) / valores.length || 0;
          const minimo = Math.min(...valores);
          const maximo = Math.max(...valores);

          setCsvData(rows);
          setStats({
            nombre: mapa.nombre,
            promedio: promedio.toFixed(2),
            minimo: minimo.toFixed(2),
            maximo: maximo.toFixed(2),
            total: rows.length,
          });
          setSelectedMap(mapa);
        },
      });
    } catch (error) {
      console.error("Error al cargar CSV:", error);
      alert("Error al cargar el archivo CSV.");
    }
  };

  useEffect(() => {
    fetchMapas();
  }, []);

  // Centra el mapa según los puntos
  const AutoCenter = ({ data }) => {
    const map = useMap();
    useEffect(() => {
      if (data.length > 0) {
        const bounds = L.latLngBounds(data.map((p) => [p.lat, p.lon]));
        map.fitBounds(bounds);
      }
    }, [data, map]);
    return null;
  };

  return (
    <div className="p-4">
      <h2 className="text-xl font-bold mb-2">Mis Mapas</h2>

      {/* Subida de archivos */}
      <input
        type="file"
        accept=".csv"
        onChange={handleFileUpload}
        className="mb-4"
      />

      {/* Lista de archivos */}
      <ul className="mb-4">
        {mapas.map((m) => (
          <li key={m.id}>
            <button
              onClick={() => handleMapSelect(m)}
              className="text-blue-600 underline"
            >
              {m.nombre}
            </button>
          </li>
        ))}
      </ul>

      {/* Mapa */}
      <div style={{ height: "550px", width: "100%" }}>
        <MapContainer
          center={[2.44, -76.61]}
          zoom={6}
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {csvData.length > 0 && (
            <>
              <Polyline
                positions={csvData.map((p) => [p.lat, p.lon])}
                color="red"
                weight={3}
              />
              {csvData.map((p, idx) => (
                <Marker key={idx} position={[p.lat, p.lon]}>
                  <Popup>
                    <b>Tiempo:</b> {p.tiempo}
                    <br />
                    <b>Valor:</b> {p.valor}
                  </Popup>
                </Marker>
              ))}
              <AutoCenter data={csvData} />
            </>
          )}
        </MapContainer>
      </div>

      {/* Leyenda */}
      {stats && (
        <div className="mt-4 bg-gray-100 p-3 rounded-md shadow-md">
          <h3 className="font-semibold text-lg mb-2">
            📊 Leyenda: {stats.nombre}
          </h3>
          <p>Total de puntos: {stats.total}</p>
          <p>Promedio de stl1: {stats.promedio}</p>
          <p>Valor mínimo: {stats.minimo}</p>
          <p>Valor máximo: {stats.maximo}</p>
        </div>
      )}
    </div>
  );
}

export default MapView;
