/**
 * Erreurs applicatives typées. Le handler global (`middleware/error.ts`)
 * les convertit en réponse JSON `{ error: { code, message } }`, format
 * partagé avec l'API publique (F-API).
 */
export type ErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION_ERROR"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR";

const STATUS: Record<ErrorCode, number> = {
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  VALIDATION_ERROR: 422,
  CONFLICT: 409,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
};

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly details?: unknown;

  constructor(code: ErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = STATUS[code];
    this.details = details;
  }
}

export const unauthorized = (m = "Authentification requise.") =>
  new AppError("UNAUTHORIZED", m);
export const forbidden = (m = "Accès refusé.") => new AppError("FORBIDDEN", m);
export const notFound = (m = "Ressource introuvable.") =>
  new AppError("NOT_FOUND", m);
export const conflict = (m: string) => new AppError("CONFLICT", m);
export const badRequest = (m: string) => new AppError("VALIDATION_ERROR", m);
