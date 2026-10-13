export interface ResponseQuantum {
  id: string
  codigo: string
  nombre: string
  clienteId: string
  responsableId: string
  solicitanteId: string
  descripcion: string
  fechaInicio: string
  fechaFin: string
  estado: string
  prioridad: string
  presupuesto: number
  valorComercial: number
  valorCotizado: number
  valorAprobado: number
  direccion: any
  cotizadoContratista: boolean
  cotizadoQuantum: boolean
  aprobadoCliente: boolean
  anticipoContratista: boolean
  entregaContratista: boolean
  facturadoContratista: boolean
  facturadoQuantum: boolean
  fechaFacturadoQuantum: string
  pagoContratistaSaldo: boolean
  pagoClienteFinal: boolean
  administracion: number
  imprevistos: number
  utilidad: number
  aiuMode: string
  llevaIVA: boolean
  ivaPercent: number
  esProyectoProducto: boolean
  terceros: Tercero[]
  gastos: Gasto[]
  cotizaciones: Cotizacione[]
  createdAt: string
  updatedAt: string
  totalCosto: number
  totalVenta: number
  totalUtilidadSinIva: number
  aiuTotal: number
  totalVentaSinIva: number
  totalCostoSinIva: number
  totalGastos: number
}

export interface Tercero {
  id: string
  nombre: string
  nit: string
  telefono: string
  correo: string
  especialidad: string
  userId: string
  createdAt: string
  updatedAt: string
}

export interface Gasto {
  id: string
  proyectoId: string
  fecha: string
  concepto: string
  categoria: string
  valor: number
  proveedor: string
  responsableId: string
  metodoPago: string
  observaciones: any
  anulado: boolean
  docNombre: any
  docUrl: any
  docMime: any
  docSize: any
  createdAt: string
}

export interface Cotizacione {
  id: string
  proyectoId: string
  terceroId: string
  numero: number
  titulo: string
  estado: string
  fecha: string
  motivo: any
  contratada: boolean
  administracion: number
  imprevistos: number
  utilidad: number
  aiuMode: string
  llevaIVA: boolean
  ivaPercent: number
  lineas: Linea[]
  createdAt: string
  updatedAt: string
}

export interface Linea {
  id: string
  nombre: string
  descripcion: any
  cantidad: number
  precio: number
  margenUtilidad: number
  createdAt: string
}
