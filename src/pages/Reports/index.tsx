import React, { useEffect, useState } from 'react';
import axios from 'axios';
import dayjs from 'dayjs';
import 'dayjs/locale/es';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ReportsHeader } from './Elements';
import { GridPendingVisit } from './table/PendingTable';
import { useFindUtilidadRealQuery } from '@/domain/graphql';
import PresupuestoTable from './table/presupuesto';
import VentasTable from './table/marcasVenta';
import {
  ArrowLeft,
  BarChart,
  BarChart2,
  Brain,
  ChevronRight,
  Hexagon,
  LayoutGrid,
  Map,
  PersonStandingIcon,
  ShoppingCart,
  Sparkles,
  Users,
} from 'lucide-react';
import VentasCharts from './statistic';
import ResumenCards from './components/ResumenCards';
import EstadisticasVentas from './statistic/zona-vendedor';
import TablaIVA from './table/ivaIdeaBimestre';
import FacturasTable from './table/comisionTotal';
import Contabilidad from '../excel';
import TaskTableWorker from './table/taskTable';
import { ViTrabajador } from './VITRABAJADOR';
import { AsideMenuMobile } from '@/components';
import { BotonDescargarExcel } from '@/components/Form/ButtonDescargarExcel';
import TablaVentasProveedor from './table/TablaVentasProvedor';
import QuantumsReportsPage from './quantum';

const useIsMobile = (query = '(max-width: 767px)') => {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia(query);
    const updateMatches = () => setMatches(mediaQuery.matches);

    updateMatches();
    mediaQuery.addEventListener('change', updateMatches);
    return () => mediaQuery.removeEventListener('change', updateMatches);
  }, [query]);

  return matches;
};

const ReportsPage: React.FC = () => {
  const [visitData, setVisitData] = useState([]);
  const [commentData, setCommentData] = useState([]);
  const [selectedVisitMonth, setSelectedVisitMonth] = useState(`${dayjs().format('MM')}`);
  const [selectedCommentMonth, setSelectedCommentMonth] = useState(`${dayjs().format('MM')}`);
  const [utilidad, setUtilidad] = useState(0)
  const [activeTab, setActiveTab] = useState("progress");
  const [mobileScreen, setMobileScreen] = useState<'menu' | 'section'>('menu');
  const isMobile = useIsMobile();
  const months = [
    { value: '01', label: 'Enero' },
    { value: '02', label: 'Febrero' },
    { value: '03', label: 'Marzo' },
    { value: '04', label: 'Abril' },
    { value: '05', label: 'Mayo' },
    { value: '06', label: 'Junio' },
    { value: '07', label: 'Julio' },
    { value: '08', label: 'Agosto' },
    { value: '09', label: 'Septiembre' },
    { value: '10', label: 'Octubre' },
    { value: '11', label: 'Noviembre' },
    { value: '12', label: 'Diciembre' },
  ];

  const fetchVisitData = async (startDate: string, endDate: string) => {
    try {
      const url = `https://intranet.cytech.net.co:3002/visit/countStatusVisitByDate/${startDate}/${endDate}`;
      const response = await axios.get(url);
      setVisitData(response.data);
    } catch (error) {
      console.error('Error fetching visit data:', error);
    }
  };

  const fetchCommentData = async (startDate: string, endDate: string) => {
    try {
      const url = `https://intranet.cytech.net.co:3002/visit/countStatusVisitComentStatic/${startDate}/${endDate}`;
      const response = await axios.get(url);
      setCommentData(response.data);
    } catch (error) {
      console.error('Error fetching comment data:', error);
    }
  };

  const handleVisitMonthChange = (month: string) => {
    setSelectedVisitMonth(month);
    const year = dayjs().year()
    const startDate = `${year}-${month}-01`;
    const lastDayOfMonth = dayjs(`${year}-${month}-01`).endOf('month').format('DD');
    const endDate = `${year}-${month}-${lastDayOfMonth}`;
    fetchVisitData(startDate, endDate);
  };

  const handleCommentMonthChange = (month: string) => {
    setSelectedCommentMonth(month);
    const year = dayjs().year()
    const startDate = `${year}-${month}-01`;
    const lastDayOfMonth = dayjs(`${year}-${month}-01`).endOf('month').format('DD');
    const endDate = `${year}-${month}-${lastDayOfMonth}`;
    fetchCommentData(startDate, endDate);
  };

  useEffect(() => {
    const year = dayjs().year()
    // Load data for initial months (if needed)
    if (selectedVisitMonth) {
      const startDate = `${year}-${selectedVisitMonth}-01`;
      const lastDayOfMonth = dayjs(`${year}-${selectedVisitMonth}-01`).endOf('month').format('DD');
      const endDate = `${year}-${selectedVisitMonth}-${lastDayOfMonth}`;
      fetchVisitData(startDate, endDate);
    }
    if (selectedCommentMonth) {
      const startDate = `${year}-${selectedCommentMonth}-01`;
      const lastDayOfMonth = dayjs(`${year}-${selectedCommentMonth}-01`).endOf('month').format('DD');
      const endDate = `${year}-${selectedCommentMonth}-${lastDayOfMonth}`;
      fetchCommentData(startDate, endDate);
    }
  }, [selectedVisitMonth, selectedCommentMonth]);
  const SellerTabas = () => {
    return (
      <>
        <div className="bg-white overflow-hidden shadow rounded-lg mb-6">
          <div className="px-4 py-5 sm:p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Reporte de Visitas</h2>
            <div className="flex items-center mb-5">
              <Select value={selectedVisitMonth} onValueChange={handleVisitMonthChange}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Mes del año" />
                </SelectTrigger>
                <SelectContent>
                  {months.map((item) => (
                    <SelectItem key={item.value} value={item.value} defaultChecked={dayjs().format('MM') == item.value ? true : false}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
              <div className="overflow-x-auto">
                <table className="min-w-[900px] divide-y divide-gray-200 border border-gray-300 rounded-lg">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-2 md:px-6 md:py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nombre</th>
                      <th className="px-3 py-2 md:px-6 md:py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Programadas</th>
                      <th className="px-3 py-2 md:px-6 md:py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Realizadas</th>
                      <th className="px-3 py-2 md:px-6 md:py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Canceladas</th>
                      <th className="px-3 py-2 md:px-6 md:py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Confirmadas</th>
                      <th className="px-3 py-2 md:px-6 md:py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Minimo de Visitas</th>
                      <th className="px-3 py-2 md:px-6 md:py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Porcentaje Visitas</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {visitData?.map((item, index) => (
                      <tr key={index} className="hover:bg-gray-50">
                        <td className="px-3 py-3 md:px-6 md:py-4 whitespace-nowrap">{item["name"]}</td>
                        <td className="px-3 py-3 md:px-6 md:py-4 whitespace-nowrap">{item["totalProgramadas"]}</td>
                        <td className="px-3 py-3 md:px-6 md:py-4 whitespace-nowrap">{item["totalRealizadas"]}</td>
                        <td className="px-3 py-3 md:px-6 md:py-4 whitespace-nowrap">{item["totalCancelada"]}</td>
                        <td className="px-3 py-3 md:px-6 md:py-4 whitespace-nowrap">{item["totalConfirmada"]}</td>
                        <td className="px-3 py-3 md:px-6 md:py-4 whitespace-nowrap">{item["minimiVisit"]}</td>
                        <td className="px-3 py-3 md:px-6 md:py-4 whitespace-nowrap">
                          <div className="w-full h-4 bg-gray-200 rounded-md">
                            <div
                              className={`h-full ${calculatePercentageColor(
                                (item["totalRealizadas"] / item["minimiVisit"]) * 100
                              )} rounded-md`}
                              style={{ width: `${(item["totalRealizadas"] / item["minimiVisit"]) * 100}%` }}
                            ></div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
          </div>
        </div>
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Reporte de tareas</h2>
            <div className="flex items-center mb-5">
              <Select value={selectedCommentMonth} onValueChange={handleCommentMonthChange}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Mes del año" />
                </SelectTrigger>
                <SelectContent>
                  {months.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
              <div className="overflow-x-auto">
                <table className="min-w-[760px] divide-y divide-gray-200 border border-gray-300 rounded-lg">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-2 md:px-6 md:py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nombre</th>
                      <th className="px-3 py-2 md:px-6 md:py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Tareas</th>
                      <th className="px-3 py-2 md:px-6 md:py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Realizadas</th>
                      <th className="px-3 py-2 md:px-6 md:py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Pendientes</th>
                      <th className="px-3 py-2 md:px-6 md:py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Canceladas</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {commentData?.map((item, index) => (
                      <tr key={index} className="hover:bg-gray-50">
                        <td className="px-3 py-3 md:px-6 md:py-4 whitespace-nowrap">{item["name"]}</td>
                        <td className="px-3 py-3 md:px-6 md:py-4 whitespace-nowrap">{item["totalComentarios"]}</td>
                        <td className="px-3 py-3 md:px-6 md:py-4 whitespace-nowrap">{item["totalRealizadas"]}</td>
                        <td className="px-3 py-3 md:px-6 md:py-4 whitespace-nowrap">{item["totalPendientes"]}</td>
                        <td className="px-3 py-3 md:px-6 md:py-4 whitespace-nowrap">{item["totalCancelada"]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
          </div>
        </div>
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Visitas sin responder</h2>
            <GridPendingVisit></GridPendingVisit>
          </div>
        </div>
        <TaskTableWorker />
      </>
    )
  }
  const AnaliticaTabs = ({ventasDiariasMes}: {ventasDiariasMes: any[]}) => {
    return (
      <>
       <VentasCharts ventasDiariasMes={ventasDiariasMes}/>
      </>
    )
  }
  const VentasXmarcasTabs = () => {
    return (
      <div className="bg-white overflow-x-auto shadow rounded-lg">
        <div className="w-full min-w-0 px-3 py-5 sm:p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Ventas por Marca</h2>
          <VentasTable />
        </div>
        <div className="w-full min-w-0 border-t px-3 py-5 sm:p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Ventas por Proveedor</h2>
          <TablaVentasProveedor />
        </div>
      </div>
    )
  }
  const IvaIdealBiMestre = () => {
    return (
      <>
        <TablaIVA/>
        <Contabilidad />
      </>
    )
  }
  const renderActiveContent = (): React.ReactNode => (
    <>
      {activeTab === "progress" && <FacturasTable />}
      {activeTab === "quantums" && <QuantumsReportsPage />}
      {activeTab === "seller" && <SellerTabas />}
      {activeTab === "brands" && <VentasXmarcasTabs/>}
      {activeTab === "statisc" && <AnaliticaTabs ventasDiariasMes={ventasDiariasMes} />}
      {activeTab === "zona" && <EstadisticasVentas/>}
      {activeTab === "iva" && <IvaIdealBiMestre/>}
      {activeTab === "viTrabajador" && <ViTrabajador/>}
    </>
  );

  const tabs = [
    {
      id: "progress",
      label: "Progresos Ventas",
      icon: BarChart,
      description: "Facturas, comisiones y rentabilidad",
      accent: "bg-blue-50 text-blue-600",
    },
    {
      id: "quantums",
      label: "Quantums",
      icon: Hexagon,
      description: "Indicadores y métricas especiales",
      accent: "bg-violet-50 text-violet-600",
    },
    {
      id: "seller",
      label: "Seller",
      icon: Users,
      description: "Visitas, tareas y pendientes por vendedor",
      accent: "bg-emerald-50 text-emerald-600",
    },
    {
      id: "brands",
      label: "Ventas por Marcas",
      icon: ShoppingCart,
      description: "Marcas, proveedores y ventas",
      accent: "bg-amber-50 text-amber-600",
    },
    {
      id: "statisc",
      label: "Estadistica",
      icon: BarChart2,
      description: "Evolución diaria y comportamiento de ventas",
      accent: "bg-cyan-50 text-cyan-600",
    },
    {
      id: "zona",
      label: "Zona",
      icon: Map,
      description: "Rendimiento por zona y vendedor",
      accent: "bg-rose-50 text-rose-600",
    },
    {
      id: "iva",
      label: "BI.",
      icon: Brain,
      description: "BI, IVA, contabilidad y reportes avanzados",
      accent: "bg-indigo-50 text-indigo-600",
    },
    {
      id: "viTrabajador",
      label: "BI TRABAJADOR.",
      icon: PersonStandingIcon,
      description: "Análisis individual y cotizaciones del trabajador",
      accent: "bg-slate-100 text-slate-700",
    },
  ];

  const activeTabConfig = tabs.find((tab) => tab.id === activeTab);
  const ActiveIcon = activeTabConfig?.icon ?? LayoutGrid;

  const openMobileTab = (id: string) => {
    setActiveTab(id);
    setMobileScreen('section');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeMobileTab = () => {
    setMobileScreen('menu');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const [ventasHoy, setVentasHoy] = useState(0);
  const [ventasDiariasMes, setVentasDiariasMes] = useState<any[]>([]);
  const ventasHoyQuery = async () => {
    const mesActual = new Date().getMonth() + 1; // Mes actual (1-12)
    const diaActual = new Date().getDate(); // Dia actual (1-31)
    const url = `${import.meta.env.VITE_APP_GRAPH}ventas/obtenerVentasDiariasGeneral/${mesActual}`;
    const response = await axios.get(url);
    setVentasHoy(response.data.find((item: any) => item.dia == diaActual)?.venta);
    setVentasDiariasMes(response.data);
  }
  useEffect(() => {
    ventasHoyQuery();
  }, []);

  if (isMobile) {
    return (
      <div className="reports-app min-h-screen w-full max-w-full bg-[#f4f6fb] text-slate-900">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-slate-200/80 bg-white/90 px-3 shadow-sm backdrop-blur-xl">
          {mobileScreen === 'section' ? (
            <button
              type="button"
              onClick={closeMobileTab}
              aria-label="Volver al menú de reportes"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition active:scale-95"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          ) : (
            <AsideMenuMobile />
          )}

          <div className="min-w-0 flex-1">
            <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-blue-600">
              Reportes
            </p>
            <h1 className="truncate text-sm font-semibold text-slate-950">
              {mobileScreen === 'section' ? activeTabConfig?.label ?? 'Reporte' : 'Dashboard'}
            </h1>
          </div>

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-[11px] font-bold text-white shadow-sm">
            <ActiveIcon className="h-4 w-4" />
          </div>
        </header>

        {mobileScreen === 'menu' ? (
          <main className="mx-auto w-full max-w-[560px] px-4 pb-10 pt-4">
            <section className="relative mb-5 overflow-hidden rounded-[28px] bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 p-5 text-white shadow-[0_18px_45px_-24px_rgba(15,23,42,0.55)]">
              <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-blue-500/20 blur-2xl" />
              <div className="relative">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-blue-100">
                    <Sparkles className="h-3.5 w-3.5" />
                    Centro de reportes
                  </span>
                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-medium text-slate-200">
                    {tabs.length} módulos
                  </span>
                </div>
                <h2 className="max-w-[320px] text-xl font-semibold leading-tight tracking-tight">
                  Reportes claros, decisiones rápidas.
                </h2>
                <p className="mt-2 text-xs leading-5 text-slate-300">
                  {dayjs().locale('es').format('dddd, D [de] MMMM YYYY')}
                </p>
              </div>
            </section>

            <ResumenCards ventasHoy={ventasHoy} />

            <div className="mb-3 flex items-center justify-between px-1">
              <h2 className="text-sm font-semibold text-slate-900">Módulos</h2>
              <span className="text-[11px] font-medium text-slate-400">Toca una card</span>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {tabs.map(({ id, label, icon: Icon, description, accent }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => openMobileTab(id)}
                  className="group flex min-h-[88px] w-full items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-18px_rgba(15,23,42,0.2)] transition duration-200 hover:border-blue-200 hover:bg-blue-50/30 active:scale-[0.99]"
                >
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${accent}`}>
                    <Icon className="h-5 w-5" />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-slate-950">
                      {label}
                    </span>
                    <span className="mt-1 block text-xs leading-4 text-slate-500">
                      {description}
                    </span>
                  </span>

                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-50 text-slate-400 transition group-hover:bg-blue-100 group-hover:text-blue-600">
                    <ChevronRight className="h-4 w-4" />
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-5">
              <BotonDescargarExcel />
            </div>
          </main>
        ) : (
          <main className="reports-app-section w-full min-w-0 px-3 pb-10 pt-3">
            <ResumenCards ventasHoy={ventasHoy} />

            <section className="mb-3 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <ActiveIcon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-950">
                    {activeTabConfig?.label}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-4 text-slate-500">
                    {activeTabConfig?.description}
                  </p>
                </div>
              </div>
            </section>

            <div className="space-y-4">{renderActiveContent()}</div>
          </main>
        )}
      </div>
    );
  }

  return (
    <>
      <ReportsHeader/>
      <ResumenCards ventasHoy={ventasHoy} />
      <div className="flex items-center justify-start gap-2 mt-4">
        <BotonDescargarExcel />
      </div>
      <div className="flex items-end gap-1 bg-gray-100 p-1 rounded-t-lg">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-t-lg border border-b-0 transition-all duration-300 ${
              activeTab === id
                ? "bg-white border-gray-300 text-blue-500 shadow-sm"
                : "bg-gray-200 border-transparent text-gray-600 hover:bg-gray-300"
            }`}
          >
            <Icon className="w-5 h-5" />
            <span>{label.length > 5 ? label.slice(0,5) + '...' : label}</span>
          </button>
        ))}
      </div>
      {renderActiveContent()}
    </>
  );
};

export default ReportsPage;

export function calculatePercentageColor(percentage: number): string {
  if (percentage >= 80) {
    return 'bg-green-500';
  } else if (percentage >= 60) {
    return 'bg-yellow-500';
  } else if (percentage >= 40) {
    return 'bg-orange-500';
  } else {
    return 'bg-red-500';
  }
}
