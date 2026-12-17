/**
 * Exports tabular data as a UTF-8 CSV file with BOM so Arabic characters
 * render properly when opened directly in Microsoft Excel.
 */
export function exportToCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | undefined | null>>
) {
  const escapeCell = (value: string | number | undefined | null): string => {
    const str = value == null ? "" : String(value);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvLines = [
    headers.map(escapeCell).join(","),
    ...rows.map((row) => row.map(escapeCell).join(",")),
  ];

  const blob = new Blob(["\uFEFF" + csvLines.join("\r\n")], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename.endsWith(".csv") ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Builds a WhatsApp click-to-chat URL with a prefilled payment reminder.
 */
export function buildWhatsAppReminderUrl(params: {
  phone: string;
  studentName: string;
  cohortName: string;
  remainingFormatted: string;
  dueDate?: string;
  locale: "en" | "ar";
}): string {
  const digits = params.phone.replace(/[^\d]/g, "");
  const message =
    params.locale === "ar"
      ? `أهلاً ${params.studentName} 👋\nتذكير لطيف من فريق Codiz بخصوص المتبقي من رسوم (${params.cohortName}): ${params.remainingFormatted}${params.dueDate ? `\nتاريخ الاستحقاق: ${params.dueDate}` : ""}.\nتقدر تبعتلنا وصل التحويل هنا في أي وقت، بالتوفيق!`
      : `Hi ${params.studentName},\nFriendly reminder from Codiz regarding your remaining balance for ${params.cohortName}: ${params.remainingFormatted}${params.dueDate ? ` (Due: ${params.dueDate})` : ""}.\nPlease share your transfer receipt once completed. Thank you!`;

  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
