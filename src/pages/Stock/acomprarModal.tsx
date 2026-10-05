import React, { useEffect, useState, useMemo } from "react";
import Modal from "react-modal";
import axios from "axios";
import { Button } from "@/components/ui/button";
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";

// Configura el root para accesibilidad
Modal.setAppElement("#root");

type Referencia = {
  id: string;
  referencia: string;
  nombreReferencia: string;
  clase: string;
  nombreClase: string;
  cantidadActual: number;
  stcMin: number;
  stcMax: number;
  a_comprar: number;
};

interface ReferenciaModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ITEMS_PER_PAGE = 10;

const AcomprarModal: React.FC<ReferenciaModalProps> = ({ isOpen, onClose }) => {
  const [data, setData] = useState<Referencia[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig, setSortConfig] = useState<{
    key: keyof Referencia;
    direction: "asc" | "desc";
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      fetchData();
    }
  }, [isOpen]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const url = `${import.meta.env.VITE_APP_GRAPH}ventas/stock_a_comprar`;
      const response = await axios.get<Referencia[]>(url);
      setData(response.data);
    } catch (error) {
      console.error("Error fetching data:", error);
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredData = useMemo(() => {
    return data.filter(
      (item) =>
        item.referencia.toLowerCase().includes(search.toLowerCase()) ||
        item.nombreReferencia.toLowerCase().includes(search.toLowerCase())
    );
  }, [search, data]);

  const sortedData = useMemo(() => {
    const sorted = [...filteredData];
    if (sortConfig !== null) {
      const { key, direction } = sortConfig;
      sorted.sort((a, b) => {
        const aValue = a[key];
        const bValue = b[key];

        if (typeof aValue === "string" && typeof bValue === "string") {
          return direction === "asc"
            ? aValue.localeCompare(bValue)
            : bValue.localeCompare(aValue);
        }

        if (typeof aValue === "number" && typeof bValue === "number") {
          return direction === "asc" ? aValue - bValue : bValue - aValue;
        }

        return 0;
      });
    }
    return sorted;
  }, [filteredData, sortConfig]);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return sortedData.slice(start, start + ITEMS_PER_PAGE);
  }, [sortedData, currentPage]);

  const totalPages = Math.ceil(filteredData.length / ITEMS_PER_PAGE);

  const handlePageChange = (dir: "prev" | "next") => {
    if (dir === "prev" && currentPage > 1) setCurrentPage((p) => p - 1);
    if (dir === "next" && currentPage < totalPages) setCurrentPage((p) => p + 1);
  };

  const handleSort = (key: keyof Referencia) => {
    setSortConfig((prev) => {
      if (prev?.key === key) {
        return {
          key,
          direction: prev.direction === "asc" ? "desc" : "asc",
        };
      }
      return { key, direction: "asc" };
    });
  };

  const getSortIcon = (key: keyof Referencia) => {
    if (sortConfig?.key !== key) return <ArrowUpDown size={16} className="inline ml-1" />;
    return sortConfig.direction === "asc" ? (
      <ArrowUp size={16} className="inline ml-1" />
    ) : (
      <ArrowDown size={16} className="inline ml-1" />
    );
  };

  const handleClose = () => {
    setSearch("");
    setCurrentPage(1);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onRequestClose={handleClose}
      contentLabel="Referencias a Comprar"
      // className="max-w-7xl w-full mx-auto mt-20 bg-white rounded shadow-lg p-6 outline-none"
      overlayClassName="fixed inset-0 bg-black bg-opacity-50 flex items-start justify-center z-50"
    >
      <h2 className="text-2xl font-bold mb-4">Referencias a Comprar</h2>

      {loading ? (
        <p className="text-center text-gray-500">Cargando...</p>
      ) : (
        <>
          <input
            type="text"
            placeholder="Buscar referencia o nombre..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full mb-4 p-2 border border-gray-300 rounded"
          />

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-100">
                <tr>
                  <th
                    className="px-4 py-2 text-left font-semibold cursor-pointer select-none"
                    onClick={() => handleSort("referencia")}
                  >
                    Referencia {getSortIcon("referencia")}
                  </th>
                  <th
                    className="px-4 py-2 text-left font-semibold cursor-pointer select-none"
                    onClick={() => handleSort("nombreReferencia")}
                  >
                    Nombre {getSortIcon("nombreReferencia")}
                  </th>
                  <th className="px-4 py-2 text-left font-semibold">Clase</th>
                  <th
                    className="px-4 py-2 text-left font-semibold cursor-pointer select-none"
                    onClick={() => handleSort("cantidadActual")}
                  >
                    Cantidad {getSortIcon("cantidadActual")}
                  </th>
                  <th
                    className="px-4 py-2 text-left font-semibold cursor-pointer select-none"
                    onClick={() => handleSort("stcMin")}
                  >
                    Stock Min {getSortIcon("stcMin")}
                  </th>
                  <th
                    className="px-4 py-2 text-left font-semibold cursor-pointer select-none"
                    onClick={() => handleSort("stcMax")}
                  >
                    Stock Max {getSortIcon("stcMax")}
                  </th>
                  <th
                    className="px-4 py-2 text-left font-semibold text-red-600 cursor-pointer select-none"
                    onClick={() => handleSort("a_comprar")}
                  >
                    A Comprar {getSortIcon("a_comprar")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {paginatedData.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center text-gray-500 py-4">
                      No se encontraron resultados.
                    </td>
                  </tr>
                ) : (
                  paginatedData.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50 transition">
                      <td className="px-4 py-2">{item.referencia}</td>
                      <td className="px-4 py-2">{item.nombreReferencia}</td>
                      <td className="px-4 py-2">{item.nombreClase}</td>
                      <td className="px-4 py-2">{item.cantidadActual}</td>
                      <td className="px-4 py-2">{item.stcMin}</td>
                      <td className="px-4 py-2">{item.stcMax}</td>
                      <td className="px-4 py-2 font-semibold text-red-600">{item.a_comprar}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex justify-between items-center mt-4">
            <p className="text-sm text-gray-600">
              Página {currentPage} de {totalPages}
            </p>
            <div className="space-x-2">
              <Button
                onClick={() => handlePageChange("prev")}
                disabled={currentPage === 1}
                variant="secondary"
              >
                Anterior
              </Button>
              <Button
                onClick={() => handlePageChange("next")}
                disabled={currentPage === totalPages}
                variant="secondary"
              >
                Siguiente
              </Button>
            </div>
          </div>
        </>
      )}

      <div className="mt-6 text-right">
        <Button onClick={handleClose} variant="default">
          Cerrar
        </Button>
      </div>
    </Modal>
  );
};

export default AcomprarModal;
