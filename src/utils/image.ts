const WIKIMEDIA_REDIRECT = 'commons.wikimedia.org/wiki/Special:Redirect/file/'

/**
 * Същата снимка от Wikimedia Commons, но в умален размер вместо оригинала
 * (оригиналите са до ~3 MB). Други адреси се връщат без промяна.
 */
export function optimizedImage(src: string, width = 960) {
  return src.includes(WIKIMEDIA_REDIRECT) && !src.includes('?') ? `${src}?width=${width}` : src
}

// Ширина на оригиналите в public/. До всеки има умалено копие *-800.jpeg (същата снимка).
const LOCAL_PHOTO_WIDTHS: Record<string, number> = {
  '/about-hero-ddd.jpeg': 1536,
  '/about-hero-treatment.jpeg': 1536,
  '/about-story-ddd.jpeg': 1536,
  '/about-hero.jpeg': 1448,
  '/about-team.jpeg': 1448,
  '/about-work.jpeg': 1086,
  '/work-outdoor.jpeg': 1512,
  '/work-apartment.jpeg': 1242,
  '/work-yard.jpeg': 998,
}

/** srcset за локалните снимки: 800 px копие за телефони, оригинал за големи екрани. */
export function localSrcSet(src: string) {
  const width = LOCAL_PHOTO_WIDTHS[src]
  return width ? `${src.replace(/\.jpeg$/, '-800.jpeg')} 800w, ${src} ${width}w` : undefined
}
