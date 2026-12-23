// Vercel derives both values from the request. This never reads the visitor's IP address.
export function GET(request) {
  const place = {};
  const country = request.headers.get("x-vercel-ip-country");
  if (country) place.country = country;
  try {
    const city = decodeURIComponent(request.headers.get("x-vercel-ip-city") ?? "");
    if (city) place.city = city;
  } catch {
    // A badly encoded city is left out.
  }
  return Response.json(place, { headers: { "Cache-Control": "no-store" } });
}
