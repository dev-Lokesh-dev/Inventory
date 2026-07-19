export function errorHandler(err, req, res, _next) {
  console.error(err);

  if (err.code === 11000) {
    return res.status(409).json({ message: "That value is already in use." });
  }

  if (err.name === "ValidationError") {
    return res.status(400).json({ message: err.message });
  }

  const status = err.status || 500;
  const message =
    status === 500 ? "Something went wrong. Try again." : err.message;

  res.status(status).json({ message });
}

export function notFound(req, res) {
  res.status(404).json({ message: "Not found." });
}
