// src/components/Register.jsx
import React, { useState } from "react";
import api from "../services/api";
import { useNavigate, Link } from "react-router-dom";

export default function Register() {
  const [form, setForm] = useState({
    nombres: "",
    apellidos: "",
    email: "",
    password: "",
    telefono: "",
    rol: "productor", // valor por defecto
  });
  const [msg, setMsg] = useState("");
  const nav = useNavigate();

  const showMessage = (text) => {
    setMsg(text);
    setTimeout(() => setMsg(""), 3000);
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post("accounts/register/", form);
      showMessage("✅ Registro exitoso, redirigiendo al login...");
      setTimeout(() => nav("/login"), 1500);
    } catch (err) {
      showMessage("❌ Error al registrar, verifica los datos");
    }
  };

  return (
    <div style={{ maxWidth: "500px", margin: "auto", textAlign: "center" }}>
      <h2>Registro de Usuario</h2>
      <form onSubmit={handleSubmit}>
        <input
          required
          placeholder="Nombres"
          name="nombres"
          value={form.nombres}
          onChange={handleChange}
          style={{ display: "block", margin: "10px auto", padding: "8px", width: "90%" }}
        />
        <input
          required
          placeholder="Apellidos"
          name="apellidos"
          value={form.apellidos}
          onChange={handleChange}
          style={{ display: "block", margin: "10px auto", padding: "8px", width: "90%" }}
        />
        <input
          required
          type="email"
          placeholder="Correo"
          name="email"
          value={form.email}
          onChange={handleChange}
          style={{ display: "block", margin: "10px auto", padding: "8px", width: "90%" }}
        />
        <input
          required
          type="password"
          placeholder="Contraseña"
          name="password"
          value={form.password}
          onChange={handleChange}
          style={{ display: "block", margin: "10px auto", padding: "8px", width: "90%" }}
        />
        <input
          placeholder="Teléfono"
          name="telefono"
          value={form.telefono}
          onChange={handleChange}
          style={{ display: "block", margin: "10px auto", padding: "8px", width: "90%" }}
        />

        <select
          name="rol"
          value={form.rol}
          onChange={handleChange}
          style={{ display: "block", margin: "10px auto", padding: "8px", width: "90%" }}
        >
          <option value="productor">Productor</option>
          <option value="inversionista">Inversionista</option>
          <option value="proveedor">Proveedor</option>
        </select>

        <button type="submit" style={{ marginTop: "10px", padding: "8px 20px" }}>
          Registrarse
        </button>
      </form>

      {/* Mensajes temporales */}
      {msg && <p style={{ marginTop: "15px", fontWeight: "bold" }}>{msg}</p>}

      {/* Enlace al login */}
      <p style={{ marginTop: "20px" }}>
        ¿Ya tienes cuenta?{" "}
        <Link to="/login" style={{ color: "blue", textDecoration: "underline" }}>
          Inicia sesión aquí
        </Link>
      </p>
    </div>
  );
}
