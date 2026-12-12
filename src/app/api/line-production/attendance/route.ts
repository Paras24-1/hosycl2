import { NextResponse } from 'next/server';

function toRad(deg: number) {
  return (deg * Math.PI) / 180;
}

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000; // Earth radius in meters
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      employee_name,
      type,
      employee_lat,
      employee_lng,
      factory_lat,
      factory_lng,
      radius_m = 100,
    } = body;

    if (!employee_name || !String(employee_name).trim()) {
      return NextResponse.json({ success: false, error: 'Employee name is required.' }, { status: 400 });
    }

    const eLat = Number(employee_lat);
    const eLng = Number(employee_lng);
    const fLat = Number(factory_lat);
    const fLng = Number(factory_lng);
    const allowedRadius = Math.max(10, Number(radius_m) || 100);

    if ([eLat, eLng, fLat, fLng].some((v) => Number.isNaN(v))) {
      return NextResponse.json(
        { success: false, error: 'Valid GPS coordinates are required for factory & employee.' },
        { status: 400 }
      );
    }

    const distance_m = Math.round(haversineMeters(eLat, eLng, fLat, fLng));

    if (distance_m > allowedRadius) {
      return NextResponse.json(
        {
          success: false,
          distance_m,
          allowed_radius_m: allowedRadius,
          error: `Outside factory radius! You are ${distance_m}m away (allowed: ${allowedRadius}m).`,
        },
        { status: 403 }
      );
    }

    const now = new Date();
    const timeStr = now.toTimeString().slice(0, 5);
    const dateStr = now.toISOString().slice(0, 10);

    return NextResponse.json({
      success: true,
      employee_name: String(employee_name).trim(),
      type: type === 'out' ? 'out' : 'in',
      distance_m,
      allowed_radius_m: allowedRadius,
      date: dateStr,
      time: timeStr,
      verified_at: now.toISOString(),
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
