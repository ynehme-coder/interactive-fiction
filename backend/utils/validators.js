import { HttpError } from "./HttpError.js";

export function checkString(errors, field, value, { required = false, nonEmpty = required, max }) {
  if (value === undefined) {
    if (required) errors[field] = "is required";
    return;
  }
  if (typeof value !== "string") {
    errors[field] = "must be a string";
    return;
  }
  const length = value.trim().length;
  if (nonEmpty && length === 0) {
    errors[field] = required ? "is required" : "must not be empty";
    return;
  }
  if (length > max) errors[field] = `must be at most ${max} characters`;
}

export function checkBoolean(errors, field, value) {
  if (value !== undefined && typeof value !== "boolean") {
    errors[field] = "must be true or false";
  }
}

export function throwIfErrors(errors) {
  if (Object.keys(errors).length > 0) {
    throw new HttpError(400, "validation failed", errors);
  }
}