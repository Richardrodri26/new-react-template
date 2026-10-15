import axios from "axios";
import dayjs from "dayjs";
import { Calendar } from "lucide-react";
import { useEffect, useState } from "react";
import { ResponseQuantum } from "./type";
import { formatCurrency } from "../table/marcasVenta";
import ContractsReportsPage from "./terceros";

const QuantumsReportsPage = () => {
    const [loadingTable, setLoading] = useState(false); // Estado de carga
    const [fechaInicio, setFechaInicio] = useState(dayjs().startOf("month").format("YYYY-MM-DD"));
    const [fechaFin, setFechaFin] = useState(dayjs().endOf("month").format("YYYY-MM-DD"));
    const [comissionResults, setCommissionResults] = useState<ResponseQuantum[]>([]);
    const fetchComisiones = async () => {
        setLoading(true);
        try {
            const response = await axios.get(`https://intranet.cytech.net.co:8081/api/projects-public/comisiones-by-project?startDate=${fechaInicio}&endDate=${fechaFin}`);
            setCommissionResults(response.data);
        } catch (error) {
            console.error("Error fetching comisiones:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchComisiones();
    }, [fechaInicio, fechaFin]);  // Dependencias ajustadas a fechas
    const totalCostoSinIva = comissionResults.reduce((sum, data) => sum + Number(data.totalCostoSinIva), 0);
    const totalVentaSinIva = comissionResults.reduce((sum, data) => sum + Number(data.totalVentaSinIva), 0);
    const totalUtilidadSinIva = comissionResults.reduce((sum, data) => sum + Number(data.totalUtilidadSinIva), 0);
    return (
        <div className="p-4 bg-white shadow-md rounded-lg">
            {/* Filtros por fecha */}
            <div className="flex gap-4 mb-6">
                <div className="flex flex-col">
                    <label className="font-semibold text-gray-700" htmlFor="fechaInicio">Fecha Inicio</label>
                    <div className="flex items-center gap-2">
                        <Calendar size={24} />
                        <input
                            type="date"
                            id="fechaInicio"
                            value={fechaInicio}
                            onChange={(e) => setFechaInicio(e.target.value)}
                            className="border rounded-md p-2"
                        />
                    </div>
                </div>

                <div className="flex flex-col">
                    <label className="font-semibold text-gray-700" htmlFor="fechaFin">Fecha Fin</label>
                    <div className="flex items-center gap-2">
                        <Calendar size={24} />
                        <input
                            type="date"
                            id="fechaFin"
                            value={fechaFin}
                            onChange={(e) => setFechaFin(e.target.value)}
                            className="border rounded-md p-2"
                        />
                    </div>
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 border border-gray-300 rounded-lg">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="x-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nombre del proyecto</th>
                            <th className="x-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha de facturación</th>
                            <th className="x-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Costo</th>
                            <th className="x-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Venta</th>
                            <th className="x-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Utilidad</th>
                            <th className="x-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Comisión</th>
                        </tr>
                    </thead>
                    {loadingTable && (
                        <div className="animate-pulse space-y-4 p-5">
                            <tr className="text-left">
                                {[...Array(5)].map((_, i) => (
                                    <div key={i} className="h-10 bg-gray-200 rounded"></div>
                                ))}
                            </tr>
                        </div>
                    )}
                    {comissionResults.map((data, index) => {
                        return (
                            <tbody key={index}>
                                <tr className="text-left">
                                    <td className="px-6 py-4 whitespace-nowrap">{data.nombre}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">{data.fechaFacturadoQuantum}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">{formatCurrency(data.totalCostoSinIva)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">{formatCurrency(data.totalVentaSinIva)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">{formatCurrency(data.totalUtilidadSinIva)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        {formatCurrency(data.totalUtilidadSinIva * 0.07)}
                                    </td>
                                </tr>
                            </tbody>
                        );
                    })}
                    <tbody> 
                        <tr className="text-left">
                            <td className="px-6 py-4 whitespace-nowrap">Total</td>
                            <td className="px-6 py-4 whitespace-nowrap"></td>
                            <td className="px-6 py-4 whitespace-nowrap">{formatCurrency(totalCostoSinIva)}</td>
                            <td className="px-6 py-4 whitespace-nowrap">{formatCurrency(totalVentaSinIva)}</td>
                            <td className="px-6 py-4 whitespace-nowrap">{formatCurrency(totalUtilidadSinIva)}</td>
                            <td className="px-6 py-4 whitespace-nowrap">
                                {formatCurrency(totalUtilidadSinIva * 0.07)}
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <ContractsReportsPage />
        </div>
    );
}

export default QuantumsReportsPage