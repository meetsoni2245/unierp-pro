export interface CSVColumn<T = any> {
  header: string;
  key: string | ((item: T) => string | number | boolean | null | undefined);
}

/**
 * Utility to export datasets as professional CSV files with UTF-8 BOM support.
 */
export function exportToCSV<T = any>(
  data: T[],
  columns: CSVColumn<T>[],
  filename: string
) {
  if (!data || !data.length) {
    console.warn("No data provided to CSV exporter");
    return;
  }

  // Generate headers
  const headers = columns.map(col => `"${col.header.replace(/"/g, '""')}"`).join(",");
  
  // Generate rows
  const rows = data.map(item => {
    return columns.map(col => {
      let val: any = "";
      if (typeof col.key === "function") {
        val = col.key(item);
      } else {
        // Safe access if col.key is a string representing nested or direct key
        val = (item as any)[col.key as string];
      }
      
      // Santitize outcome
      if (val === null || val === undefined) {
        val = "";
      } else if (typeof val === "object") {
        val = JSON.stringify(val);
      } else {
        val = String(val);
      }
      
      // Escape quotes and format as CSV cell
      const escaped = val.replace(/"/g, '""');
      return `"${escaped}"`;
    }).join(",");
  });
  
  // Prepend UTF-8 BOM so Excel opens with proper encoding
  const csvContent = "\uFEFF" + [headers, ...rows].join("\r\n");
  
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename.endsWith(".csv") ? filename : `${filename}.csv`);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
