import { http, HttpResponse } from 'msw'

export const externalHandlers = [
  http.get('https://polymarket.com/api/geoblock', () => {
    return HttpResponse.json({
      blocked: false,
      country: null,
      region: null,
    })
  }),
]
