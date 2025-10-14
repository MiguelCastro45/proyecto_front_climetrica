// src/components/Login.jsx
import React, { useState } from "react";
import api from "../services/api";
import { useNavigate, Link } from "react-router-dom";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const nav = useNavigate();

  const showMessage = (text) => {
    setMsg(text);
    setTimeout(() => setMsg(""), 3000); // mensaje desaparece en 3s
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // 👇 Aseguramos que enviamos email y password
      const res = await api.post("accounts/token/", { email, password });

      localStorage.setItem("access_token", res.data.access);
      localStorage.setItem("refresh_token", res.data.refresh);

      showMessage("✅ Logeo con éxito");

      // Pedimos el perfil del usuario logueado
      const prof = await api.get("accounts/profile/");
      const role = prof.data.rol;

      // Redirección según rol
      setTimeout(() => {
        if (role === "admin") nav("/admin");
        else nav("/home");
      }, 1000);
    } catch (err) {
      showMessage("❌ Error: correo o clave incorrecta");
    }
  };

  return (
    <div style={{ maxWidth: "400px", margin: "auto", textAlign: "center" }}>
      <h2>Iniciar sesión</h2>
      <form onSubmit={handleSubmit}>
        <input
          required
          placeholder="Correo"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          type="email"
          style={{ display: "block", margin: "10px auto", padding: "8px", width: "90%" }}
        />
        <input
          required
          placeholder="Contraseña"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{ display: "block", margin: "10px auto", padding: "8px", width: "90%" }}
        />
        <button type="submit" style={{ marginTop: "10px", padding: "8px 20px" }}>
          Entrar
        </button>
      </form>

      {/* Mensajes temporales */}
      {msg && <p style={{ marginTop: "15px", fontWeight: "bold" }}>{msg}</p>}

      {/* Enlace al formulario de registro */}
      <p style={{ marginTop: "20px" }}>
        ¿No tienes cuenta?{" "}
        <Link to="/register" style={{ color: "blue", textDecoration: "underline" }}>
          Regístrate aquí
        </Link>
      </p>
    </div>
  );
}
