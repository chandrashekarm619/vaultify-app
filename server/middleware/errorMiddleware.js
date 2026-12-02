export function notFound(req, res, next) {
  const err = new Error(`Route not found: ${req.originalUrl}`);
  err.statusCode = 404;
  next(err);
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error";

  if (err.code === "ERR_SQLITE_ERROR" && String(err.message).includes("UNIQUE")) {
    statusCode = 409;
    message = "An account with this email already exists.";
  }

  if (process.env.NODE_ENV !== "production" && statusCode >= 500) {
    console.error("[Vaultify Error]", err);
  }

  res.status(statusCode).json({
    message,
    ...(process.env.NODE_ENV === "development" && statusCode >= 500
      ? { stack: err.stack }
      : {}),
  });
}
