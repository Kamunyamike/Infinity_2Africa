import { fileKind } from './vfs'
import { parseSheetFile, toCsv } from './spreadsheet'
import { sanitizeDocHtml } from './validation'

export function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Export a workspace file into a format the phone can open. */
export function exportFile(name: string, content: string) {
  const kind = fileKind(name)
  if (kind === 'document') {
    // HTML with a .doc extension opens in Word, Google Docs and LibreOffice.
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${name}</title></head><body style="font-family:Calibri,Arial,sans-serif">${sanitizeDocHtml(content)}</body></html>`
    triggerDownload(name, html, 'application/msword')
  } else if (kind === 'spreadsheet') {
    triggerDownload(name.replace(/\.sheet$/i, '.csv'), toCsv(parseSheetFile(content)), 'text/csv')
  } else {
    triggerDownload(name, content, 'text/plain')
  }
}
