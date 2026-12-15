declare module 'papaparse' {
  type ParseError = { row: number; message: string }
  type ParseResult<T> = { data: T[]; errors: ParseError[] }
  const Papa: {
    parse<T>(
      input: string,
      config: {
        header: true
        skipEmptyLines: true
        transformHeader?: (header: string) => string
      },
    ): ParseResult<T>
  }
  export default Papa
}
