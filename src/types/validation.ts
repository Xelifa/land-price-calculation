// Validation message — surfaced to the UI for field-level errors,
// warnings, and informational hints.
//
// Per docs/DATA_SCHEMA.md §8.

export type ValidationLevel = "error" | "warning" | "info";

export interface ValidationMessage {
  level: ValidationLevel;
  field?: string;
  message: string;
  suggestion?: string;
}
