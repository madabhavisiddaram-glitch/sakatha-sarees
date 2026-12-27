export class HttpError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export function assertValid(fields) {
  const messages = Object.values(fields);
  if (messages.length) throw new HttpError(400, messages[0], fields);
}

export function errorHandler(err, _req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message, fields: err.fields });
  }
  if (err.name === 'MulterError') {
    const message =
      err.code === 'LIMIT_FILE_SIZE' ? 'Each photo must be 5 MB or smaller.' : 'Upload up to 3 photos at a time.';
    return res.status(400).json({ message });
  }
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'That is too large to send.' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'The request could not be read.' });

  console.error(err);
  res.status(500).json({ message: 'Something went wrong. Please try again.' });
}
