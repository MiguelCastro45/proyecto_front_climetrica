import React, { useEffect, useState } from "react";
import api from "../services/api";
import { useNavigate } from "react-router-dom";

/*
  AdminUsers.jsx
  - Lista usuarios (GET /api/accounts/users/)  -> solo admin
  - Eliminar usuario (DELETE /api/accounts/users/:id/)
  - Editar usuario (PUT /api/accounts/users/:id/) -> abre modal con formulario precargado similar a Register.jsx
*/

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(true);

  // Edit modal state
  const [showEdit, setShowEdit] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState({
    nombres: "",
    apellidos: "",
    email: "",
    telefono: "",
    rol: "productor",
    password: "", // dejar vacío si no se quiere cambiar
  });

  const nav = useNavigate();

  // Helper para formatear errores del backend
  const formatError = (err) => {
    if (!err || !err.response || !err.response.data) return String(err?.message || err);
    const data = err.response.data;
    if (typeof data === "string") return data;
    if (data.detail) return data.detail;
    // data puede ser { email: ["..."], password: ["..."] }
    return Object.entries(data)
      .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
      .join(" | ");
  };

  // Cargar perfil y lista de usuarios (redirigir si no es admin)
  useEffect(() => {
    const fetch = async () => {
      try {
        const profile = await api.get("accounts/profile/");
        if (profile.data.rol !== "admin") {
          setMsg("Acceso denegado: Se requiere rol admin.");
          // redirigir a home (opcional)
          return nav("/home");
        }
        const res = await api.get("accounts/users/");
        setUsers(res.data);
      } catch (err) {
        setMsg("No autorizado o sesión expirada. Redirigiendo al login.");
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        nav("/login");
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [nav]);

  // Abrir modal de edición y precargar formulario
  const openEdit = (user) => {
    setEditingUser(user);
    setForm({
      nombres: user.nombres || "",
      apellidos: user.apellidos || "",
      email: user.email || "",
      telefono: user.telefono || "",
      rol: user.rol || "productor",
      password: "", // por seguridad, lo dejamos vacío
    });
    setShowEdit(true);
    setMsg("");
  };

  // Manejo de cambios en formulario
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  // Enviar actualización al backend
  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editingUser) return;

    // Construir payload: no incluimos password si está vacío
    const payload = {
      nombres: form.nombres,
      apellidos: form.apellidos,
      email: form.email,
      telefono: form.telefono,
      rol: form.rol,
    };
    if (form.password && form.password.trim() !== "") {
      payload.password = form.password;
    }

    try {
      const res = await api.put(`accounts/users/${editingUser.id}/`, payload);
      // Actualizar la lista local con los datos devueltos por la API
      setUsers((prev) => prev.map((u) => (u.id === res.data.id ? res.data : u)));
      setMsg("Usuario actualizado correctamente ✅");
      setShowEdit(false);
      setEditingUser(null);
    } catch (err) {
      setMsg(formatError(err));
    }
  };

  // Eliminar usuario con confirmación
  const handleDelete = async (id) => {
    if (!window.confirm("¿Seguro que deseas eliminar este usuario? Esta acción no se puede deshacer.")) return;
    try {
      await api.delete(`accounts/users/${id}/`);
      setUsers((prev) => prev.filter((u) => u.id !== id));
      setMsg("Usuario eliminado correctamente ✅");
    } catch (err) {
      setMsg(formatError(err));
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    nav("/login");
  };

  if (loading) return <div>Cargando...</div>;

  return (
    <div style={{ padding: 16 }}>
      <h2>Panel de administración — Usuarios</h2>
      <p style={{ color: "green" }}>{msg}</p>

      <table border="1" cellPadding="8" cellSpacing="0" style={{ width: "100%", marginTop: 12 }}>
        <thead>
          <tr>
            <th>ID</th>
            <th>Nombres</th>
            <th>Apellidos</th>
            <th>Email</th>
            <th>Rol</th>
            <th>Teléfono</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {users.length === 0 && (
            <tr>
              <td colSpan="7">No hay usuarios</td>
            </tr>
          )}
          {users.map((u) => (
            <tr key={u.id}>
              <td>{u.id}</td>
              <td>{u.nombres}</td>
              <td>{u.apellidos}</td>
              <td>{u.email}</td>
              <td>{u.rol}</td>
              <td>{u.telefono}</td>
              <td>
                <button onClick={() => openEdit(u)} style={{ marginRight: 8 }}>
                  Editar
                </button>
                <button onClick={() => handleDelete(u.id)}>Eliminar</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ marginTop: 12 }}>
        <button onClick={handleLogout}>Cerrar sesión</button>
      </div>

      {/* Modal de edición */}
      {showEdit && (
        <div className="modal-overlay" style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)",
          display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999
        }}>
          <div className="modal" style={{ background: "#fff", padding: 20, borderRadius: 8, width: "90%", maxWidth: 560 }}>
            <h3>Editar usuario: {editingUser?.email}</h3>

            <form onSubmit={handleUpdate}>
              <div style={{ display: "grid", gap: 8 }}>
                <input name="nombres" placeholder="Nombres" value={form.nombres} onChange={handleChange} required />
                <input name="apellidos" placeholder="Apellidos" value={form.apellidos} onChange={handleChange} required />
                <input name="email" placeholder="Correo" value={form.email} onChange={handleChange} required type="email" />
                <select name="rol" value={form.rol} onChange={handleChange}>
                  <option value="productor">Productor</option>
                  <option value="inversionista">Inversionista</option>
                  <option value="proveedor">Proveedor</option>
                  <option value="admin">Administrador</option>
                </select>
                <input name="telefono" placeholder="Teléfono" value={form.telefono} onChange={handleChange} />
                <input name="password" placeholder="Contraseña (dejar vacío para no cambiar)" type="password" value={form.password} onChange={handleChange} />

                <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                  <button type="submit">Actualizar</button>
                  <button type="button" onClick={() => { setShowEdit(false); setEditingUser(null); setMsg(""); }}>
                    Cancelar
                  </button>
                </div>
              </div>
            </form>

            <div style={{ marginTop: 8 }}>
              <small>
                Nota: si dejas el campo "Contraseña" vacío, la contraseña del usuario no cambiará. La encriptación se hace en el backend.
              </small>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
