import axios from 'axios';
import React, { useEffect, useMemo, useState } from 'react';
import { formatCurrency } from './marcasVenta';

interface ProveedorVenta {
  venta: number;
  Identificacion: string;
  nombre: string;
}

const API_URL = `${import.meta.env.VITE_APP_MICRO_GRAPH}ventas/total-proveedor`;

const TablaVentasProveedor: React.FC = () => {
  const [datos, setDatos] = useState<ProveedorVenta[]>([]);
  const [cargando, setCargando] = useState<boolean>(true);

  // Estados extras
  const [busqueda, setBusqueda] = useState("");
  const [ordenColumna, setOrdenColumna] = useState<keyof ProveedorVenta | null>(null);
  const [ordenDireccion, setOrdenDireccion] = useState<"asc" | "desc">("asc");

  // Paginación
  const [paginaActual, setPaginaActual] = useState(1);
  const filasPorPagina = 10;

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await axios.get(API_URL);
        setDatos(response.data);
      } catch (error) {
        console.error("Error al cargar los datos:", error);
      } finally {
        setCargando(false);
      }
    };

    fetchData();
  }, []);

  // Filtrar por texto
  const datosFiltrados = useMemo(() => {
    return datos.filter(item =>
      item.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      item.Identificacion.includes(busqueda)
    );
  }, [busqueda, datos]);

  // Ordenamiento
  const datosOrdenados = useMemo(() => {
    if (!ordenColumna) return datosFiltrados;

    return [...datosFiltrados].sort((a, b) => {
      const x = a[ordenColumna];
      const y = b[ordenColumna];

      if (typeof x === "number" && typeof y === "number") {
        return ordenDireccion === "asc" ? x - y : y - x;
      }

      return ordenDireccion === "asc"
        ? String(x).localeCompare(String(y))
        : String(y).localeCompare(String(x));
    });
  }, [datosFiltrados, ordenColumna, ordenDireccion]);

  // Paginación
  const totalPaginas = Math.max(1, Math.ceil(datosOrdenados.length / filasPorPagina));
  const inicio = (paginaActual - 1) * filasPorPagina;
  const datosPagina = datosOrdenados.slice(inicio, inicio + filasPorPagina);

  const cambiarOrden = (col: keyof ProveedorVenta) => {
    if (ordenColumna === col) {
      setOrdenDireccion(ordenDireccion === "asc" ? "desc" : "asc");
    } else {
      setOrdenColumna(col);
      setOrdenDireccion("asc");
    }
  };

  if (cargando) return <div>Cargando...</div>;

  return (
    <div className="w-full min-w-0 p-3 sm:p-4">

      {/* BUSCADOR */}
      <div className="mb-4">
        <input
          type="text"
          placeholder="Buscar por nombre o identificación..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          className="w-full rounded-lg border p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* TARJETAS MÓVIL */}
      <div className="grid gap-3 md:hidden">
        {datosPagina.map((item, index) => (
          <article
            key={item.Identificacion || index}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <h3 className="font-semibold leading-5 text-slate-950">
              {item.nombre || 'Sin nombre'}
            </h3>
            <p className="mt-1 break-words text-xs text-slate-500">
              Identificación: {item.Identificacion || '-'}
            </p>
            <div className="mt-3 flex items-center justify-between border-t pt-3 text-sm">
              <span className="text-slate-500">Venta</span>
              <strong className="font-semibold text-slate-900">
                {formatCurrency(Number(item.venta || 0))}
              </strong>
            </div>
          </article>
        ))}
        {datosPagina.length === 0 && (
          <p className="rounded-xl border p-5 text-center text-sm text-slate-500">
            No hay registros.
          </p>
        )}
      </div>

      {/* TABLA ESCRITORIO */}
      <div className="hidden overflow-x-auto md:block">
        <table className="min-w-[680px] divide-y divide-gray-200 border border-gray-300 rounded-lg">
          <thead className="bg-gray-50">
            <tr className="bg-gray-100">

              <th
                className="cursor-pointer px-4 py-2"
                onClick={() => cambiarOrden("nombre")}
              >
                Nombre {ordenColumna === "nombre" ? (ordenDireccion === "asc" ? "▲" : "▼") : ""}
              </th>

              <th
                className="cursor-pointer px-4 py-2"
                onClick={() => cambiarOrden("Identificacion")}
              >
                Identificación {ordenColumna === "Identificacion" ? (ordenDireccion === "asc" ? "▲" : "▼") : ""}
              </th>

              <th
                className="cursor-pointer px-4 py-2"
                onClick={() => cambiarOrden("venta")}
              >
                Venta {ordenColumna === "venta" ? (ordenDireccion === "asc" ? "▲" : "▼") : ""}
              </th>

            </tr>
          </thead>

          <tbody className="bg-white divide-y divide-gray-200">
            {datosPagina.map((item, index) => (
              <tr key={index} className="hover:bg-gray-50">
                <td className="px-4 py-2">{item.nombre}</td>
                <td className="px-4 py-2">{item.Identificacion}</td>
                <td className="px-4 py-2">{formatCurrency(Number(item.venta || 0))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* PAGINACIÓN */}
      <div className="flex flex-col gap-3 mt-4 sm:flex-row sm:items-center sm:justify-between">
        <button
          disabled={paginaActual === 1}
          onClick={() => setPaginaActual(paginaActual - 1)}
          className="w-full rounded-lg bg-gray-200 px-4 py-2 disabled:opacity-50 sm:w-auto"
        >
          Anterior
        </button>

        <span className="px-2 py-1 text-center text-sm">
          Página {paginaActual} de {totalPaginas}
        </span>

        <button
          disabled={paginaActual === totalPaginas}
          onClick={() => setPaginaActual(paginaActual + 1)}
          className="w-full rounded-lg bg-gray-200 px-4 py-2 disabled:opacity-50 sm:w-auto"
        >
          Siguiente
        </button>
      </div>
    </div>
  );
};

export default TablaVentasProveedor;
