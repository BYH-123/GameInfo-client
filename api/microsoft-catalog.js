// Fetch the public Korean PC catalog from a second deployment region.
export default async function handler(_request, response) {
  try {
    const upstream = await fetch('https://www.microsoft.com/ko-kr/store/deals/games/pc', {
      signal: AbortSignal.timeout(12000),
    });
    if (!upstream.ok) throw new Error('Store unavailable');
    const html = await upstream.text();
    const script = html.match(/<script\b[^>]*>\s*window\.__List__\s*=\s*([\s\S]*?)\s*;?\s*<\/script>/i);
    if (!script) throw new Error('Missing catalog');
    const { baseParams, cards, error, offset, totalProducts } = JSON.parse(script[1]);
    if (error || !Array.isArray(cards)) throw new Error('Invalid catalog');
    response.setHeader('Cache-Control', 'public, s-maxage=3600');
    response.status(200).json({
      baseParams, offset, totalProducts, checkedAt: new Date().toISOString(),
      cards: cards.map(({ productId, title, price, pdpUri, image, inStock }) =>
        ({ productId, title, price, pdpUri, image, inStock })),
    });
  } catch {
    response.status(502).json({ error: 'Microsoft Store catalog unavailable' });
  }
}
