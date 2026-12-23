import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";

/**
 * Health check endpoint. Pass ?checkDb=true to test the MongoDB connection.
 */
export async function GET(request: NextRequest) {
  const checkDb = request.nextUrl.searchParams.get("checkDb") === "true";

  if (!checkDb) {
    return NextResponse.json({
      status: "ok",
      service: "placement-management",
      step: 2,
      databaseConfigured: Boolean(process.env.MONGODB_URI),
    });
  }

  if (!process.env.MONGODB_URI) {
    return NextResponse.json(
      {
        status: "error",
        database: "not_configured",
        message: "MONGODB_URI is not set in .env.local",
      },
      { status: 503 }
    );
  }

  try {
    const conn = await connectToDatabase();
    return NextResponse.json({
      status: "ok",
      database: "connected",
      readyState: conn.connection.readyState,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Database connection failed";
    return NextResponse.json(
      {
        status: "error",
        database: "disconnected",
        message,
      },
      { status: 500 }
    );
  }
}
