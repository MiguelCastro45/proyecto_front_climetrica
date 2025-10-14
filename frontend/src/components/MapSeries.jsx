import React, { useState, useMemo } from "react";
import {
  MapContainer,
  TileLayer,
  Polyline,
  Tooltip,
  LayersControl,
  LayerGroup,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import Papa from "papaparse";
import chroma from "chroma-js";

const { BaseLayer, Overlay } = LayersControl;

const Mapseries = () => {
  const [layers, setLayers] = useState([]);
  const [error, setError] = useState("");

  const colorScale = chroma.scale("Set2").mode("lch");

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files);
    const newLayers = [];

    files.forEach((file) => {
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

          const variables = Object.keys(data[0]).filter(
            (k) => !["latitude", "longitude", "valid_time"].includes(k)
          );

          const variableColors = {};
          const variableStats = {};

          variables.forEach((v, i) => {
            variableColors[v] = colorScale(i / variables.length).hex();

            const valores = data
              .map((d) => parseFloat(d[v]))
              .filter((val) => !isNaN(val));

            variableStats[v] = {
              min: Math.min(...valores),
              max: Math.max(...valores),
              avg:
                valores.reduce((a, b) => a + b, 0) / (valores.length || 1),
              count: valores.length,
            };
          });

          newLayers.push({
            name: file.name,
            data,
            variables,
            colors: variableColors,
            stats: variableStats,
            visible: true,
            variableVisibility: Object.fromEntries(
              variables.map((v) => [v, true])
            ),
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

  const toggleLayer = (index) => {
    setLayers((prev) =>
      prev.map((layer, i) =>
        i === index ? { ...layer, visible: !layer.visible } : layer
      )
    );
  };

  const toggleVariable = (layerIndex, variable) => {
    setLayers((prev) =>
      prev.map((layer, i) => {
        if (i !== layerIndex) return layer;
        return {
          ...layer,
          variableVisibility: {
            ...layer.variableVisibility,
            [variable]: !layer.variableVisibility[variable],
          },
        };
      })
    );
  };

  // 📊 Construir datos filtrados para la tabla
  const tableData = useMemo(() => {
    const rows = [];
    layers.forEach((layer) => {
      if (!layer.visible) return;
      layer.variables.forEach((variable) => {
        if (!layer.variableVisibility[variable]) return;
        layer.data.forEach((d) => {
          if (
            d.latitude !== undefined &&
            d.longitude !== undefined &&
            d[variable] !== undefined
          ) {
            rows.push({
              archivo: layer.name,
              variable,
              valor: d[variable],
              latitud: d.latitude,
              longitud: d.longitude,
              tiempo: d.valid_time || "N/A",
            });
          }
        });
      });
    });
    return rows;
  }, [layers]);

  return (
    <div className="p-4 bg-gray-100 rounded-lg shadow-md">
      <h2 className="text-xl font-bold mb-2 text-blue-700">
        🌍 Visualizador de Series y Variables Geográficas
      </h2>

      <input
        type="file"
        accept=".csv"
        multiple
        onChange={handleFileUpload}
        className="block mb-4 border border-gray-300 p-2 rounded bg-white"
      />

      {error && <p className="text-red-600 mb-2">{error}</p>}

      {/* Mapa y leyenda */}
      <div className="flex gap-4">
        {/* 🗺️ Mapa */}
        <div className="w-3/4 h-[600px] border border-gray-300 rounded-lg overflow-hidden shadow-lg">
          <MapContainer
            center={[4.5, -74.1]}
            zoom={5}
            style={{ height: "100%", width: "100%" }}
          >
            <LayersControl position="topright">
              <BaseLayer checked name="OpenStreetMap">
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              </BaseLayer>

              {layers.map(
                (layer, i) =>
                  layer.visible && (
                    <Overlay key={i} checked name={layer.name}>
                      <LayerGroup>
                        {layer.variables.map((variable, j) => {
                          if (!layer.variableVisibility[variable]) return null;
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
                                <div>
                                  <strong>{layer.name}</strong> <br />
                                  Variable: {variable}
                                </div>
                              </Tooltip>
                            </Polyline>
                          );
                        })}
                      </LayerGroup>
                    </Overlay>
                  )
              )}
            </LayersControl>
          </MapContainer>
        </div>

        {/* 📘 Leyenda lateral */}
        <div className="w-1/4 bg-white p-3 rounded-lg shadow-lg overflow-y-auto max-h-[600px]">
          <h3 className="font-semibold mb-3 text-gray-800 text-lg">
            🧭 Leyenda y Estadísticas
          </h3>

          {layers.length === 0 ? (
            <p className="text-gray-500 text-sm">No hay archivos cargados</p>
          ) : (
            layers.map((layer, i) => (
              <div
                key={i}
                className="border-b border-gray-300 pb-3 mb-3 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={layer.visible}
                      onChange={() => toggleLayer(i)}
                      className="accent-blue-500"
                    />
                    <span className="font-medium text-sm truncate text-blue-700">
                      {layer.name}
                    </span>
                  </div>
                </div>

                {layer.visible && (
                  <ul className="pl-6 space-y-1 mt-1">
                    {layer.variables.map((v, j) => {
                      const stats = layer.stats[v];
                      return (
                        <li key={j} className="flex flex-col gap-1">
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={layer.variableVisibility[v]}
                              onChange={() => toggleVariable(i, v)}
                              className="accent-green-600"
                            />
                            <span
                              className="w-4 h-4 rounded"
                              style={{
                                backgroundColor: layer.colors[v],
                                border: "1px solid #555",
                              }}
                            ></span>
                            <span className="text-xs text-gray-700 truncate font-medium">
                              {v}
                            </span>
                          </div>
                          <div className="ml-6 text-[11px] text-gray-600 grid grid-cols-2 gap-x-2">
                            <span>🔹 Mín: {stats.min.toFixed(2)}</span>
                            <span>🔹 Máx: {stats.max.toFixed(2)}</span>
                            <span>🔸 Prom: {stats.avg.toFixed(2)}</span>
                            <span>📍 Pts: {stats.count}</span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* 📊 Tabla de datos */}
      <div className="mt-6 bg-white rounded-lg shadow-lg p-4 overflow-x-auto">
        <h3 className="text-lg font-semibold text-gray-800 mb-2">
          📄 Datos de Variables Activas
        </h3>
        {tableData.length === 0 ? (
          <p className="text-gray-500 text-sm">No hay datos visibles</p>
        ) : (
          <table className="min-w-full text-sm border border-gray-300">
            <thead className="bg-gray-200 text-gray-700">
              <tr>
                <th className="border p-2">Archivo</th>
                <th className="border p-2">Variable</th>
                <th className="border p-2">Valor</th>
                <th className="border p-2">Latitud</th>
                <th className="border p-2">Longitud</th>
                <th className="border p-2">Tiempo</th>
              </tr>
            </thead>
            <tbody>
              {tableData.slice(0, 200).map((row, i) => (
                <tr key={i} className="hover:bg-gray-50">
                  <td className="border p-2">{row.archivo}</td>
                  <td className="border p-2">{row.variable}</td>
                  <td className="border p-2">{row.valor}</td>
                  <td className="border p-2">{row.latitud}</td>
                  <td className="border p-2">{row.longitud}</td>
                  <td className="border p-2">{row.tiempo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="text-xs text-gray-500 mt-1">
          Mostrando {Math.min(tableData.length, 200)} de {tableData.length} filas
        </p>
      </div>
    </div>
  );
};

export default Mapseries;
