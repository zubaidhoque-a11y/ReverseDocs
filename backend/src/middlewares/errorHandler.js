const errorHandler = (error, req, res, next) => {
  const statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  const message = statusCode === 404 ? 'Not Found' : 'Request failed';

  if (statusCode >= 500) {
    const errorName = error instanceof Error ? error.name : 'UnknownError';
    console.error(`Request failed with status ${statusCode} (${errorName}).`);
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
};

module.exports = errorHandler;
