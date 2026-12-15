import ExcelJS from 'exceljs'
import { requireAdmin } from '@/lib/auth/requireAdmin'

export async function GET() {
  await requireAdmin()
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('Survey 1')
  sheet.addRows([
    ['Survey details', 'Value'],
    ['Title', 'Customer Feedback'],
    ['Description', 'Tell us about your experience'],
    ['Status', 'draft'],
    ['Starts at', '2026-07-01'],
    ['Ends at', '2026-07-31'],
    ['Allow duplicate submissions', 'No'],
    [],
    ['Prompt', 'Type', 'Required', 'Options'],
    ['How was your experience?', 'select', 'Yes', 'Great | Good | Poor'],
    ['What should we improve?', 'textarea', 'No', ''],
  ])
  sheet.getColumn(1).width = 34
  sheet.getColumn(2).width = 38
  sheet.getColumn(3).width = 16
  sheet.getColumn(4).width = 40
  const buffer = await workbook.xlsx.writeBuffer()
  return new Response(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="survey-import-template.xlsx"',
    },
  })
}
