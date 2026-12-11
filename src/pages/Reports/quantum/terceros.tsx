import axios from "axios";
import { useEffect, useState } from "react";
import {
    Users,
    Search,
    RefreshCw,
    CircleDollarSign,
} from "lucide-react";
import { formatCurrency } from "../table/marcasVenta";

interface ContractReport {
    id: string;
    nombre: string;
    nit: string;
    telefono: string;
    correo: string;
    especialidad: string;
    contratosCount: number;
    contratadoTotal: number;
    pagadoTotal: number;
    deudaTotal: number;
}

const ContractsReportsPage = () => {
    const [loading, setLoading] = useState(false);
    const [contracts, setContracts] = useState<ContractReport[]>([]);
    const [search, setSearch] = useState("");
    const [error, setError] = useState("");

    const fetchContracts = async () => {
        setLoading(true);
        setError("");

        try {
            const response = await axios.get<ContractReport[]>(
                "https://intranet.cytech.net.co:8081/api/contract-public/findall"
            );

            setContracts(response.data);
        } catch (error) {
            console.error("Error fetching contracts:", error);
            setError("No fue posible cargar los contratistas.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchContracts();
    }, []);

    const filteredContracts = contracts.filter((contract) => {
        const term = search.toLowerCase().trim();

        return (
            contract.nombre?.toLowerCase().includes(term) ||
            contract.nit?.toLowerCase().includes(term) ||
            contract.correo?.toLowerCase().includes(term) ||
            contract.especialidad?.toLowerCase().includes(term)
        );
    });

    const totalContratado = filteredContracts.reduce(
        (sum, item) => sum + Number(item.contratadoTotal || 0),
        0
    );

    const totalPagado = filteredContracts.reduce(
        (sum, item) => sum + Number(item.pagadoTotal || 0),
        0
    );

    const totalDeuda = filteredContracts.reduce(
        (sum, item) => sum + Number(item.deudaTotal || 0),
        0
    );

    const totalContratos = filteredContracts.reduce(
        (sum, item) => sum + Number(item.contratosCount || 0),
        0
    );

    return (
        <div className="w-full min-w-0 p-3 bg-white shadow-md rounded-lg sm:p-4">
            <div className="flex flex-col md:flex-row md:items-center
                md:justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">
                        Reporte de contratistas
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Consulta de contratos, pagos y saldos pendientes.
                    </p>
                </div>

                <button
                    onClick={fetchContracts}
                    disabled={loading}
                    className="flex items-center justify-center gap-2
                        px-4 py-2 rounded-md bg-blue-600 text-white
                        hover:bg-blue-700 disabled:opacity-50"
                >
                    <RefreshCw
                        size={18}
                        className={loading ? "animate-spin" : ""}
                    />
                    Actualizar
                </button>
            </div>

            {/* Indicadores */}
            <div className="grid grid-cols-1 sm:grid-cols-2
                xl:grid-cols-4 gap-4 mb-6">

                <div className="border rounded-lg p-4">
                    <div className="flex items-center gap-2 text-gray-500 mb-2">
                        <Users size={20} />
                        <span className="text-sm">Contratistas</span>
                    </div>
                    <p className="text-2xl font-bold text-gray-800">
                        {filteredContracts.length}
                    </p>
                </div>

                <div className="border rounded-lg p-4">
                    <div className="flex items-center gap-2 text-gray-500 mb-2">
                        <CircleDollarSign size={20} />
                        <span className="text-sm">Total contratado</span>
                    </div>
                    <p className="text-xl font-bold text-gray-800">
                        {formatCurrency(totalContratado)}
                    </p>
                </div>

                <div className="border rounded-lg p-4">
                    <div className="flex items-center gap-2 text-gray-500 mb-2">
                        <CircleDollarSign size={20} />
                        <span className="text-sm">Total pagado</span>
                    </div>
                    <p className="text-xl font-bold text-green-700">
                        {formatCurrency(totalPagado)}
                    </p>
                </div>

                <div className="border rounded-lg p-4">
                    <div className="flex items-center gap-2 text-gray-500 mb-2">
                        <CircleDollarSign size={20} />
                        <span className="text-sm">Deuda pendiente</span>
                    </div>
                    <p className="text-xl font-bold text-red-600">
                        {formatCurrency(totalDeuda)}
                    </p>
                </div>
            </div>

            {/* Buscador */}
            <div className="flex flex-col sm:flex-row gap-3 mb-5">
                <div className="relative flex-1">
                    <Search
                        size={18}
                        className="absolute left-3 top-1/2
                            -translate-y-1/2 text-gray-400"
                    />
                    <input
                        type="text"
                        placeholder="Buscar por nombre, NIT, correo o especialidad..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full border rounded-md pl-10 pr-3 py-2
                            focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>
            </div>

            {error && (
                <div className="p-4 mb-4 rounded-md bg-red-50 text-red-700">
                    {error}
                    <button
                        onClick={fetchContracts}
                        className="ml-2 underline font-medium"
                    >
                        Reintentar
                    </button>
                </div>
            )}

            {/* Tabla */}
            <div className="overflow-x-auto">
                <table className="min-w-[1100px] divide-y divide-gray-200
                    border border-gray-300">
                    <thead className="bg-gray-50">
                        <tr>
                            {[
                                "Contratista",
                                "NIT",
                                "Teléfono",
                                "Especialidad",
                                "Contratos",
                                "Total contratado",
                                "Total pagado",
                                "Deuda",
                            ].map((title) => (
                                <th
                                    key={title}
                                    className="px-4 py-3 text-left text-xs
                                        font-semibold text-gray-500
                                        uppercase tracking-wider whitespace-nowrap"
                                >
                                    {title}
                                </th>
                            ))}
                        </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-200 bg-white">
                        {loading ? (
                            <tr>
                                <td
                                    colSpan={8}
                                    className="px-4 py-8 text-center text-gray-500"
                                >
                                    Cargando contratistas...
                                </td>
                            </tr>
                        ) : filteredContracts.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={8}
                                    className="px-4 py-8 text-center text-gray-500"
                                >
                                    No se encontraron contratistas.
                                </td>
                            </tr>
                        ) : (
                            filteredContracts.map((contract) => (
                                <tr
                                    key={contract.id}
                                    className="hover:bg-gray-50"
                                >
                                    <td className="px-4 py-4 whitespace-nowrap">
                                        <div className="font-medium text-gray-900">
                                            {contract.nombre}
                                        </div>
                                        <div className="text-sm text-gray-500">
                                            {contract.correo}
                                        </div>
                                    </td>

                                    <td className="px-4 py-4 whitespace-nowrap">
                                        {contract.nit}
                                    </td>

                                    <td className="px-4 py-4 whitespace-nowrap">
                                        {contract.telefono}
                                    </td>

                                    <td className="px-4 py-4 whitespace-nowrap">
                                        {contract.especialidad || "-"}
                                    </td>

                                    <td className="px-4 py-4 text-center">
                                        {contract.contratosCount}
                                    </td>

                                    <td className="px-4 py-4 whitespace-nowrap">
                                        {formatCurrency(contract.contratadoTotal)}
                                    </td>

                                    <td className="px-4 py-4 whitespace-nowrap
                                        text-green-700">
                                        {formatCurrency(contract.pagadoTotal)}
                                    </td>

                                    <td className="px-4 py-4 whitespace-nowrap
                                        font-semibold text-red-600">
                                        {formatCurrency(contract.deudaTotal)}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>

                    {!loading && filteredContracts.length > 0 && (
                        <tfoot className="bg-gray-100 font-bold">
                            <tr>
                                <td
                                    colSpan={4}
                                    className="px-4 py-4 text-left"
                                >
                                    Total
                                </td>
                                <td className="px-4 py-4 text-center">
                                    {totalContratos}
                                </td>
                                <td className="px-4 py-4 whitespace-nowrap">
                                    {formatCurrency(totalContratado)}
                                </td>
                                <td className="px-4 py-4 whitespace-nowrap
                                    text-green-700">
                                    {formatCurrency(totalPagado)}
                                </td>
                                <td className="px-4 py-4 whitespace-nowrap
                                    text-red-600">
                                    {formatCurrency(totalDeuda)}
                                </td>
                            </tr>
                        </tfoot>
                    )}
                </table>
            </div>
        </div>
    );
};

export default ContractsReportsPage;