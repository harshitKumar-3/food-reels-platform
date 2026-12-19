const IMAGEKIT_ENDPOINT_ID = 'wi04rzp51';
const IMAGEKIT_HOST = 'ik.imagekit.io';
const IMAGEKIT_BASE_URL = `https://${IMAGEKIT_HOST}/${IMAGEKIT_ENDPOINT_ID}`;
const ORIG_TRANSFORM = 'tr:orig-true';

/**
 * Resolves a stored video URL or legacy relative path into a playable URL,
 * applying `tr:orig-true` for videos hosted on the configured ImageKit endpoint
 * so playback serves the original file without consuming video transformation quota.
 */
export const getVideoUrl = (video) => {
  if (typeof video !== 'string') return undefined;
  const trimmed = video.trim();
  if (!trimmed) return undefined;

  if (trimmed.startsWith('blob:') || trimmed.startsWith('data:')) {
    return trimmed;
  }

  const normalizedInput = trimmed.startsWith('//')
    ? `https:${trimmed}`
    : /^ik\.imagekit\.io\//i.test(trimmed)
      ? `https://${trimmed}`
      : trimmed;

  if (/^https?:\/\//i.test(normalizedInput)) {
    try {
      const parsed = new URL(normalizedInput);
      const endpointPrefix = `/${IMAGEKIT_ENDPOINT_ID}/`;

      if (
        parsed.hostname.toLowerCase() === IMAGEKIT_HOST &&
        parsed.pathname.startsWith(endpointPrefix)
      ) {
        const restPath = parsed.pathname.slice(endpointPrefix.length).replace(/^\/+/, '');
        if (!restPath) return trimmed;

        const segments = restPath.split('/');
        const firstSegment = segments[0] || '';
        const queryTr = parsed.searchParams.get('tr');
        const hasOrigQuery =
          typeof queryTr === 'string' && queryTr.split(',').includes('orig-true');
        const hasOrigSegment =
          firstSegment.startsWith('tr:') &&
          firstSegment.slice(3).split(',').includes('orig-true');

        if (hasOrigSegment || hasOrigQuery) {
          return parsed.toString();
        }

        const remainingPath = firstSegment.startsWith('tr:')
          ? segments.slice(1).join('/')
          : restPath;

        if (!remainingPath) return trimmed;

        parsed.pathname = `${endpointPrefix}${ORIG_TRANSFORM}/${remainingPath}`;
        return parsed.toString();
      }

      return trimmed;
    } catch {
      return trimmed;
    }
  }

  const cleanPath = trimmed.replace(/^\/+/, '');
  if (!cleanPath) return undefined;

  if (cleanPath.startsWith(`${ORIG_TRANSFORM}/`)) {
    return `${IMAGEKIT_BASE_URL}/${cleanPath}`;
  }

  return `${IMAGEKIT_BASE_URL}/${ORIG_TRANSFORM}/${cleanPath}`;
};
