export function errorHandler(err, req, res, next) {
  console.error(err);
  const status = err.status || 500;
  // Below 500, err.message is always a message a controller deliberately
  // crafted for the client (validation errors, "not found", etc.) — safe
  // to return as-is. At or above 500 it's an unexpected exception (a raw
  // Prisma error, a TypeError, anything unhandled) whose message can
  // contain internal details — connection strings, file paths, query
  // fragments — that must never reach the client. Full detail still goes
  // to the server log above; the response stays generic.
  const message = status < 500 ? err.message || 'Server error' : 'Internal server error';
  res.status(status).json({ message });
}
