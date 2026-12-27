import { HttpError } from "./HttpError.js";

export function parseId(value, name = "id") {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new HttpError(400, `${name} must be a positive integer`);
  }
  return id;
}