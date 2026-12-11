import { TrabajadoresListCards } from "../table/DataVentas";

export const ViTrabajador = () => {
  return (
    <div className="w-full min-w-0">
      <h1 className="text-xl font-bold mb-3 sm:text-2xl sm:mb-4">Reporte de Ventas por Trabajador</h1>
      <TrabajadoresListCards />
    </div>
  );
}