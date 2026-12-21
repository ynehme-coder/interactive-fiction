import { HttpError } from "../utils/HttpError.js";
import { mapPrismaError } from "../utils/prismaErrors.js";

export function errorHandler(err, req, res, next) {
  let error = err;

  if (err.type === "entity.parse.failed") {
    // express.json() found a malformed JSON body
    error = new HttpError(400, "request body is not valid JSON");
  } else {
    error = mapPrismaError(err) ?? err;
  }

  if (error instanceof HttpError) {
    const body = { error: error.message };
    if (error.details) body.details = error.details;
    return res.status(error.status).json(body);
  }

  console.error(err); // log the real problem for developers
  res.status(500).json({ error: "internal server error" }); // never leak internals
}