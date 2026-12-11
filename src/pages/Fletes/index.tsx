// --- INICIO DEL CÓDIGO (TODO IGUAL, SOLO AGREGO ORDENACIÓN) ---
import React, { useEffect, useState } from "react";
import dayjs from "dayjs";
import { toast } from "sonner";
import * as XLSX from "xlsx";
import {
  Search,
  Eye,
  Edit,
  FileSpreadsheet,
  Package,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Modal, ModalBody, ModalFooter, ModalHeader } from "@/components/ui/modal";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  CreateFletesInput,
  FletesWithDocument,
  UpdateFletesInput,
  useCreateFletesMutation,
  useFindAllFacturaClienteQuery,
  useFindOneFacturaClienteByCodeLazyQuery,
  useUpdateFletesMutation
} from "@/domain/graphql";
import { Loader } from "../Commissions";
import { ToastyErrorGraph } from "@/lib/utils";
import { ModalDetalleFactura } from "./admin/ModalDetailsFactura";
import VentasItemPage from "./admin/VentasItemPage";

const formatCurrency = (amount: number | string | null | undefined): string => {
  if (!amount) return "0";
  const numericAmount = typeof amount === "string" ? parseFloat(amount) : amount;
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
  }).format(numericAmount);
};

type FleteEditableField = "oip" | "backComision" | "valueFlete";
type FleteEdits = Record<string, Partial<Record<FleteEditableField, number>>>;

type ExcelCellRow = Record<string, unknown>;

type ExcelFleteRow = {
  guia: string;
  valueFlete: number;
  rowNumber: number;
};

type ExcelFleteReport = {
  totalFilas: number;
  guiasSinFactura: {
    guia: string;
    rowNumber: number;
    valueFlete: number;
  }[];
  facturasConGuiaSinMatch: {
    factura: string;
    cliente: string;
    numeroGuia: string;
    valorFlete: number;
  }[];
  facturasActualizadas: {
    factura: string;
    guia: string;
    valueFlete: number;
  }[];
  errores: string[];
};

const GUIDE_HEADERS = [
  "'Guia",
  "numero de guia",
  "numero guia",
  "numero_de_guia",
  "numeroguia",
  "numberguia",
  "number guia",
  "number_guia",
  "nro de guia",
  "nro guia",
  "nroguia",
  "no guia",
  "numero di guia",
  "guide",
  "guide number",
  "tracking number",
  "tracking",
];

const PRICE_HEADERS = [
  "total",
  "flete",
  "flete valor",
  "valor flete",
  "valorflete",
  "valueflete",
  "value flete",
  "value_flete",
  "precio",
  "precio flete",
  "precioflete",
  "valor",
  "valor total",
  "total flete",
  "costo",
  "costo flete",
  "price",
  "freight",
  "freight value",
  "shipping",
  "shipping value",
  "valor envio",
  "valor de envio",
  "precio valor",
];

const normalizeKey = (value: string): string =>
  value
    .replace(/^\uFEFF/, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const normalizeGuide = (value: unknown): string =>
  String(value ?? "").trim().replace(/\s+/g, "").toUpperCase();

const findHeaderKey = (row: ExcelCellRow, aliases: string[]): string | undefined => {
  const normalizedAliases = new Set(aliases.map(normalizeKey));
  return Object.keys(row).find((key) => normalizedAliases.has(normalizeKey(key)));
};

const getCell = (row: ExcelCellRow, aliases: string[]): unknown => {
  const headerKey = findHeaderKey(row, aliases);
  return headerKey ? row[headerKey] : undefined;
};

const parseNumber = (value: unknown): number | null => {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;

  const raw = String(value).trim();
  if (!raw) return null;

  let cleaned = raw.replace(/[$\s]/g, "").replace(/[^\d,.\-+]/g, "");
  if (!cleaned) return null;

  if (cleaned.includes(",") && cleaned.includes(".")) {
    if (cleaned.lastIndexOf(",") > cleaned.lastIndexOf(".")) {
      cleaned = cleaned.replace(/\./g, "").replace(/,/g, ".");
    } else {
      cleaned = cleaned.replace(/,/g, "");
    }
  } else if (cleaned.includes(",")) {
    cleaned = cleaned.replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    cleaned = cleaned.replace(/\./g, "");
  }

  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
};

const readExcelRows = async (file: File): Promise<ExcelCellRow[]> => {
  const arrayBuffer = await file.arrayBuffer();
  const workbook = XLSX.read(arrayBuffer, { type: "array" });
  const firstSheetName = workbook.SheetNames[0];

  if (!firstSheetName || !workbook.Sheets[firstSheetName]) {
    throw new Error("El Excel no contiene hojas para leer");
  }

  return XLSX.utils.sheet_to_json<ExcelCellRow>(workbook.Sheets[firstSheetName], {
    defval: "",
  });
};

const invoiceNumber = (factura: FletesWithDocument): string =>
  String(factura.TEM_NUMDOC || factura.numberDocument || "").trim();

const invoiceGuide = (factura: FletesWithDocument): string =>
  String(factura.numberGuia || "").trim();

const invoiceLabel = (factura: FletesWithDocument): string => {
  const number = invoiceNumber(factura);
  const prefix = String(factura.TEM_PREFIJ || "").trim();
  return [prefix, number].filter(Boolean).join("-") || number;
};

const invoiceName = (factura: FletesWithDocument): string =>
  String(factura.TEM_NOMCLI || "").trim();

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const getUtilidadReal = (factura: FletesWithDocument): number =>
  Number(factura.TEM_UTILIDAD || 0) +
  Number(factura.oip || 0) -
  Number(factura.backComision || 0) -
  Number(factura.valueFlete || 0);

const InlineNumberCell: React.FC<{
  value: number | null | undefined;
  label: string;
  onCommit: (value: number) => void;
}> = ({ value, label, onCommit }) => {
  const safeValue = typeof value === "number" && Number.isFinite(value) ? value : 0;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(safeValue));
  const originalValueRef = React.useRef(safeValue);
  const skipBlurRef = React.useRef(false);

  useEffect(() => {
    if (!editing) setDraft(String(safeValue));
  }, [safeValue, editing]);

  const startEditing = () => {
    originalValueRef.current = safeValue;
    skipBlurRef.current = false;
    setDraft(String(safeValue));
    setEditing(true);
  };

  const commit = (rawDraft?: string) => {
    if (skipBlurRef.current) {
      skipBlurRef.current = false;
      return;
    }
    if (!editing) return;

    setEditing(false);

    const trimmed = (rawDraft ?? draft).trim();
    if (trimmed === "") return;

    const numericValue = Number(trimmed);
    if (!Number.isFinite(numericValue)) return;
    if (numericValue === safeValue) return;

    onCommit(numericValue);
  };

  const cancel = () => {
    skipBlurRef.current = true;
    setDraft(String(originalValueRef.current));
    setEditing(false);
  };

  if (editing) {
    return (
      <input
        type="number"
        step="any"
        autoFocus
        value={draft}
        aria-label={label}
        title={label}
        className="w-24 rounded border border-blue-400 px-1 py-1 text-right text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
        onChange={(e) => setDraft(e.target.value)}
        onFocus={(e) => e.target.select()}
        onBlur={(e) => commit(e.currentTarget.value)}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            e.currentTarget.blur();
          } else if (e.key === "Escape") {
            e.preventDefault();
            cancel();
          }
        }}
      />
    );
  }

  return (
    <button
      type="button"
      title={`Editar ${label}`}
      aria-label={`Editar ${label}`}
      className="w-full rounded px-1 py-1 text-right hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-400"
      onClick={startEditing}
    >
      {formatCurrency(safeValue)}
    </button>
  );
};

export const FletesPage: React.FC = () => {
  const params = new URLSearchParams(window.location.search);
  const fechaInicioParams = params.get("fechaInicio");
  const fechaFinParams = params.get("fechaFin");

  const [facturaSeleccionada, setFacturaSeleccionada] =
    useState<FletesWithDocument | null>(null);
  const [facturaNumber, setFacturaNumber] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isDetalleOpen, setIsDetalleOpen] = useState(false);
  const [refetchLoading, setRefetchLoading] = useState(false);

  const [formData, setFormData] = useState({
    valueFlete: 0,
    oip: 0,
    backComision: 0,
    numberGuia: "",
    carrier: "",
    carrierCell: "",
    contactClient: "",
    description: "",
    isFound: false,
    id: "",
  });

  const [inlineEdits, setInlineEdits] = useState<FleteEdits>({});
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [excelLoading, setExcelLoading] = useState(false);
  const [excelReport, setExcelReport] = useState<ExcelFleteReport | null>(null);

  const [filtro, setFiltro] = useState("");
  const [filtroSeleccionado, setFiltroSeleccionado] = useState("");

  const [fechaInicio, setFechaInicio] = useState(
    fechaInicioParams
      ? fechaInicioParams
      : dayjs().startOf("month").format("YYYY-MM-DD")
  );
  const [fechaFin, setFechaFin] = useState(
    fechaFinParams ? fechaFinParams : dayjs().endOf("month").format("YYYY-MM-DD")
  );

  const { data, loading, refetch } = useFindAllFacturaClienteQuery({
    variables: {
      input: {
        tem_fecha_desde: fechaInicio,
        tem_fecha_hasta: fechaFin,
      },
    },
  });

  const [findOneFlete] = useFindOneFacturaClienteByCodeLazyQuery();
  const [createFlete] = useCreateFletesMutation();
  const [updateFlete] = useUpdateFletesMutation();

  useEffect(() => {
    if (filtroSeleccionado === "") {
      handleBuscar();
    }
  }, [filtroSeleccionado]);

  const buildQueryInput = () => ({
    tem_numdoc: filtroSeleccionado === "id" ? filtro : undefined,
    tem_nomcli: filtroSeleccionado === "cliente" ? filtro : undefined,
    tem_vended: filtroSeleccionado === "vendedor" ? filtro : undefined,
    tem_fecha_desde: fechaInicio,
    tem_fecha_hasta: fechaFin,
  });

  const handleBuscar = async () => {
    setRefetchLoading(true);
    await refetch({
      input: buildQueryInput(),
    });
    setRefetchLoading(false);
  };

  const onKeyDownBuscar = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") handleBuscar();
  };

  const handleOpenModal = async (factura: FletesWithDocument) => {
    setFacturaSeleccionada(factura);
    toast.info("Cargando información de fletes...");

    const { data } = await findOneFlete({
      variables: { code: factura.TEM_NUMDOC || "" },
      fetchPolicy: "no-cache",
    });

    if (data?.findOneFacturaClienteByCode?.isFound) {
      const flete = data.findOneFacturaClienteByCode.flete;
      setFormData({
        valueFlete: flete?.valueFlete || 0,
        oip: flete?.oip || 0,
        backComision: flete?.backComision || 0,
        numberGuia: flete?.numberGuia || "",
        carrier: flete?.carrier || "",
        carrierCell: flete?.carrierCell || "",
        contactClient: flete?.contactClient || "",
        description: flete?.description || "",
        isFound: true,
        id: flete?.id || "",
      });
    } else {
      setFormData({
        valueFlete: 0,
        oip: 0,
        backComision: 0,
        numberGuia: "",
        carrier: "",
        carrierCell: "",
        contactClient: "",
        description: "",
        isFound: false,
        id: "",
      });
    }

    setIsOpen(true);
  };

  const handleClose = () => {
    setIsOpen(false);
    setFacturaSeleccionada(null);
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
    field: string
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: e.target.value,
    }));
  };

  const clearInlineEdit = (numberDocument: string, field: FleteEditableField) => {
    setInlineEdits((prev) => {
      const currentEdits = prev[numberDocument];
      if (!currentEdits || currentEdits[field] === undefined) return prev;

      const nextFields = { ...currentEdits };
      delete nextFields[field];

      const next = { ...prev };
      if (Object.keys(nextFields).length === 0) {
        delete next[numberDocument];
      } else {
        next[numberDocument] = nextFields;
      }
      return next;
    });
  };

  const handleInlineFleteUpdate = async (
    factura: FletesWithDocument,
    field: FleteEditableField,
    rawValue: number
  ) => {
    const numberDocument = factura.TEM_NUMDOC || "";
    const numericValue = Number(rawValue);

    if (!numberDocument) {
      toast.error("No se encontró el número de factura");
      return;
    }
    if (!Number.isFinite(numericValue)) {
      toast.error("Ingresa un valor numérico válido");
      return;
    }

    const currentValue = Number(factura[field] || 0);
    if (numericValue === currentValue) return;

    // Refleja el cambio inmediatamente y lo confirma contra el servidor.
    setInlineEdits((prev) => ({
      ...prev,
      [numberDocument]: {
        ...prev[numberDocument],
        [field]: numericValue,
      },
    }));

    try {
      const findResult = await findOneFlete({
        variables: { code: numberDocument },
        fetchPolicy: "no-cache",
      });
      if (findResult.error) throw findResult.error;

      const fleteData = findResult.data?.findOneFacturaClienteByCode;

      if (fleteData?.isFound) {
        const id = fleteData.flete?.id;
        if (!id) throw new Error("No se encontró el id del flete");

        const updateInput: UpdateFletesInput = { id };
        updateInput[field] = numericValue;

        const updateResult = await updateFlete({
          variables: { updateInput },
        });
        if (updateResult.errors?.length) throw updateResult.errors[0];
      } else {
        const createInput: CreateFletesInput = {
          numberDocument,
          backComision: factura.backComision ?? 0,
          carrier: "",
          carrierCell: "",
          contactClient: "",
          description: "",
          numberGuia: "",
          oip: factura.oip ?? 0,
          valueFlete: factura.valueFlete ?? 0,
        };
        createInput[field] = numericValue;

        const createResult = await createFlete({
          variables: { createInput },
        });
        if (createResult.errors?.length) throw createResult.errors[0];
      }

      await refetch({ input: buildQueryInput() });

      if (facturaSeleccionada?.TEM_NUMDOC === numberDocument) {
        setFormData((prev) => ({ ...prev, [field]: numericValue }));
      }

      clearInlineEdit(numberDocument, field);
      toast.success("Valor actualizado");
    } catch (error) {
      clearInlineEdit(numberDocument, field);
      if (error instanceof Error ? !ToastyErrorGraph(error) : true) {
        toast.error("No se pudo actualizar el valor");
      }
    }
  };

  const handleExcelUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setExcelLoading(true);
    setExcelReport(null);
    const toastId = toast.loading("Leyendo Excel y actualizando fletes...");

    try {
      const rawRows = await readExcelRows(file);

      if (rawRows.length === 0) {
        throw new Error("El Excel está vacío");
      }
      if (!findHeaderKey(rawRows[0], GUIDE_HEADERS)) {
        throw new Error('No encontré la cabecera "Guia"');
      }
      if (!findHeaderKey(rawRows[0], PRICE_HEADERS)) {
        throw new Error('No encontré la cabecera "Total"');
      }

      const errores: string[] = [];
      const excelEntries: ExcelFleteRow[] = [];

      rawRows.forEach((row, index) => {
        const rowNumber = index + 2;
        const guia = String(getCell(row, GUIDE_HEADERS) ?? "").trim();

        if (!guia) {
          errores.push(`Fila ${rowNumber}: no tiene número de guía`);
          return;
        }

        const valueFlete = parseNumber(getCell(row, PRICE_HEADERS));
        if (valueFlete === null) {
          errores.push(`Fila ${rowNumber} (guía ${guia}): no tiene un precio numérico válido`);
          return;
        }

        excelEntries.push({ guia, valueFlete, rowNumber });
      });

      // Una guía se procesa una sola vez. Si está repetida, se conserva la primera y se informa.
      const excelByGuide = new Map<string, ExcelFleteRow>();
      for (const excelFlete of excelEntries) {
        const guideKey = normalizeGuide(excelFlete.guia);
        if (excelByGuide.has(guideKey)) {
          errores.push(`Fila ${excelFlete.rowNumber}: guía repetida en Excel (${excelFlete.guia})`);
        } else {
          excelByGuide.set(guideKey, excelFlete);
        }
      }

      const invoiceByGuide = new Map<string, FletesWithDocument>();
      for (const factura of registros) {
        const guideKey = normalizeGuide(invoiceGuide(factura));
        if (!guideKey) continue;

        if (invoiceByGuide.has(guideKey)) {
          errores.push(
            `Factura ${invoiceLabel(factura)}: número de guía repetido en tabla (${invoiceGuide(factura)})`
          );
        } else {
          invoiceByGuide.set(guideKey, factura);
        }
      }

      type ExcelInvoiceMatch = {
        factura: FletesWithDocument;
        excel: ExcelFleteRow;
      };

      const matches: ExcelInvoiceMatch[] = [];
      for (const excelFlete of excelByGuide.values()) {
        const factura = invoiceByGuide.get(normalizeGuide(excelFlete.guia));
        if (factura) matches.push({ factura, excel: excelFlete });
      }

      const guiasSinFactura = [...excelByGuide.values()]
        .filter((excelFlete) => !invoiceByGuide.has(normalizeGuide(excelFlete.guia)))
        .map((excelFlete) => ({
          guia: excelFlete.guia,
          rowNumber: excelFlete.rowNumber,
          valueFlete: excelFlete.valueFlete,
        }));

      const facturasConGuiaSinMatch = registros
        .filter((factura) => {
          const guideKey = normalizeGuide(invoiceGuide(factura));
          return guideKey && !excelByGuide.has(guideKey);
        })
        .map((factura) => ({
          factura: invoiceLabel(factura),
          cliente: invoiceName(factura),
          numeroGuia: invoiceGuide(factura),
          valorFlete: Number(factura.valueFlete || 0),
        }));

      const updateResults = await Promise.allSettled(
        matches.map(async ({ factura, excel }) => {
          const numberDocument = invoiceNumber(factura);
          if (!numberDocument) throw new Error(`Factura ${invoiceLabel(factura)}: no tiene número de documento`);

          const findResult = await findOneFlete({
            variables: { code: numberDocument },
            fetchPolicy: "no-cache",
          });
          if (findResult.error) throw findResult.error;

          const fleteData = findResult.data?.findOneFacturaClienteByCode;
          const id = fleteData?.flete?.id;
          if (!fleteData?.isFound || !id) {
            throw new Error(`Factura ${invoiceLabel(factura)}: no se encontró el registro de flete`);
          }

          const updateResult = await updateFlete({
            variables: {
              updateInput: {
                id,
                valueFlete: excel.valueFlete,
              },
            },
          });
          if (updateResult.errors?.length) throw updateResult.errors[0];

          return {
            factura: invoiceLabel(factura),
            guia: excel.guia,
            valueFlete: excel.valueFlete,
            numberDocument,
          };
        })
      );

      const facturasActualizadas = updateResults
        .filter((result): result is PromiseFulfilledResult<{
          factura: string;
          guia: string;
          valueFlete: number;
          numberDocument: string;
        }> => result.status === "fulfilled")
        .map((result) => ({
          factura: result.value.factura,
          guia: result.value.guia,
          valueFlete: result.value.valueFlete,
        }));

      updateResults.forEach((result, index) => {
        if (result.status === "rejected") {
          const match = matches[index];
          errores.push(
            `Factura ${match ? invoiceLabel(match.factura) : index + 1}: no se pudo actualizar. ${errorMessage(result.reason)}`
          );
        }
      });

      // Actualiza los valores ya pintados sin esperar a que desaparezca el estado local.
      const updatedValueByInvoice = new Map<string, number>();
      for (const result of updateResults) {
        if (result.status === "fulfilled") {
          updatedValueByInvoice.set(result.value.numberDocument, result.value.valueFlete);
        }
      }
      if (updatedValueByInvoice.size > 0) {
        setInlineEdits((prev) => {
          const next = { ...prev };
          for (const [numberDocument, valueFlete] of updatedValueByInvoice.entries()) {
            next[numberDocument] = { ...next[numberDocument], valueFlete };
          }
          return next;
        });

        const selectedNumberDocument = facturaSeleccionada?.TEM_NUMDOC || "";
        const selectedValue = updatedValueByInvoice.get(selectedNumberDocument);
        if (selectedValue !== undefined) {
          setFormData((prev) => ({ ...prev, valueFlete: selectedValue }));
        }
      }

      try {
        await refetch({ input: buildQueryInput() });
      } catch (error) {
        errores.push(`No se pudo refrescar la tabla: ${errorMessage(error)}`);
      }

      setExcelReport({
        totalFilas: rawRows.length,
        guiasSinFactura,
        facturasConGuiaSinMatch,
        facturasActualizadas,
        errores,
      });

      const toastMessage = `${facturasActualizadas.length} facturas actualizadas · ${guiasSinFactura.length} guías sin factura · ${facturasConGuiaSinMatch.length} facturas con guía sin match`;
      if (errores.length > 0) toast.error(toastMessage);
      else toast.success(toastMessage);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo procesar el Excel");
    } finally {
      toast.dismiss(toastId);
      setExcelLoading(false);
    }
  };

  const guardarEnvio = async () => {
    const envioData = { ...formData };
    const toastId = toast.info("Guardando flete...");

    if (formData.isFound) {
      const { errors } = await updateFlete({
        variables: {
          updateInput: {
            id: envioData.id,
            backComision: Number(envioData.backComision),
            oip: Number(envioData.oip),
            valueFlete: Number(envioData.valueFlete),
            carrier: envioData.carrier,
            carrierCell: envioData.carrierCell,
            contactClient: envioData.contactClient,
            description: envioData.description,
            numberGuia: envioData.numberGuia,
          },
        },
      });
      if (errors) {
        toast.dismiss(toastId);
        ToastyErrorGraph(errors);
        return;
      }
    } else {
      const { errors } = await createFlete({
        variables: {
          createInput: {
            numberDocument: facturaSeleccionada?.TEM_NUMDOC || "",
            backComision: Number(envioData.backComision),
            oip: Number(envioData.oip),
            valueFlete: Number(envioData.valueFlete),
            carrier: envioData.carrier,
            carrierCell: envioData.carrierCell,
            contactClient: envioData.contactClient,
            description: envioData.description,
            numberGuia: envioData.numberGuia,
          },
        },
      });
      if (errors) {
        toast.dismiss(toastId);
        ToastyErrorGraph(errors);
        return;
      }
    }

    toast.success("Flete guardado correctamente");
    handleClose();
  };

  const handleOpenDetalle = (factura: string) => {
    setFacturaNumber(factura);
    setIsDetalleOpen(true);
  };

  // -----------------------------------------------------------
  // ORDENACIÓN (NUEVO)
  // -----------------------------------------------------------
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" }>({
    key: "",
    direction: "asc",
  });

  const handleSort = (key: string) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  const registros = React.useMemo(() => {
    const source = data?.findAllFacturaCliente || [];

    return source.map((factura) => {
      const numberDocument = factura.TEM_NUMDOC || "";
      const edits = inlineEdits[numberDocument];
      return edits ? { ...factura, ...edits } : factura;
    });
  }, [data, inlineEdits]);

  const sortedRegistros = React.useMemo(() => {
    const sorted = [...registros];
    if (sortConfig.key) {
      sorted.sort((a: any, b: any) => {
        const x = a[sortConfig.key];
        const y = b[sortConfig.key];
        if (x < y) return sortConfig.direction === "asc" ? -1 : 1;
        if (x > y) return sortConfig.direction === "asc" ? 1 : -1;
        return 0;
      });
    }
    return sorted;
  }, [registros, sortConfig]);

  // -----------------------------------------------------------
  // PAGINACIÓN CLIENTE
  // -----------------------------------------------------------
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(50);

  const totalRegistros = sortedRegistros.length;
  const totalPaginas = Math.max(1, Math.ceil(totalRegistros / limit));

  const startIndex = (page - 1) * limit;
  const endIndex = startIndex + limit;

  const dataPaginada = sortedRegistros.slice(startIndex, endIndex);
  // -----------------------------------------------------------

  return (
    <div className="flex h-[calc(100vh-2rem)] w-full flex-col overflow-hidden bg-gray-100 p-2">
      <div className="mx-auto flex min-h-0 w-full flex-1 flex-col">

        {/* HEADER + FILTROS COMPACTOS */}
        <div className="mb-2 flex shrink-0 items-center gap-2">
          <Popover open={filtersOpen} onOpenChange={setFiltersOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                title="Filtros"
                aria-label="Mostrar filtros"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border bg-white text-gray-600 shadow-sm hover:bg-blue-50 hover:text-blue-700"
              >
                <SlidersHorizontal size={18} />
              </button>
            </PopoverTrigger>

            <PopoverContent
              align="start"
              sideOffset={8}
              className="w-[min(46rem,calc(100vw-2rem))] p-3"
            >
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <h1 className="text-base font-semibold text-gray-700">
                    Gestión de facturación
                  </h1>
                  <div className="mt-1 flex flex-wrap gap-3 text-xs text-gray-600">
                    <span>
                      Facturas encontradas:
                      <span className="text-blue-600"> {totalRegistros}</span>
                    </span>
                    <span>
                      Total ventas:
                      <span className="text-blue-600">
                        {" "}
                        {formatCurrency(
                          registros.reduce((s, v) => s + Number(v.TEM_VENTA), 0)
                        )}
                      </span>
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  title="Cerrar filtros"
                  aria-label="Cerrar filtros"
                  onClick={() => setFiltersOpen(false)}
                  className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-600">Inicio</label>
                  <input
                    type="date"
                    value={fechaInicio}
                    onChange={(e) => setFechaInicio(e.target.value)}
                    className="rounded-md border px-2 py-1.5 text-sm"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-600">Fin</label>
                  <input
                    type="date"
                    value={fechaFin}
                    onChange={(e) => setFechaFin(e.target.value)}
                    className="rounded-md border px-2 py-1.5 text-sm"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-600">Tipo de filtro</label>
                  <select
                    value={filtroSeleccionado}
                    onChange={(e) => setFiltroSeleccionado(e.target.value)}
                    className="rounded-md border px-2 py-1.5 text-sm"
                  >
                    <option value="">Sin filtro</option>
                    <option value="id">ID</option>
                    <option value="vendedor">Vendedor</option>
                    <option value="cliente">Cliente</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-600">Items por página</label>
                  <select
                    value={limit}
                    onChange={(e) => {
                      setLimit(Number(e.target.value));
                      setPage(1);
                    }}
                    className="rounded-md border px-2 py-1.5 text-sm"
                  >
                    <option value="10">10</option>
                    <option value="25">25</option>
                    <option value="50">50</option>
                    <option value="100">100</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1 sm:col-span-2">
                  <label className="text-xs text-gray-600">Buscar</label>
                  <div className="relative">
                    <Search
                      size={16}
                      className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <input
                      type="text"
                      value={filtro}
                      onChange={(e) => setFiltro(e.target.value)}
                      onKeyDown={onKeyDownBuscar}
                      placeholder="Buscar..."
                      className="w-full rounded-md border px-3 py-1.5 pl-8 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => void handleBuscar()}
                  className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
                >
                  <Search size={15} />
                  Buscar
                </button>
              </div>
            </PopoverContent>
          </Popover>

          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                title="Productos más vendidos del mes"
                aria-label="Productos más vendidos del mes"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border bg-white text-gray-600 shadow-sm hover:bg-blue-50 hover:text-blue-700"
              >
                <Package size={18} />
              </button>
            </PopoverTrigger>
            <PopoverContent
              align="start"
              className="max-h-[80vh] w-[min(72rem,calc(100vw-2rem))] overflow-auto p-0"
            >
              <VentasItemPage />
            </PopoverContent>
          </Popover>

          <label
            title="Cargar Excel con cabeceras Guia y Total"
            aria-disabled={excelLoading}
            className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border bg-white px-3 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-blue-50 hover:text-blue-700 ${
              excelLoading ? "pointer-events-none opacity-60" : ""
            }`}
          >
            <FileSpreadsheet size={17} className="shrink-0 text-emerald-600" />
            <span className="hidden sm:inline">{excelLoading ? "Procesando..." : "Cargar Excel"}</span>
            <span className="sr-only sm:hidden">Cargar Excel</span>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              disabled={excelLoading}
              onChange={handleExcelUpload}
            />
          </label>
        </div>

        {/* RESULTADO EXCEL */}
        {excelReport && (
          <section className="mb-2 max-h-56 shrink-0 overflow-auto rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-950">Reconciliación Excel</h2>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {excelReport.totalFilas} filas leídas · {excelReport.facturasActualizadas.length} facturas actualizadas
                </p>
              </div>
              <button
                type="button"
                aria-label="Cerrar resultado Excel"
                onClick={() => setExcelReport(null)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={15} />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3">
                <h3 className="mb-2 text-xs font-semibold text-amber-900">
                  Guías sin factura ({excelReport.guiasSinFactura.length})
                </h3>
                {excelReport.guiasSinFactura.length === 0 ? (
                  <p className="text-xs text-amber-800">Todas las guías del Excel tienen factura.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {excelReport.guiasSinFactura.map((item) => (
                      <li key={`${item.guia}-${item.rowNumber}`} className="rounded-md bg-white px-2 py-1.5 text-xs">
                        <div className="break-all font-semibold text-slate-900">{item.guia}</div>
                        <div className="mt-0.5 text-slate-500">
                          Fila {item.rowNumber} · Flete {formatCurrency(item.valueFlete)}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-lg border border-rose-200 bg-rose-50/60 p-3">
                <h3 className="mb-2 text-xs font-semibold text-rose-900">
                  Facturas con guía sin match ({excelReport.facturasConGuiaSinMatch.length})
                </h3>
                {excelReport.facturasConGuiaSinMatch.length === 0 ? (
                  <p className="text-xs text-rose-800">Todas las facturas con guía tienen match en el Excel.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {excelReport.facturasConGuiaSinMatch.map((item) => (
                      <li key={`${item.factura}-${item.numeroGuia}`} className="rounded-md bg-white px-2 py-1.5 text-xs">
                        <div className="break-all font-semibold text-slate-900">{item.factura}</div>
                        <div className="mt-0.5 break-all text-slate-500">
                          Guía {item.numeroGuia}
                          {item.cliente ? ` · ${item.cliente}` : ""}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {excelReport.facturasActualizadas.length > 0 && (
              <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50/60 p-3">
                <h3 className="mb-2 text-xs font-semibold text-emerald-900">
                  Facturas actualizadas ({excelReport.facturasActualizadas.length})
                </h3>
                <ul className="space-y-1.5">
                  {excelReport.facturasActualizadas.map((item) => (
                    <li key={`${item.factura}-${item.guia}`} className="rounded-md bg-white px-2 py-1.5 text-xs">
                      <div className="break-all font-semibold text-slate-900">{item.factura}</div>
                      <div className="mt-0.5 break-all text-slate-500">
                        Guía {item.guia} · Flete {formatCurrency(item.valueFlete)}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {excelReport.errores.length > 0 && (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3">
                <h3 className="mb-2 text-xs font-semibold text-red-900">
                  Errores / avisos ({excelReport.errores.length})
                </h3>
                <ul className="space-y-1">
                  {excelReport.errores.map((error, index) => (
                    <li key={`${error}-${index}`} className="break-words text-xs text-red-700">
                      {error}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}

        {/* TABLA */}
        <div className="w-full min-h-0 flex-1 overflow-auto rounded-lg border bg-white shadow-md">
          <table className="premium-table w-full border-collapse text-sm">
            <thead className="sticky top-0 z-10 bg-blue-600 text-white text-xs">
              <tr>

                <th className="p-2 cursor-pointer" onClick={() => handleSort("TEM_NUMDOC")}>
                  Factura {sortConfig.key === "TEM_NUMDOC" && (sortConfig.direction === "asc" ? "▲" : "▼")}
                </th>

                <th className="p-2 cursor-pointer" onClick={() => handleSort("TEM_FECHA")}>
                  Fecha {sortConfig.key === "TEM_FECHA" && (sortConfig.direction === "asc" ? "▲" : "▼")}
                </th>

                <th className="p-2 cursor-pointer" onClick={() => handleSort("TEM_NOMCLI")}>
                  Cliente {sortConfig.key === "TEM_NOMCLI" && (sortConfig.direction === "asc" ? "▲" : "▼")}
                </th>

                <th className="p-2 cursor-pointer" onClick={() => handleSort("TEM_VENDED")}>
                  Vendedor {sortConfig.key === "TEM_VENDED" && (sortConfig.direction === "asc" ? "▲" : "▼")}
                </th>

                <th className="p-2 cursor-pointer" onClick={() => handleSort("CLI_CIUDAD")}>
                  Ciudad {sortConfig.key === "CLI_CIUDAD" && (sortConfig.direction === "asc" ? "▲" : "▼")}
                </th>

                <th className="p-2 text-right cursor-pointer" onClick={() => handleSort("TEM_VENTA")}>
                  Venta {sortConfig.key === "TEM_VENTA" && (sortConfig.direction === "asc" ? "▲" : "▼")}
                </th>

                <th className="p-2 text-right cursor-pointer" onClick={() => handleSort("TEM_VALCOS")}>
                  Costo {sortConfig.key === "TEM_VALCOS" && (sortConfig.direction === "asc" ? "▲" : "▼")}
                </th>

                <th className="p-2 text-right cursor-pointer" onClick={() => handleSort("TEM_UTILIDAD")}>
                  Utilidad {sortConfig.key === "TEM_UTILIDAD" && (sortConfig.direction === "asc" ? "▲" : "▼")}
                </th>
                <th className="p-2 text-right">
                  Utilidad real
                </th>
                <th className="p-2 text-right cursor-pointer" onClick={() => handleSort("oip")}>
                  Oip {sortConfig.key === "oip" && (sortConfig.direction === "asc" ? "▲" : "▼")}
                </th>
                <th className="p-2 text-right cursor-pointer" onClick={() => handleSort("backComision")}>
                  Back {sortConfig.key === "backComision" && (sortConfig.direction === "asc" ? "▲" : "▼")}
                </th>
                <th className="p-2 text-right cursor-pointer" onClick={() => handleSort("valueFlete")}>
                  Flete {sortConfig.key === "valueFlete" && (sortConfig.direction === "asc" ? "▲" : "▼")}
                </th>

                <th className="p-2 text-center">Acciones</th>
              </tr>
            </thead>

            <tbody>
              {loading || refetchLoading ? (
                <tr>
                  <td colSpan={13} className="text-center p-6">
                    <Loader />
                  </td>
                </tr>
              ) : (
                dataPaginada.map((factura) => (
                  <tr
                    key={factura.TEM_NUMDOC}
                    className="transition"
                  >
                    <td className="p-2 font-semibold">
                      {factura.TEM_PREFIJ}-{factura.TEM_NUMDOC}
                    </td>

                    <td className="p-2">{factura.TEM_FECHA?.split("T")[0]}</td>
                    <td className="p-2">{factura.TEM_NOMCLI}</td>
                    <td className="p-2">{factura.TEM_VENDED}</td>
                    <td className="p-2">{factura.CLI_CIUDAD}</td>

                    <td className="p-2 text-right">
                      {formatCurrency(factura.TEM_VENTA)}
                    </td>
                    <td className="p-2 text-right">
                      {formatCurrency(factura.TEM_VALCOS)}
                    </td>
                    <td className="p-2 text-right">
                      {formatCurrency(factura.TEM_UTILIDAD)}
                    </td>
                    <td className="p-2 text-right font-semibold text-blue-700">
                      {formatCurrency(getUtilidadReal(factura))}
                    </td>
                    <td className="p-2 text-right">
                      <InlineNumberCell
                        value={factura.oip || 0}
                        label="OIP"
                        onCommit={(value) => handleInlineFleteUpdate(factura, "oip", value)}
                      />
                    </td>
                    <td className="p-2 text-right">
                      <InlineNumberCell
                        value={factura.backComision || 0}
                        label="Back"
                        onCommit={(value) => handleInlineFleteUpdate(factura, "backComision", value)}
                      />
                    </td>
                    <td className="p-2 text-right">
                      <InlineNumberCell
                        value={factura.valueFlete || 0}
                        label="Flete"
                        onCommit={(value) => handleInlineFleteUpdate(factura, "valueFlete", value)}
                      />
                    </td>
                    <td className="p-2 flex justify-center gap-2">
                      <button
                        title="Editar flete"
                        onClick={() => handleOpenModal(factura)}
                        className="p-1.5 bg-blue-600 text-white rounded-full hover:bg-blue-700"
                      >
                        <Edit size={16} />
                      </button>

                      <button
                        title="Ver detalle"
                        onClick={() =>
                          handleOpenDetalle(factura.TEM_NUMDOC || "")
                        }
                        className="p-1.5 bg-blue-600 text-white rounded-full hover:bg-blue-700"
                      >
                        <Eye size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINADOR CLIENTE */}
        <div className="mt-2 flex shrink-0 flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-gray-600">
            Página {page} de {totalPaginas}
            <span className="mx-1">•</span>
            {totalRegistros} facturas
          </p>

          <div className="flex gap-1">
            <button
              type="button"
              disabled={page === 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="rounded border px-2 py-1 text-xs disabled:opacity-50"
            >
              Anterior
            </button>

            <button
              type="button"
              disabled={page === totalPaginas}
              onClick={() => setPage((current) => Math.min(totalPaginas, current + 1))}
              className="rounded border px-2 py-1 text-xs disabled:opacity-50"
            >
              Siguiente
            </button>
          </div>
        </div>


        {/* MODAL DETALLE */}
        <ModalDetalleFactura
          isOpen={isDetalleOpen}
          onClose={() => setIsDetalleOpen(false)}
          factura={facturaNumber}
        />

        {/* MODAL EDITAR */}
        <Modal isOpen={isOpen} onClose={handleClose}>
          <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-30 z-50">
            <div className="w-11/12 max-w-4xl h-3/4 bg-white rounded-lg shadow-lg overflow-y-auto">
              <ModalHeader>Actualizar Costo de Envío</ModalHeader>
              <ModalBody>
                {facturaSeleccionada && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label>ID Factura</label>
                      <p>{facturaSeleccionada.TEM_NUMDOC}</p>
                    </div>
                    <div>
                      <label>Fecha</label>
                      <p>{facturaSeleccionada.TEM_FECHA}</p>
                    </div>

                    <div>
                      <label>Vendedor</label>
                      <p>{facturaSeleccionada.TEM_VENDED}</p>
                    </div>

                    <div>
                      <label>Cliente</label>
                      <p>{facturaSeleccionada.TEM_NOMCLI}</p>
                    </div>

                    <div className="col-span-2">
                      <label>Valor Envío</label>
                      <input
                        type="number"
                        className="border p-2 rounded-md w-full"
                        value={formData.valueFlete}
                        onChange={(e) =>
                          handleInputChange(e, "valueFlete")
                        }
                      />
                    </div>

                    <div className="col-span-2">
                      <label>OIP</label>
                      <input
                        type="number"
                        className="border p-2 rounded-md w-full"
                        value={formData.oip}
                        onChange={(e) => handleInputChange(e, "oip")}
                      />
                    </div>

                    <div className="col-span-2">
                      <label>Back Comisión</label>
                      <input
                        type="number"
                        className="border p-2 rounded-md w-full"
                        value={formData.backComision}
                        onChange={(e) =>
                          handleInputChange(e, "backComision")
                        }
                      />
                    </div>

                    <div className="col-span-2">
                      <label>Número guía</label>
                      <input
                        type="text"
                        className="border p-2 rounded-md w-full"
                        value={formData.numberGuia}
                        onChange={(e) =>
                          handleInputChange(e, "numberGuia")
                        }
                      />
                    </div>

                    <div className="col-span-2">
                      <label>Transportadora</label>
                      <select
                        className="border p-2 rounded-md w-full"
                        value={formData.carrier}
                        onChange={(e) => handleInputChange(e, "carrier")}
                      >
                        <option value="">Seleccionar</option>
                        <option value="TCC">TCC</option>
                        <option value="SERVIENTREGA">Servientrega</option>
                        <option value="ENVIA">Envia</option>
                        <option value="CHEVALIER">Chevalier</option>
                        <option value="TRANSCEL">Transcel</option>
                      </select>
                    </div>

                    <div className="col-span-2">
                      <label>Teléfono transportista</label>
                      <input
                        className="border p-2 rounded-md w-full"
                        value={formData.carrierCell}
                        onChange={(e) =>
                          handleInputChange(e, "carrierCell")
                        }
                      />
                    </div>

                    <div className="col-span-2">
                      <label>Cliente contacto</label>
                      <input
                        className="border p-2 rounded-md w-full"
                        value={formData.contactClient}
                        onChange={(e) =>
                          handleInputChange(e, "contactClient")
                        }
                      />
                    </div>

                    <div className="col-span-2">
                      <label>Descripción</label>
                      <input
                        className="border p-2 rounded-md w-full"
                        value={formData.description}
                        onChange={(e) =>
                          handleInputChange(e, "description")
                        }
                      />
                    </div>
                  </div>
                )}
              </ModalBody>

              <ModalFooter>
                <button
                  onClick={guardarEnvio}
                  className="bg-green-600 text-white py-2 px-4 rounded"
                >
                  Guardar
                </button>
                <button
                  onClick={handleClose}
                  className="bg-red-600 text-white py-2 px-4 rounded ml-3"
                >
                  Cerrar
                </button>
              </ModalFooter>
            </div>
          </div>
        </Modal>

      </div>
    </div>
  );
};

export default FletesPage;
