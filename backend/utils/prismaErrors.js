import { HttpError } from "./HttpError.js";

export function mapPrismaError(err) {
  if (err?.code === "P2002") {
    return new HttpError(409, "a record with this value already exists");
  }
  if (err?.code === "P2025") {
    return new HttpError(404, "record not found");
  }
  return null;
}