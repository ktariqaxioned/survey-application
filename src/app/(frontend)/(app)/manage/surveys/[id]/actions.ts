'use server'

import Papa from 'papaparse'
import ExcelJS from 'exceljs'
import config from '@payload-config'
import { getPayload } from 'payload'
import { requireAdmin } from '@/lib/auth/requireAdmin'

export type ImportState = {
  rows?: {
    prompt: string
    type: 'text' | 'textarea' | 'select' | 'multiselect'
    required: boolean
    options: { label: string }[]
  }[]
  errors?: string[]
  message?: string
}

export async function importQuestions(
  _previous: ImportState,
  formData: FormData,
): Promise<ImportState> {
  const admin = await requireAdmin()
  const id = Number(formData.get('surveyID'))
  const mode = formData.get('mode')
  const file = formData.get('file')
  if (!Number.isSafeInteger(id) || id < 1) return { errors: ['Invalid survey.'] }
  if (!(file instanceof File) || !file.size) return { errors: ['Choose a CSV or XLSX file.'] }
  if (file.size > 2_000_000) return { errors: ['File must be smaller than 2 MB.'] }
  const name = file.name.toLowerCase()
  let records: Record<string, unknown>[]
  if (name.endsWith('.csv')) {
    const parsed = Papa.parse<Record<string, unknown>>(await file.text(), {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim().toLowerCase(),
    })
    if (parsed.errors.length)
      return { errors: parsed.errors.map((e) => `Row ${e.row + 2}: ${e.message}`) }
    records = parsed.data
  } else if (name.endsWith('.xlsx')) {
    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.load(await file.arrayBuffer())
    const sheet = workbook.worksheets[0]
    if (!sheet) return { errors: ['Workbook has no sheets.'] }
    const headers: string[] = []
    sheet.getRow(1).eachCell((cell, col) => {
      headers[col - 1] = String(cell.value ?? '')
        .trim()
        .toLowerCase()
    })
    records = []
    sheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return
      const record: Record<string, unknown> = {}
      headers.forEach((header, index) => {
        if (header) record[header] = row.getCell(index + 1).value
      })
      records.push(record)
    })
  } else return { errors: ['Use a .csv or .xlsx file.'] }

  const errors: string[] = []
  const rows: NonNullable<ImportState['rows']> = []
  records.forEach((record, index) => {
    const row = index + 2
    const prompt = String(record.prompt ?? '').trim()
    const type = String(record.type ?? 'text')
      .trim()
      .toLowerCase()
    const required = ['true', 'yes', '1'].includes(
      String(record.required ?? '')
        .trim()
        .toLowerCase(),
    )
    const optionsRaw = String(record.options ?? '').trim()
    const options = optionsRaw
      .split('|')
      .map((label) => label.trim())
      .filter(Boolean)
      .map((label) => ({ label }))
    if (!prompt) errors.push(`Row ${row}: prompt is required.`)
    if (!['text', 'textarea', 'select', 'multiselect'].includes(type))
      errors.push(`Row ${row}: type must be text, textarea, select, or multiselect.`)
    if (['select', 'multiselect'].includes(type) && options.length < 1)
      errors.push(`Row ${row}: choice questions need options separated by |.`)
    if (!['select', 'multiselect'].includes(type) && options.length)
      errors.push(`Row ${row}: options are only supported for choice questions.`)
    if (
      prompt &&
      ['text', 'textarea', 'select', 'multiselect'].includes(type) &&
      (!['select', 'multiselect'].includes(type) || options.length)
    )
      rows.push({
        prompt,
        type: type as 'text' | 'textarea' | 'select' | 'multiselect',
        required,
        options,
      })
  })
  if (mode === 'preview' || errors.length)
    return {
      rows,
      errors,
      message: errors.length
        ? 'Fix invalid rows before applying.'
        : 'Preview ready. Review the questions, then choose Apply.',
    }
  if (mode !== 'append' && mode !== 'replace')
    return { rows, errors: ['Choose append or replace.'] }
  if (!rows.length) return { rows, errors: ['No valid question rows to apply.'] }
  const payload = await getPayload({ config })
  const survey = await payload.findByID({
    collection: 'surveys',
    id,
    user: admin,
    overrideAccess: false,
  })
  const questions = mode === 'append' ? [...(survey.questions ?? []), ...rows] : rows
  await payload.update({
    collection: 'surveys',
    id,
    data: { questions },
    user: admin,
    overrideAccess: false,
  })
  return { rows, message: `Applied ${rows.length} questions using ${mode} mode.` }
}
