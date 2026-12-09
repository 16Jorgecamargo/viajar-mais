export function enumCheck(column: string, values: readonly string[]): string {
  return `"${column}" IN (${values.map((value) => `'${value}'`).join(', ')})`;
}

export function exactlyOneOf(first: string, second: string): string {
  return `("${first}" IS NOT NULL) + ("${second}" IS NOT NULL) = 1`;
}

export const dateTimeColumn = { type: 'datetime' } as const;
export const nullableDateTimeColumn = { type: 'datetime', nullable: true } as const;
export const stayDateColumn = { type: 'varchar', length: 10 } as const;
export const uuidColumn = { type: 'varchar', length: 36 } as const;
export const nullableUuidColumn = { type: 'varchar', length: 36, nullable: true } as const;
