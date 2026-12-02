import { Router } from 'express';

const router = Router();

router.get('/', async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);

  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    return res.status(400).json({ error: 'Latitude and longitude are required.' });
  }

  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
      {
        headers: {
          'Accept-Language': 'en',
          'User-Agent': 'FieldForcePro/1.0 (+https://example.com)'
        }
      }
    );

    if (!response.ok) {
      const body = await response.text();
      return res.status(response.status).json({
        error: 'Reverse geocoding request failed.',
        details: body,
      });
    }

    const data = await response.json();
    return res.json(data);
  } catch (error) {
    console.error('[Geocode] Reverse lookup failed:', error);
    return res.status(502).json({ error: 'Reverse geocoding service unavailable.' });
  }
});

export default router;
