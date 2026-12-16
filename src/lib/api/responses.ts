import { NextResponse } from "next/server";

export function apiErrorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export function apiJsonResponse<T>(payload: T, status = 200) {
  return NextResponse.json(payload, { status });
}
