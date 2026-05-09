import { useEffect, useState, useCallback, useMemo } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";

function Dashboard() {
  const [activeTab, setActiveTab] = useState("pos");
  const [products, setProducts] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [stats, setStats] = useState({ totalProducts: 0, lowStockProducts: 0, outOfStockProducts: 0, totalRevenue: 0 });

  // Estado para el Punto de Venta (Carrito)
  const [cart, setCart] = useState([]);

  // Estado para Modal de Inventario
  const [showProductModal, setShowProductModal] = useState(false);
  const [productForm, setProductForm] = useState({ id: null, code: "", name: "", description: "", price: "", stock: "", minStock: "" });

  // estado de perfiles y usuarios
  const [profile, setProfile] = useState(null);
  const [users, setUsers] = useState([]);
  const [showUserModal, setShowUserModal] = useState(false);
  const [newUserForm, setNewUserForm] = useState({ username: "", email: "", password: "" });

  // ESTADOS PARA VENTAS Y REPORTES
  const [sales, setSales] = useState([]);
  const [salesPage, setSalesPage] = useState(1);
  const [reportView, setReportView] = useState("alertas");

  // Paginación 
  const [posPage, setPosPage] = useState(1);
  const [inventoryPage, setInventoryPage] = useState(1);
  const [alertsPage, setAlertsPage] = useState(1);
  const [usersPage, setUsersPage] = useState(1);

  // Constante: Cuántos elementos por página queremos
  const ITEMS_PER_PAGE = 6;

  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const handleLogout = useCallback(() => {
    localStorage.removeItem("token");
    navigate("/");
  }, [navigate]);

  const api = useMemo(() => axios.create({
    baseURL: "http://localhost:3000/api",
    headers: { Authorization: `Bearer ${token}` }
  }), [token]);

  // Actualizamos fetchData para traer el perfil
  const fetchData = useCallback(async () => {
    try {
      const [prodRes, alertsRes, statsRes, profileRes, usersRes, salesRes] = await Promise.all([
        api.get("/products"),
        api.get("/products/alerts"),
        api.get("/dashboard/stats"),
        api.get("/profile"),
        api.get("/users"),
        api.get("/sales")
      ]);
      setProducts(prodRes.data);
      setAlerts(alertsRes.data);
      setStats(statsRes.data);
      setProfile(profileRes.data);
      setUsers(usersRes.data);
      setSales(salesRes.data);
    } catch (error) {
      console.error("Error al obtener datos:", error);
      if (error.response?.status === 401) handleLogout();
    }
  }, [api, handleLogout]);

  //registrar personal
  const handleRegisterEmployee = async (e) => {
    e.preventDefault();
    try {
      await api.post("/register", newUserForm);
      Swal.fire({ icon: "success", title: "Personal registrado", text: `Se ha creado la cuenta para ${newUserForm.username}` });
      setNewUserForm({ username: "", email: "", password: "" });
      setShowUserModal(false);
      fetchData();
    } catch (error) {
      Swal.fire({ icon: "error", title: "Error", text: error.response?.data?.error || "No se pudo registrar" });
    }
  };

  //useEffect para cargar datos
  useEffect(() => {
    if (!token) navigate("/");
    else fetchData();
  }, [token, navigate, fetchData]);

  // --- Funciones de Inventario ---
  const openCreateModal = () => {
    setProductForm({ id: null, code: "", name: "", description: "", price: "", stock: "", minStock: "" });
    setShowProductModal(true);
  };

  const openEditModal = (p) => {
    setProductForm({ id: p.id, code: p.code, name: p.name, description: p.description || "", price: p.price, stock: p.stock, minStock: p.minStock });
    setShowProductModal(true);
  };

  const handleSubmitProduct = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...productForm, price: parseFloat(productForm.price), stock: parseInt(productForm.stock), minStock: parseInt(productForm.minStock) };
      if (productForm.id) {
        await api.put(`/products/${productForm.id}`, payload);
        Swal.fire({ icon: "success", title: "Actualizado", toast: true, position: "top-end", showConfirmButton: false, timer: 1500 });
      } else {
        await api.post("/products", payload);
        Swal.fire({ icon: "success", title: "Registrado", toast: true, position: "top-end", showConfirmButton: false, timer: 1500 });
      }
      setShowProductModal(false);
      fetchData();
    } catch (error) {
      Swal.fire({ icon: "error", title: "Error", text: error.response?.data?.error || "Error al guardar" });
    }
  };

  const handleDeleteProduct = async (id) => {
    const result = await Swal.fire({ title: '¿Eliminar producto?', icon: 'warning', showCancelButton: true, confirmButtonColor: '#ef4444' });
    if (result.isConfirmed) {
      try {
        await api.delete(`/products/${id}`);
        fetchData();
        Swal.fire({ icon: "success", title: "Eliminado", toast: true, position: "top-end", showConfirmButton: false, timer: 1500 });
      } catch (error) {
        Swal.fire({ icon: "error", title: "Error", text: error.response?.data?.error });
      }
    }
  };

  // --- Funciones del Punto de Venta (POS) ---
  const addToCart = (product) => {
    if (product.stock === 0) return Swal.fire({ icon: 'warning', title: 'Agotado', text: 'No hay stock de este producto' });

    setCart(prev => {
      const exists = prev.find(item => item.productId === product.id);
      if (exists) {
        if (exists.quantity >= product.stock) {
          Swal.fire({ icon: 'warning', title: 'Límite', text: 'No hay más stock disponible', toast: true, position: 'top-end', timer: 1500, showConfirmButton: false });
          return prev;
        }
        return prev.map(item => item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { productId: product.id, name: product.name, price: product.price, quantity: 1, maxStock: product.stock }];
    });
  };

  const removeFromCart = (productId) => setCart(prev => prev.filter(item => item.productId !== productId));

  const totalCart = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    try {
      const items = cart.map(item => ({ productId: item.productId, quantity: item.quantity }));
      await api.post("/sales", { items });
      Swal.fire({ icon: "success", title: "Venta completada", text: `Total cobrado: S/ ${totalCart.toFixed(2)}` });
      setCart([]);
      fetchData();
    } catch (error) {
      Swal.fire({ icon: "error", title: "Error en la venta", text: error.response?.data?.error });
    }
  };

  // Función para obtener solo los items de la página actual
  const getPaginatedData = (dataArray, currentPage) => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    return dataArray.slice(startIndex, endIndex);
  };

  // Componente reutilizable para los botones de paginación
  const PaginationControls = ({ currentPage, setPage, totalItems }) => {
    const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);
    if (totalPages <= 1) return null; // No mostrar si solo hay 1 página

    return (
      <div className="flex items-center justify-between mt-4 border-t pt-4">
        <span className="text-sm text-slate-500">
          Página {currentPage} de {totalPages}
        </span>
        <div className="flex gap-2">
          <button
            onClick={() => setPage(prev => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
            className="px-3 py-1 bg-slate-100 text-slate-600 rounded disabled:opacity-50 hover:bg-slate-200 transition"
          >
            ← Anterior
          </button>
          <button
            onClick={() => setPage(prev => Math.min(prev + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="px-3 py-1 bg-slate-100 text-slate-600 rounded disabled:opacity-50 hover:bg-slate-200 transition"
          >
            Siguiente →
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      {/* Header */}
      <div className="bg-emerald-700 text-white p-6 rounded-xl shadow-lg flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">⚕️ Nova Salud <span className="text-emerald-300 font-normal text-lg">| Gestión Farmacéutica</span></h2>
        </div>
        <button onClick={handleLogout} className="bg-red-500/20 text-red-100 border border-red-500/50 px-4 py-2 rounded hover:bg-red-500 hover:text-white transition">
          Cerrar sesión
        </button>
      </div>

      {/* Navegación */}
      <div className="flex gap-4 mb-6 border-b border-slate-200 pb-2 overflow-x-auto">
        <button onClick={() => setActiveTab("pos")} className={`px-4 py-2 font-semibold whitespace-nowrap ${activeTab === "pos" ? "text-emerald-700 border-b-2 border-emerald-700" : "text-slate-500"}`}>🛒 Ventas</button>
        <button onClick={() => setActiveTab("inventario")} className={`px-4 py-2 font-semibold whitespace-nowrap ${activeTab === "inventario" ? "text-emerald-700 border-b-2 border-emerald-700" : "text-slate-500"}`}>📦 Inventario</button>
        <button onClick={() => setActiveTab("dashboard")} className={`px-4 py-2 font-semibold whitespace-nowrap ${activeTab === "dashboard" ? "text-emerald-700 border-b-2 border-emerald-700" : "text-slate-500"}`}>📊 Reportes</button>
        <button onClick={() => setActiveTab("personal")} className={`px-4 py-2 font-semibold whitespace-nowrap ${activeTab === "personal" ? "text-emerald-700 border-b-2 border-emerald-700" : "text-slate-500"}`}>👥 Personal</button>
        <button onClick={() => setActiveTab("perfil")} className={`px-4 py-2 font-semibold whitespace-nowrap ${activeTab === "perfil" ? "text-emerald-700 border-b-2 border-emerald-700" : "text-slate-500"}`}>👤 Mi Perfil</button>
      </div>

      {/* Vistas */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 min-h-[60vh]">

        {/* --- VISTA: POS --- */}
        {activeTab === "pos" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 border-r pr-6">
              <h3 className="text-lg font-bold mb-4 text-slate-700">Catálogo de Productos</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {getPaginatedData(products, posPage).map(p => (
                  <div key={p.id} onClick={() => addToCart(p)} className={`p-4 border rounded-lg cursor-pointer transition hover:shadow-md ${p.stock === 0 ? 'opacity-50 bg-slate-100' : 'bg-white border-emerald-100 hover:border-emerald-400'}`}>
                    <div className="font-bold text-slate-800">{p.name}</div>
                    <div className="text-sm text-slate-500 mb-2">Cód: {p.code}</div>
                    <div className="flex justify-between items-center">
                      <span className="text-emerald-600 font-bold">S/ {p.price}</span>
                      <span className={`text-xs px-2 py-1 rounded ${p.stock > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>{p.stock} ud.</span>
                    </div>
                  </div>
                ))}
              </div>
              <PaginationControls currentPage={posPage} setPage={setPosPage} totalItems={products.length} />
            </div>
            <div>
              <h3 className="text-lg font-bold mb-4 text-slate-700">Ticket de Venta</h3>
              <div className="bg-slate-50 p-4 rounded-lg min-h-[300px] flex flex-col">
                <div className="flex-grow">
                  {cart.length === 0 ? <p className="text-slate-400 text-center mt-10">Carrito vacío</p> : (
                    cart.map(item => (
                      <div key={item.productId} className="flex justify-between items-center mb-3 bg-white p-2 border rounded shadow-sm">
                        <div>
                          <div className="font-semibold text-sm">{item.name}</div>
                          <div className="text-xs text-slate-500">{item.quantity} x S/ {item.price}</div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-sm">S/ {(item.quantity * item.price).toFixed(2)}</span>
                          <button onClick={() => removeFromCart(item.productId)} className="text-red-500 font-bold hover:text-red-700">×</button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <div className="border-t pt-4 mt-4">
                  <div className="flex justify-between text-xl font-bold mb-4">
                    <span>Total:</span>
                    <span className="text-emerald-700">S/ {totalCart.toFixed(2)}</span>
                  </div>
                  <button onClick={handleCheckout} disabled={cart.length === 0} className="w-full bg-emerald-600 text-white py-3 rounded-lg font-bold text-lg hover:bg-emerald-700 transition disabled:bg-slate-300">
                    Cobrar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- VISTA: INVENTARIO --- */}
        {activeTab === "inventario" && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-700">Gestión de Medicamentos</h3>
              <button onClick={openCreateModal} className="bg-emerald-600 text-white px-4 py-2 rounded hover:bg-emerald-700 transition">+ Nuevo Producto</button>
            </div>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b text-slate-600 bg-slate-50">
                  <th className="p-3">Código</th>
                  <th className="p-3">Nombre</th>
                  <th className="p-3">Precio</th>
                  <th className="p-3">Stock</th>
                  <th className="p-3">Mínimo</th>
                  <th className="p-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {getPaginatedData(products, inventoryPage).map(p => (
                  <tr key={p.id} className="border-b hover:bg-slate-50">
                    <td className="p-3 font-medium text-slate-800">{p.code}</td>
                    <td className="p-3">{p.name} <br /><span className="text-xs text-slate-400">{p.description}</span></td>
                    <td className="p-3 font-semibold text-emerald-600">S/ {p.price}</td>
                    <td className="p-3">
                      <span className={`px-2 py-1 rounded text-sm font-bold ${p.stock === 0 ? 'bg-red-100 text-red-700' : p.stock <= p.minStock ? 'bg-yellow-100 text-yellow-700' : 'bg-emerald-100 text-emerald-700'}`}>
                        {p.stock}
                      </span>
                    </td>
                    <td className="p-3 text-slate-500">{p.minStock}</td>
                    <td className="p-3 text-right">
                      <button onClick={() => openEditModal(p)} className="text-blue-500 hover:text-blue-700 font-bold text-sm mr-3">Editar</button>
                      <button onClick={() => handleDeleteProduct(p.id)} className="text-red-500 hover:text-red-700 font-bold text-sm">Eliminar</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <PaginationControls currentPage={inventoryPage} setPage={setInventoryPage} totalItems={products.length} />
          </div>
        )}

        {/* --- VISTA: DASHBOARD --- */}
        {activeTab === "dashboard" && (
          <div>
            {/* Tarjetas de Estadísticas (Se mantienen siempre visibles) */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
              <div className="bg-emerald-50 p-4 rounded-lg border border-emerald-200">
                <div className="text-emerald-600 text-sm font-bold">Total Ingresos</div>
                <div className="text-3xl font-black text-emerald-800">S/ {stats.totalRevenue || 0}</div>
              </div>
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <div className="text-blue-600 text-sm font-bold">Productos Catálogo</div>
                <div className="text-3xl font-black text-blue-800">{stats.totalProducts || 0}</div>
              </div>
              <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                <div className="text-yellow-600 text-sm font-bold">Alertas Stock Bajo</div>
                <div className="text-3xl font-black text-yellow-800">{stats.lowStockProducts || 0}</div>
              </div>
              <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                <div className="text-red-600 text-sm font-bold">Productos Agotados</div>
                <div className="text-3xl font-black text-red-800">{stats.outOfStockProducts || 0}</div>
              </div>
            </div>

            {/* Sub-navegación de Reportes */}
            <div className="flex gap-4 mb-6 border-b border-slate-200 pb-2">
              <button
                onClick={() => setReportView("alertas")}
                className={`px-4 py-2 font-semibold ${reportView === "alertas" ? "text-emerald-700 border-b-2 border-emerald-700" : "text-slate-500"}`}
              >
                ⚠️ Alertas de Reposición
              </button>
              <button
                onClick={() => setReportView("ventas")}
                className={`px-4 py-2 font-semibold ${reportView === "ventas" ? "text-emerald-700 border-b-2 border-emerald-700" : "text-slate-500"}`}
              >
                🧾 Historial de Ventas
              </button>
            </div>

            {/* Sub-Vista: Alertas */}
            {reportView === "alertas" && (
              <div>
                {alerts.length === 0 ? (
                  <div className="text-slate-500 text-center py-8">No hay alertas. El inventario está saludable.</div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {getPaginatedData(alerts, alertsPage).map(a => (
                        <div key={a.id} className={`p-4 rounded-lg border-l-4 shadow-sm flex justify-between items-center bg-white ${a.stock === 0 ? 'border-red-500' : 'border-yellow-500'}`}>
                          <div>
                            <div className="font-bold text-slate-800">{a.name} (Cód: {a.code})</div>
                            <div className="text-sm text-slate-500">Mínimo requerido: {a.minStock}</div>
                          </div>
                          <div className="text-right">
                            <div className={`text-2xl font-black ${a.stock === 0 ? 'text-red-500' : 'text-yellow-600'}`}>{a.stock}</div>
                            <div className="text-xs font-bold text-slate-400">STOCK ACTUAL</div>
                          </div>
                        </div>
                      ))}
                    </div>
                    <PaginationControls currentPage={alertsPage} setPage={setAlertsPage} totalItems={alerts.length} />
                  </>
                )}
              </div>
            )}

            {/* Sub-Vista: Historial de Ventas */}
            {reportView === "ventas" && (
              <div>
                {sales.length === 0 ? (
                  <div className="text-slate-500 text-center py-8">No hay ventas registradas aún.</div>
                ) : (
                  <>
                    <div className="space-y-4">
                      {getPaginatedData(sales, salesPage).map(sale => (
                        <div key={sale.id} className="border rounded-lg p-4 bg-white shadow-sm hover:shadow-md transition">
                          <div className="flex justify-between items-center border-b pb-2 mb-2">
                            <div>
                              <span className="font-bold text-slate-700 text-lg">Ticket #{sale.id}</span>
                              <span className="text-sm text-slate-500 ml-3">
                                {new Date(sale.saleDate || sale.createdAt).toLocaleString('es-PE')}
                              </span>
                            </div>
                            <div className="text-emerald-600 font-bold text-xl">
                              S/ {parseFloat(sale.total).toFixed(2)}
                            </div>
                          </div>

                          <div className="text-sm text-slate-600 mb-2">
                            <span className="font-bold">Atendido por:</span> {sale.user?.username || 'Desconocido'}
                          </div>

                          {/* Detalles de los productos comprados */}
                          <div className="bg-slate-50 p-3 rounded border border-slate-100">
                            <div className="text-xs font-bold text-slate-400 mb-2 uppercase">Productos adquiridos:</div>
                            <ul className="text-sm text-slate-600 space-y-1">
                              {sale.details?.map(detail => (
                                <li key={detail.id} className="flex justify-between items-center">
                                  <span>
                                    <span className="font-bold mr-2">{detail.quantity}x</span>
                                    {detail.product?.name || 'Producto eliminado'}
                                  </span>
                                  <span className="font-mono text-slate-500">
                                    S/ {parseFloat(detail.subtotal).toFixed(2)}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      ))}
                    </div>
                    <PaginationControls currentPage={salesPage} setPage={setSalesPage} totalItems={sales.length} />
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* --- VISTA: PERSONAL (LISTA) --- */}
        {activeTab === "personal" && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-700">Gestión de Personal</h3>
              <button onClick={() => setShowUserModal(true)} className="bg-emerald-600 text-white px-4 py-2 rounded hover:bg-emerald-700 transition">
                + Nuevo Personal
              </button>
            </div>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b text-slate-600 bg-slate-50">
                  <th className="p-3">ID Empleado</th>
                  <th className="p-3">Nombre</th>
                  <th className="p-3">Correo Institucional</th>
                  <th className="p-3">Fecha de Ingreso</th>
                </tr>
              </thead>
              <tbody>
                {getPaginatedData(users, usersPage).map(u => (
                  <tr key={u.id} className="border-b hover:bg-slate-50">
                    <td className="p-3 font-mono text-slate-500">#000{u.id}</td>
                    <td className="p-3 font-medium text-slate-800">{u.username}</td>
                    <td className="p-3">{u.email}</td>
                    <td className="p-3 text-sm text-slate-500">
                      {new Date(u.createdAt).toLocaleDateString('es-PE')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <PaginationControls currentPage={usersPage} setPage={setUsersPage} totalItems={users.length} />
          </div>
        )}

        {/* --- VISTA: MI PERFIL --- */}
        {activeTab === "perfil" && profile && (
          <div className="max-w-md mx-auto text-center">
            <div className="w-24 h-24 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center text-4xl font-bold mx-auto mb-4 border-4 border-emerald-500">
              {profile.username.charAt(0).toUpperCase()}
            </div>
            <h3 className="text-2xl font-bold text-slate-800">{profile.username}</h3>
            <p className="text-slate-500 mb-6">{profile.email}</p>

            <div className="bg-slate-50 p-4 rounded-lg border text-left">
              <div className="mb-3">
                <span className="text-xs font-bold text-slate-400 block uppercase">ID de Empleado</span>
                <span className="font-mono text-slate-700">#000{profile.id}</span>
              </div>
              <div>
                <span className="text-xs font-bold text-slate-400 block uppercase">Miembro desde</span>
                <span className="text-slate-700">
                  {new Date(profile.createdAt).toLocaleDateString('es-PE', { year: 'numeric', month: 'long', day: 'numeric' })}
                </span>
              </div>
            </div>

            <button onClick={handleLogout} className="mt-8 text-red-500 font-bold hover:underline">
              Cerrar sesión de forma segura
            </button>
          </div>
        )}

      </div>

      {/* Modal Inventario */}
      {showProductModal && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h3 className="text-xl font-bold mb-4 text-emerald-800">{productForm.id ? "Editar Producto" : "Nuevo Producto"}</h3>
            <form onSubmit={handleSubmitProduct} className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-4">
                <input required placeholder="Código" className="p-2 border rounded outline-none focus:ring-2 focus:ring-emerald-500" value={productForm.code} onChange={e => setProductForm({ ...productForm, code: e.target.value })} />
                <input required placeholder="Precio (S/)" type="number" step="0.01" className="p-2 border rounded outline-none focus:ring-2 focus:ring-emerald-500" value={productForm.price} onChange={e => setProductForm({ ...productForm, price: e.target.value })} />
              </div>
              <input required placeholder="Nombre Comercial" className="p-2 border rounded outline-none focus:ring-2 focus:ring-emerald-500" value={productForm.name} onChange={e => setProductForm({ ...productForm, name: e.target.value })} />
              <textarea placeholder="Descripción / Componentes" className="p-2 border rounded resize-none outline-none focus:ring-2 focus:ring-emerald-500" rows="2" value={productForm.description} onChange={e => setProductForm({ ...productForm, description: e.target.value })} />
              <div className="grid grid-cols-2 gap-4">
                <input required placeholder="Stock Inicial" type="number" className="p-2 border rounded outline-none focus:ring-2 focus:ring-emerald-500" value={productForm.stock} onChange={e => setProductForm({ ...productForm, stock: e.target.value })} />
                <input required placeholder="Stock Mínimo (Alerta)" type="number" className="p-2 border rounded outline-none focus:ring-2 focus:ring-emerald-500" value={productForm.minStock} onChange={e => setProductForm({ ...productForm, minStock: e.target.value })} />
              </div>
              <div className="flex justify-end gap-2 mt-4 pt-4 border-t">
                <button type="button" onClick={() => setShowProductModal(false)} className="px-4 py-2 text-slate-500 hover:bg-slate-100 rounded font-semibold">Cancelar</button>
                <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded hover:bg-emerald-700 transition font-bold">
                  {productForm.id ? "Actualizar" : "Guardar Producto"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Registro de Personal */}
      {showUserModal && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h3 className="text-xl font-bold mb-2 text-emerald-800">Registro de Nuevo Personal</h3>
            <p className="text-sm text-slate-500 mb-6">
              Ingresa los datos del nuevo compañero para darle acceso al sistema.
            </p>
            <form onSubmit={handleRegisterEmployee} className="flex flex-col gap-4">
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Nombre Completo</label>
                <input required className="w-full p-2 border rounded mt-1 outline-none focus:ring-2 focus:ring-emerald-500" value={newUserForm.username} onChange={e => setNewUserForm({ ...newUserForm, username: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Correo Institucional</label>
                <input required type="email" className="w-full p-2 border rounded mt-1 outline-none focus:ring-2 focus:ring-emerald-500" value={newUserForm.email} onChange={e => setNewUserForm({ ...newUserForm, email: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Contraseña Temporal</label>
                <input required type="password" className="w-full p-2 border rounded mt-1 outline-none focus:ring-2 focus:ring-emerald-500" value={newUserForm.password} onChange={e => setNewUserForm({ ...newUserForm, password: e.target.value })} />
              </div>
              <div className="flex justify-end gap-2 mt-4 pt-4 border-t">
                <button type="button" onClick={() => setShowUserModal(false)} className="px-4 py-2 text-slate-500 hover:bg-slate-100 rounded font-semibold">Cancelar</button>
                <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded hover:bg-emerald-700 transition font-bold">Registrar Compañero</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;