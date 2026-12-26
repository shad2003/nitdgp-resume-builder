export const MAX_RESUME_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_EXTRACTED_CHARS = 15000;
const MIN_TEXT_CHARS = 40;

const SCANNED_PDF_ERROR =
  'This looks like a scanned/image PDF. Please upload a text-based PDF or DOCX, or start from a blank template.';

function normalizeExtractedText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[ \t\f\v]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, MAX_EXTRACTED_CHARS);
}

/**
 * Extracts raw text from a text-based `.pdf` or `.docx` resume file entirely in the browser.
 * Dynamic imports keep `pdfjs-dist` and `mammoth` out of the initial landing/builder bundle.
 */
export async function extractResumeText(file: File): Promise<string> {
  if (!file) {
    throw new Error('Please select a PDF or DOCX file.');
  }

  if (file.size > MAX_RESUME_FILE_BYTES) {
    throw new Error('File is too large. Please upload a PDF or DOCX under 5 MB.');
  }

  const lowerName = file.name.toLowerCase();
  const isPdf =
    lowerName.endsWith('.pdf') || file.type === 'application/pdf';
  const isDocx =
    lowerName.endsWith('.docx') ||
    file.type ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  if (!isPdf && !isDocx) {
    throw new Error(
      'Unsupported file format. Please upload a .pdf or .docx file.'
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  let rawText = '';

  if (isPdf) {
    const pdfjsLib = await import('pdfjs-dist');
    const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url'))
      .default;
    pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(arrayBuffer),
      useSystemFonts: true,
    });
    const pdf = await loadingTask.promise;

    const pageTexts: string[] = [];
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();
      const lines: string[] = [];
      let lastY: number | null = null;
      let currentLine = '';

      for (const item of content.items) {
        if (!('str' in item)) continue;
        const textPart = item.str;
        const y = Array.isArray(item.transform) ? item.transform[5] : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
          if (currentLine.trim()) lines.push(currentLine.trim());
          currentLine = textPart;
        } else {
          currentLine += (currentLine && textPart ? ' ' : '') + textPart;
        }
        if (y !== null) lastY = y;
      }
      if (currentLine.trim()) lines.push(currentLine.trim());
      if (lines.length > 0) pageTexts.push(lines.join('\n'));
    }

    rawText = pageTexts.join('\n\n');
    await loadingTask.destroy();
  } else {
    const mammoth = await import('mammoth');
    const result = await mammoth.extractRawText({ arrayBuffer });
    rawText = result.value || '';
  }

  const cleaned = normalizeExtractedText(rawText);

  if (cleaned.length < MIN_TEXT_CHARS) {
    throw new Error(SCANNED_PDF_ERROR);
  }

  return cleaned;
}
