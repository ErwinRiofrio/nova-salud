import { useState } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import Swal from "sweetalert2";

function Register() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post("http://localhost:3000/api/register", { username, email, password });
      Swal.fire({
        icon: "success", title: "¡Personal Registrado!", text: res.data.message, confirmButtonColor: "#059669"
      });
      navigate("/");
    } catch (err) {
      Swal.fire({
        icon: "error", title: "Error", text: err.response?.data?.error || "Ocurrió un error", confirmButtonColor: "#059669"
      });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-900 to-slate-800">
      <div className="bg-white p-8 rounded-2xl shadow-2xl w-96 border-t-4 border-emerald-500">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-black text-emerald-600 mb-1">Registro de Personal</h1>
          <h2 className="text-sm font-semibold text-slate-500">Nova Salud</h2>
        </div>

        <form onSubmit={handleRegister} className="flex flex-col gap-4">
          <input required className="w-full p-2 border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-emerald-400" placeholder="Nombre completo o Usuario" onChange={(e) => setUsername(e.target.value)} />
          <input required type="email" className="w-full p-2 border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-emerald-400" placeholder="Correo Institucional" onChange={(e) => setEmail(e.target.value)} />
          <input required type="password" className="w-full p-2 border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-emerald-400" placeholder="Contraseña segura" onChange={(e) => setPassword(e.target.value)} />

          <button type="submit" className="w-full bg-emerald-600 text-white font-bold p-2 rounded hover:bg-emerald-700 transition shadow-lg mt-2">
            Crear Cuenta
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          ¿Ya tienes credenciales?{" "}
          <Link to="/" className="text-emerald-600 font-bold hover:underline">
            Inicia sesión aquí
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Register;