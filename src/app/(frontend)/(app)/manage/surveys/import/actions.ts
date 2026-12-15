'use server'

import ExcelJS from 'exceljs'
import config from '@payload-config'
import { getPayload } from 'payload'
import { requireAdmin } from '@/lib/auth/requireAdmin'

type Question = {
  prompt: string
  type: 'text' | 'textarea' | 'select' | 'multiselect'
  required: boolean
  options: { label: string }[]
}
type ImportedSurvey = {
  title: string
  description: string
  status: 'draft' | 'published' | 'closed'
  startsAt: string
  endsAt: string
  allowDuplicateSubmissions: boolean
  questions: Question[]
}
export type BulkImportState = {
  surveys?: ImportedSurvey[]
  errors?: string[]
  message?: string
}

function cellText(value: ExcelJS.CellValue | undefined): string {
  if (value instanceof Date) return value.toISOString()
  if (value && typeof value === 'object' && 'text' in value) return String(value.text).trim()
  return String(value ?? '').trim()
}

async function parseWorkbook(file: File) {
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(await file.arrayBuffer())
  if (!workbook.worksheets.length) throw new Error('The workbook has no worksheets.')
  if (workbook.worksheets.length > 50) throw new Error('A workbook can contain up to 50 surveys.')

  const surveys: ImportedSurvey[] = []
  const errors: string[] = []
  const names = new Set<string>()

  for (const sheet of workbook.worksheets) {
    const label = sheet.name
    const title = cellText(sheet.getCell('B2').value) || label
    const description = cellText(sheet.getCell('B3').value)
    const rawStatus = (cellText(sheet.getCell('B4').value) || 'draft').toLowerCase()
    const status = rawStatus as ImportedSurvey['status']
    const startValue = sheet.getCell('B5').value
    const endValue = sheet.getCell('B6').value
    const parseDate = (value: ExcelJS.CellValue | undefined) => {
      if (!value) return ''
      const date = value instanceof Date ? value : new Date(cellText(value))
      return Number.isFinite(date.getTime()) ? date.toISOString() : ''
    }
    const startsAt = parseDate(startValue)
    const endsAt = parseDate(endValue)
    const duplicateValue = cellText(sheet.getCell('B7').value).toLowerCase()
    const allowDuplicateSubmissions = ['yes', 'true', '1'].includes(duplicateValue)
    const key = title.toLocaleLowerCase()

    if (names.has(key)) errors.push(`Sheet "${label}": survey title duplicates another sheet.`)
    names.add(key)
    if (!title) errors.push(`Sheet "${label}": survey title is required.`)
    if (!['draft', 'published', 'closed'].includes(status))
      errors.push(`Sheet "${label}": status must be draft, published, or closed.`)
    if (!startValue || !Number.isFinite(Date.parse(startsAt)))
      errors.push(`Sheet "${label}": enter a valid start date in B5.`)
    if (!endValue || !Number.isFinite(Date.parse(endsAt)))
      errors.push(`Sheet "${label}": enter a valid end date in B6.`)
    if (
      Number.isFinite(Date.parse(startsAt)) &&
      Number.isFinite(Date.parse(endsAt)) &&
      Date.parse(startsAt) >= Date.parse(endsAt)
    )
      errors.push(`Sheet "${label}": end date must be after start date.`)
    if (!['no', 'false', '0', 'yes', 'true', '1'].includes(duplicateValue))
      errors.push(`Sheet "${label}": B7 must be Yes or No.`)

    const headers = new Map<string, number>()
    sheet
      .getRow(9)
      .eachCell((cell, column) => headers.set(cellText(cell.value).toLowerCase(), column))
    for (const header of ['prompt', 'type', 'required', 'options']) {
      if (!headers.has(header))
        errors.push(`Sheet "${label}": question table is missing the "${header}" column in row 9.`)
    }

    const questions: Question[] = []
    sheet.eachRow((row, rowNumber) => {
      if (rowNumber < 10) return
      if (rowNumber > 509) {
        if (rowNumber === 510) errors.push(`Sheet "${label}": limit is 500 questions per survey.`)
        return
      }
      const get = (name: string) => {
        const column = headers.get(name)
        return column ? cellText(row.getCell(column).value) : ''
      }
      const prompt = get('prompt')
      const type = (get('type') || 'text').toLowerCase()
      const requiredValue = get('required').toLowerCase()
      const options = get('options')
        .split('|')
        .map((label) => label.trim())
        .filter(Boolean)
        .map((label) => ({ label }))
      if (!prompt && !type && !requiredValue && !options.length) return
      if (!prompt) errors.push(`Sheet "${label}", row ${rowNumber}: prompt is required.`)
      if (!['text', 'textarea', 'select', 'multiselect'].includes(type))
        errors.push(`Sheet "${label}", row ${rowNumber}: unsupported question type.`)
      if (!['yes', 'no', 'true', 'false', '1', '0'].includes(requiredValue))
        errors.push(`Sheet "${label}", row ${rowNumber}: required must be Yes or No.`)
      if (['select', 'multiselect'].includes(type) && !options.length)
        errors.push(`Sheet "${label}", row ${rowNumber}: add options separated by |.`)
      if (!['select', 'multiselect'].includes(type) && options.length)
        errors.push(`Sheet "${label}", row ${rowNumber}: options only apply to choice questions.`)
      if (
        prompt &&
        ['text', 'textarea', 'select', 'multiselect'].includes(type) &&
        (!['select', 'multiselect'].includes(type) || options.length)
      ) {
        questions.push({
          prompt,
          type: type as Question['type'],
          required: ['yes', 'true', '1'].includes(requiredValue),
          options,
        })
      }
    })
    if (!questions.length)
      errors.push(`Sheet "${label}": add at least one question starting in row 10.`)
    surveys.push({
      title,
      description,
      status,
      startsAt,
      endsAt,
      allowDuplicateSubmissions,
      questions,
    })
  }
  return { surveys, errors }
}

export async function bulkImportSurveys(
  _previous: BulkImportState,
  formData: FormData,
): Promise<BulkImportState> {
  const admin = await requireAdmin()
  const file = formData.get('file')
  const mode = formData.get('mode')
  if (!(file instanceof File) || !file.size) return { errors: ['Choose an XLSX workbook.'] }
  if (!file.name.toLowerCase().endsWith('.xlsx')) return { errors: ['Upload an .xlsx workbook.'] }
  if (file.size > 5_000_000) return { errors: ['Workbook must be smaller than 5 MB.'] }

  let parsed: Awaited<ReturnType<typeof parseWorkbook>>
  try {
    parsed = await parseWorkbook(file)
  } catch (error) {
    return { errors: [error instanceof Error ? error.message : 'Unable to read this workbook.'] }
  }
  const payload = await getPayload({ config })
  for (const survey of parsed.surveys) {
    const existing = await payload.find({
      collection: 'surveys',
      where: { title: { equals: survey.title } },
      limit: 1,
      overrideAccess: true,
    })
    if (existing.totalDocs)
      parsed.errors.push(
        `"${survey.title}" already exists. Rename the sheet or edit the existing survey.`,
      )
  }

  if (mode === 'preview' || parsed.errors.length) {
    return {
      surveys: parsed.surveys,
      errors: parsed.errors,
      message: parsed.errors.length
        ? 'Resolve the workbook issues before importing.'
        : 'Preview ready. Confirm to create these surveys.',
    }
  }
  if (mode !== 'apply') return { surveys: parsed.surveys, errors: ['Choose preview or apply.'] }

  let created = 0
  try {
    for (const survey of parsed.surveys) {
      await payload.create({
        collection: 'surveys',
        data: { ...survey, creator: admin.id },
        user: admin,
        overrideAccess: false,
      })
      created += 1
    }
  } catch (error) {
    return {
      surveys: parsed.surveys,
      errors: [
        error instanceof Error ? error.message : 'An unexpected error interrupted the import.',
      ],
      message: `Created ${created} of ${parsed.surveys.length} surveys before the import stopped.`,
    }
  }
  return { message: `Created ${created} surveys.` }
}
