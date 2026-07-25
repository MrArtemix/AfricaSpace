/**
 * Handler d'erreurs global. Convertit AppError / ZodError / erreurs inconnues
 * en enveloppe JSON `{ error: { code, message, details? } }`.
 */
import type { Context } from "hono";
import { ZodError } from "zod";
import { AppError } from "../lib/errors";
import { isProd } from "../env";

export function errorHandler(err: Error, c: Context): Response {
  if (err instanceof AppError) {
    return c.json(
      { error: { code: err.code, message: err.message, details: err.details } },
      err.status as never,
    );
  }

  if (err instanceof ZodError) {
    return c.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Données invalides.",
          details: err.flatten(),
        },
      },
      422,
    );
  }

  console.error("[error] non gérée :", err);
  return c.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: isProd ? "Erreur interne du serveur." : err.message,
      },
    },
    500,
  );
}
