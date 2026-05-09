import { useState } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import Swal from "sweetalert2";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post("http://localhost:3000/api/login", { email, password });
      localStorage.setItem("token", res.data.token);

      Swal.fire({
        icon: "success", title: "¡Bienvenido!", toast: true, position: "top-end", showConfirmButton: false, timer: 1500
      });
      navigate("/dashboard");
    } catch (err) {
      Swal.fire({
        icon: "error", title: "Acceso denegado", text: "Credenciales incorrectas", confirmButtonColor: "#059669"
      });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-900 to-slate-800">
      <div className="bg-white p-8 rounded-2xl shadow-2xl w-80 border-t-4 border-emerald-500">
        <div className="text-center mb-6">
          <h1 className="text-3xl font-black text-emerald-600 mb-1">Nova Salud</h1>
          <h2 className="text-sm font-semibold text-slate-500">Sistema POS & Inventario</h2>
        </div>

        <form onSubmit={handleLogin}>
          <input required className="w-full mb-4 p-2 border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-emerald-400" placeholder="Correo electrónico" onChange={(e) => setEmail(e.target.value)} />
          <input required type="password" className="w-full mb-6 p-2 border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-emerald-400" placeholder="Contraseña" onChange={(e) => setPassword(e.target.value)} />

          <button type="submit" className="w-full bg-emerald-600 text-white font-bold p-2 rounded hover:bg-emerald-700 transition shadow-lg">
            Ingresar al Sistema
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          ¿Personal nuevo?{" "}
          <Link to="/register" className="text-emerald-600 font-bold hover:underline">
            Solicitar acceso
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Login;