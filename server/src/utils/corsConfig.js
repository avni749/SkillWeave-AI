export const normalizeOrigin = (origin) => {
  if (typeof origin !== 'string') return '';
  return origin.trim().replace(/\/+$/, '');
};

export const getAllowedOrigins = () => {
  const envOrigins = (process.env.CLIENT_URL || '')
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);

  return new Set(
    [
      'http://localhost:5173',
      'http://localhost:5174',
      'https://skillweave-ai-five.vercel.app',
      ...envOrigins,
    ].map(normalizeOrigin)
  );
};

export const corsOriginValidator = (origin, callback) => {
  if (!origin) {
    return callback(null, true);
  }

  const normalizedOrigin = normalizeOrigin(origin);
  if (getAllowedOrigins().has(normalizedOrigin)) {
    return callback(null, true);
  }

  const corsError = new Error('Not allowed by CORS');
  corsError.statusCode = 403;
  return callback(corsError);
};
