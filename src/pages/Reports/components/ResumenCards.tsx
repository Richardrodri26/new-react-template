import React, { useEffect, useState } from "react";
import { DollarSign, Calendar, ShoppingCart, Percent, Car } from "lucide-react";
import dayjs from "dayjs";
import "dayjs/locale/es";
import { formatCurrency } from "../table/marcasVenta";
import { useFindAllFacturaClienteQuery } from "@/domain/graphql";
import { useNavigate } from "react-router-dom";
interface ResumenCardsProps {
  ventasHoy?: number;
}
// API Base
const API_BASE_URL = `${import.meta.env.VITE_APP_GRAPH}fletes/ventasAgrupadasXmes`;

const ResumenCards:  React.FC<ResumenCardsProps> = ({ventasHoy = 0}) => {
  const navigate = useNavigate();
  const [precioDolar, setPrecioDolar] = useState<number | null>(null);
  const [totalVentas, setTotalVentas] = useState<number | null>(null);
  const [totalFlete, setTotalFlete] = useState<number | null>(null);
  const [utilidad, setUtilidad] = useState<number | null>(null);
  const [porcentajeUtilidad, setPorcentajeUtilidad] = useState<number | null>(
    null
  );
  const [fechaInicio, setFechaInicio] = useState(dayjs().startOf('month').format('YYYY-MM-DD'));
  const [fechaFin, setFechaFin] = useState(dayjs().endOf('month').format('YYYY-MM-DD'));
  // const {data, loading, refetch} = useFindAllFacturaClienteQuery({
  //   variables: {
  //     input: {
  //       tem_fecha_desde: fechaInicio,
  //       tem_fecha_hasta: fechaFin
  //     }
  //   }
  // })
  // Obtener datos de la API
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Precio del dólar desde una API externa (Ejemplo: mindicador.cl)
        const resDolar = await fetch(`https://www.datos.gov.co/resource/mcec-87by.json?vigenciahasta=${dayjs().format('YYYY-MM-DD')}`);
        const dataDolar = await resDolar.json();
        setPrecioDolar(dataDolar?.[0]?.valor || 0);
        const resFelete = await fetch(`${import.meta.env.VITE_APP_MICRO_GRAPH}ventas/obtener-flete-mes`);
        const dataFelete = await resFelete.json();
        const total = dataFelete.reduce((acc: any, flete: any) => acc + flete.valor, 0);
        // Datos desde la API de ventas
        const resVentas = await fetch(`${API_BASE_URL}`);
        const dataVentas = await resVentas.json();
        const mesActual = new Date().getMonth() + 1; // Mes actual (1-12)
        const mesData = dataVentas.find((mes: any) => parseInt(mes.numero_mes) === mesActual);

        setTotalVentas(mesData?.venta || 0);
        setUtilidad(mesData?.utilidad_porcentaje || 0)
        setTotalFlete(total);
        // const resUtilidad = await fetch(`${API_BASE_URL}/utilidad`);
        // const dataUtilidad = await resUtilidad.json();
        // setPorcentajeUtilidad(dataUtilidad.porcentaje);
      } catch (error) {
        console.error("Error obteniendo los datos", error);
      }
    };

    fetchData();
  }, []);
  // useEffect(() => {
  //   const interval = setInterval(async () => {
  //     const { data: newData } = await refetch();
  //     if (newData?.findAllFacturaCliente) {
  //       const newTotalVentas = newData.findAllFacturaCliente.reduce(
  //         (acc, factura) => acc + (Number(factura?.TEM_VENTA || 0)),
  //         0
  //       );
  //       if(newTotalVentas > (totalVentas || 0)){
  //         const resVentas = await fetch(`${API_BASE_URL}`);
  //         const dataVentas = await resVentas.json();
  //         const mesActual = new Date().getMonth() + 1; // Mes actual (1-12)
  //         const mesData = dataVentas.find((mes: any) => parseInt(mes.numero_mes) === mesActual);
  //         setUtilidad(mesData?.utilidad_porcentaje || 0)
  //         setTotalVentas(newTotalVentas);
  //       }
  //     }
  //   }, 60000); // Ejecuta cada minuto
  
  //   return () => clearInterval(interval); // Limpieza del intervalo
  // }, [refetch]);
  const onClickNav = () => {
    const fechaInicio = dayjs().startOf('date').format('YYYY-MM-DD');
    const fechaFin = dayjs().endOf('date').format('YYYY-MM-DD');
    navigate(`/dashboard/fletes?fechaInicio=${fechaInicio}&fechaFin=${fechaFin}`);
  }
  return (
    <div className="grid w-full grid-cols-1 gap-3 p-3 sm:grid-cols-2 md:grid-cols-3 md:gap-4 md:p-6">
      {/* Card 1: Precio del Dólar */}
      <div className="flex items-center rounded-2xl border border-slate-100 bg-white p-4 shadow-sm transition hover:shadow-md">
        <DollarSign className="mr-3 h-9 w-9 shrink-0 rounded-xl bg-blue-50 p-2 text-blue-500 md:mr-4 md:h-10 md:w-10" />
        <div className="min-w-0">
          <h3 className="text-xs font-medium text-gray-600 md:text-sm">Precio del Dólar</h3>
          <p className="mt-1 break-words text-lg font-bold md:text-xl">{precioDolar ? `$${precioDolar}` : "Cargando..."}</p>
        </div>
      </div>

      {/* Card 2: Fecha Actual */}
      <div className="flex items-center rounded-2xl border border-slate-100 bg-white p-4 shadow-sm transition hover:shadow-md">
        <Calendar className="mr-3 h-9 w-9 shrink-0 rounded-xl bg-green-50 p-2 text-green-500 md:mr-4 md:h-10 md:w-10" />
        <div className="min-w-0">
          <h3 className="text-xs font-medium text-gray-600 md:text-sm">Fecha de Hoy</h3>
          <p className="mt-1 break-words text-base font-bold md:text-xl">{dayjs().locale("es").format("dddd, D [de] MMMM YYYY")}</p>
        </div>
      </div>
      <button
        type="button"
        className="flex w-full items-center rounded-2xl border border-slate-100 bg-white p-4 text-left shadow-sm transition hover:shadow-md cursor-pointer"
        onClick={onClickNav}
      >
        <ShoppingCart className="mr-3 h-9 w-9 shrink-0 rounded-xl bg-yellow-50 p-2 text-yellow-500 md:mr-4 md:h-10 md:w-10" />
        <div className="min-w-0">
          <h3 className="text-xs font-medium text-gray-600 md:text-sm">Ventas de hoy</h3>
          <p className="mt-1 break-words text-lg font-bold md:text-xl">{formatCurrency(+ventasHoy)}</p>
        </div>
      </button>
      {/* Card 3: Total Ventas del Mes */}
      <div className="flex items-center rounded-2xl border border-slate-100 bg-white p-4 shadow-sm transition hover:shadow-md">
        <ShoppingCart className="mr-3 h-9 w-9 shrink-0 rounded-xl bg-yellow-50 p-2 text-yellow-500 md:mr-4 md:h-10 md:w-10" />
        <div className="min-w-0">
          <h3 className="text-xs font-medium text-gray-600 md:text-sm">Ventas del Mes</h3>
          <p className="mt-1 break-words text-lg font-bold md:text-xl">{totalVentas ? `${formatCurrency(+totalVentas)}` : "Cargando..."}</p>
        </div>
      </div>
      <div className="flex items-center rounded-2xl border border-slate-100 bg-white p-4 shadow-sm transition hover:shadow-md">
        <Car className="mr-3 h-9 w-9 shrink-0 rounded-xl bg-yellow-50 p-2 text-yellow-500 md:mr-4 md:h-10 md:w-10" />
        <div className="min-w-0">
          <h3 className="text-xs font-medium text-gray-600 md:text-sm">Total Envio</h3>
          <p className="mt-1 break-words text-lg font-bold md:text-xl">{totalFlete ? `${formatCurrency(Number(totalFlete ?? 0))}` : "Cargando..."}</p>
        </div>
      </div>
      {/* Card 4: Porcentaje de Utilidad */}
      <div className="flex items-center rounded-2xl border border-slate-100 bg-white p-4 shadow-sm transition hover:shadow-md">
        <Percent className="mr-3 h-9 w-9 shrink-0 rounded-xl bg-red-50 p-2 text-red-500 md:mr-4 md:h-10 md:w-10" />
        <div className="min-w-0">
          <h3 className="text-xs font-medium text-gray-600 md:text-sm">Utilidad del Mes</h3>
          <p className="mt-1 break-words text-lg font-bold md:text-xl">{`${utilidad}%`}</p>
        </div>
      </div>
    </div>
  );
};

export default ResumenCards;
