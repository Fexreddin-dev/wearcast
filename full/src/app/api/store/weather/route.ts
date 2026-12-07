import type { NextRequest } from "next/server";
import { getWeather } from "@/lib/wardrobe/weather";

/** Public, optional weather for "pick by weather" (no account needed). Only a city name is sent, never user data. */
export async function GET(request: NextRequest) {
  const city = (request.nextUrl.searchParams.get("city") || "Baku").trim().slice(0, 60);
  try {
    const w = await getWeather(city);
    const temp = Math.round((w.morning.temp + w.afternoon.temp + w.evening.temp) / 3);
    return Response.json({ city: w.city, temp, rain: Math.max(w.morning.rain, w.afternoon.rain, w.evening.rain) });
  } catch {
    return Response.json({ error: "weather" }, { status: 503 });
  }
}
