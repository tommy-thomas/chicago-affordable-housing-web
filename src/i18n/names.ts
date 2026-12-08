import type { Messages } from './en'

/** A property type's name in the chosen language. The type itself (in the address, saved data and backups) stays English. */
export function typeName(t: Messages, type: string): string {
  return (t.types as Record<string, string>)[type] ?? type
}

/** A progress status's name. The status is stored as an id, so it reads the same record in either language. */
export function statusName(t: Messages, id: string): string {
  return (t.status as Record<string, string>)[id] ?? t.status.interested
}

/** A "Housing for" group's name. */
export function audienceName(t: Messages, id: string): string {
  return (t.audiences as Record<string, string>)[id] ?? id
}
