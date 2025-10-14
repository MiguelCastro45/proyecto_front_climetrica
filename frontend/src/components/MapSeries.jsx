import React, { useState } from "react";
import {
  MapContainer,
  TileLayer,
  Polyline,
  CircleMarker,
  Tooltip,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import Papa from "papaparse";
import chroma from "chroma-js";

const Mapseries = () => {
  const [layers, setLayers] = useState([]);
  const [error, setError] = useState("");

  // Escala de colores para las variables
  const colorScale = chroma.scale("Set2").mode("lch");

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files);
    const newLayers = [];

    files.forEach((file, fileIndex) => {
      Papa.parse(file, {
        header: true,
        dynamicTyping: true,
        complete: (result) => {
          const data = result.data.filter(
            (row) =>
              row.latitude !== undefined &&
              row.longitude !== undefined &&
              !isNaN(row.latitude) &&
              !isNaN(row.longitude)
          );

          if (data.length === 0) {
            setError(`⚠️ No se encontraron coordenadas válidas en ${file.name}`);
            return;
          }

          // Variables (todas las columnas excepto lat/lon)
          const variables = Object.keys(data[0]).filter(
            (k) => !["latitude", "longitude", "valid_time"].includes(k)
          );

          // Asignar color a cada variable
          const variableColors = {};
          variables.forEach((v, i) => {
            variableColors[v] = colorScale(i / variables.length).hex();
          });

          newLayers.push({
            name: file.name,
            data,
            variables,
            colors: variableColors,
            visible: true,
          });

          if (newLayers.length === files.length) {
            setLayers((prev) => [...prev, ...newLayers]);
            setError("");
          }
        },
        error: (err) => {
          setError(`Error al leer ${file.name}: ${err.message}`);
        },
      });
    });
  };

  // Alternar visibilidad de una capa
  const toggleLayer = (index) => {
    setLayers((prev) =>
      prev.map((layer, i) =>
        i === index ? { ...layer, visible: !layer.visible } : layer
      )
    );
  };

  return (
    <div className="p-4 bg-gray-100 rounded-lg shadow-md">
      <h2 className="text-xl font-bold mb-2">
        🌍 Visualizador de Series en el Mapa
      </h2>

      <input
        type="file"
        accept=".csv"
        multiple
        onChange={handleFileUpload}
        className="block mb-4 border border-gray-300 p-2 rounded"
      />

      {error && <p className="text-red-600 mb-2">{error}</p>}

      <div className="flex gap-4">
        {/* Mapa */}
        <div className="w-3/4 h-[600px]">
          <MapContainer
            center={[4.5, -74.1]}
            zoom={5}
            style={{ height: "100%", width: "100%" }}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
            />

            {layers.map(
              (layer, i) =>
                layer.visible &&
                layer.variables.map((variable, j) => {
                  const color = layer.colors[variable];
                  const coords = layer.data
                    .filter(
                      (d) =>
                        !isNaN(d.latitude) &&
                        !isNaN(d.longitude) &&
                        d[variable] !== undefined
                    )
                    .map((d) => [d.latitude, d.longitude]);

                  if (coords.length === 0) return null;

                  return (
                    <Polyline
                      key={`${i}-${variable}`}
                      positions={coords}
                      color={color}
                      weight={3}
                    >
                      <Tooltip>
                        {layer.name} — {variable}
                      </Tooltip>
                    </Polyline>
                  );
                })
            )}
          </MapContainer>
        </div>

        {/* Leyenda */}
        <div className="w-1/4 bg-white p-3 rounded-lg shadow-lg overflow-y-auto max-h-[600px]">
          <h3 className="font-semibold mb-3">🧭 Leyenda</h3>

          {layers.length === 0 ? (
            <p className="text-gray-500 text-sm">No hay archivos cargados</p>
          ) : (
            layers.map((layer, i) => (
              <div
                key={i}
                className="border-b border-gray-300 pb-2 mb-3 flex flex-col gap-1"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={layer.visible}
                      onChange={() => toggleLayer(i)}
                      className="accent-blue-500"
                    />
                    <span className="font-medium text-sm truncate">
                      {layer.name}
                    </span>
                  </div>
                </div>

                {layer.visible && (
                  <ul className="pl-6 space-y-1 mt-1">
                    {layer.variables.map((v, j) => (
                      <li key={j} className="flex items-center gap-2">
                        <span
                          className="w-4 h-4 rounded"
                          style={{
                            backgroundColor: layer.colors[v],
                            border: "1px solid #555",
                          }}
                        ></span>
                        <span className="text-xs text-gray-700 truncate">
                          {v}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Mapseries;
