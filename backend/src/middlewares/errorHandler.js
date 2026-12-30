const errorHandler = (error, req, res, next) => {
  const isDuplicateKeyError = error?.code === 11000;
  const isMalformedBody = error?.type === 'entity.parse.failed';
  const isValidationError =
    error?.name === 'ValidationError' || error?.name === 'CastError';
  const errorStatus = Number(error?.status || error?.statusCode);
  const responseStatus = res.statusCode >= 400 && res.statusCode < 600
    ? res.statusCode
    : null;

  let statusCode = 500;
  if (isDuplicateKeyError) {
    statusCode = 409;
  } else if (isMalformedBody || isValidationError) {
    statusCode = 400;
  } else if (errorStatus >= 400 && errorStatus < 500) {
    statusCode = errorStatus;
  } else if (responseStatus) {
    statusCode = responseStatus;
  }

  let message = 'Request failed';
  if (statusCode === 404) {
    message = 'Not Found';
  } else if (isMalformedBody) {
    message = 'Malformed request body';
  } else if (isValidationError) {
    message = 'Invalid request data';
  } else if (isDuplicateKeyError) {
    message = 'A record with the provided value already exists';
  } else if (statusCode === 413) {
    message = 'Request body is too large';
  }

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
