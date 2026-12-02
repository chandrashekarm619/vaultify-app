export function notFound(req, res, next) {
  const err = new Error(`Route not found: ${req.originalUrl}`);
  err.statusCode = 404;
  next(err);
}

export function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error";

  if (err.name === "ValidationError") {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(", ");
  } else if (err.code === 11000) {
    statusCode = 409;
    message = "An account with this email already exists.";
  } else if (err.name === "CastError") {
    statusCode = 400;
    message = "Invalid identifier format.";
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
