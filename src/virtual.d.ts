declare module 'virtual:miniatures' {
  const urls: Record<import('./games/catalog').GameId, string>
  export default urls
}
