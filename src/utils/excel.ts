import * as XLSX from "xlsx";

export interface ProductRow {
  nombre: string;
  precio: number;
  precioUnitario?: number;
}

export const exportToExcel = (
  products: { name: string; price: number; unitPrice?: number | null }[],
) => {
  if (products.length === 0) {
    throw new Error("No hay productos para exportar");
  }
  const rows = products.map((p) => ({
    nombre: p.name,
    precio: p.price,
    precioUnitario: p.unitPrice ?? "",
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  // Ancho de columnas: la de nombres se ajusta al más largo.
  // Va acá y no en el CSV, porque un CSV es texto plano y no guarda anchos.
  const nameWidth = Math.max(...rows.map((r) => r.nombre.length), 6) + 2;
  ws["!cols"] = [{ wch: nameWidth }, { wch: 10 }, { wch: 15 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Productos");
  XLSX.writeFile(wb, "precify-productos.xlsx");
};

export const exportToCSV = (
  products: { name: string; price: number; unitPrice?: number | null }[],
) => {
  if (products.length === 0) {
    throw new Error("No hay productos para exportar");
  }
  const rows = products.map((p) => ({
    nombre: p.name,
    precio: p.price,
    precioUnitario: p.unitPrice ?? "",
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(ws, { FS: ";" });
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "precify-productos.csv";
  a.click();
  // Se libera un rato después: si se borra en el mismo instante del click,
  // algunos navegadores (Safari en iPhone) cortan la descarga.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const parseImportFile = (file: File): Promise<ProductRow[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const wb = XLSX.read(data, { type: "array" });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json<ProductRow>(ws);

        const valid = rows.filter(
          (r) => r.nombre && r.precio && !isNaN(Number(r.precio)),
        );
        resolve(valid);
      } catch {
        reject(new Error("Error al leer el archivo"));
      }
    };
    reader.onerror = () => reject(new Error("Error al leer el archivo"));
    reader.readAsArrayBuffer(file);
  });
};