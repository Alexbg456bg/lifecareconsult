const WIKIMEDIA_REDIRECT = 'commons.wikimedia.org/wiki/Special:Redirect/file/'

/**
 * Същата снимка от Wikimedia Commons, но в умален размер вместо оригинала
 * (оригиналите са до ~3 MB). Други адреси се връщат без промяна.
 */
export function optimizedImage(src: string, width = 960) {
  return src.includes(WIKIMEDIA_REDIRECT) && !src.includes('?') ? `${src}?width=${width}` : src
}
