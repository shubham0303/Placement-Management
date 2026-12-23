import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import {
  attachSessionCookie,
  hashPassword,
  signSessionToken,
} from "@/lib/auth";
import { User } from "@/models";
import type { UserRole } from "@/types";

const ALLOWED_ROLES: UserRole[] = ["student", "recruiter", "admin"];

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      name?: unknown;
      email?: unknown;
      password?: unknown;
      role?: unknown;
      adminCode?: unknown;
    };

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const role = typeof body.role === "string" ? (body.role as UserRole) : null;
    const adminCode =
      typeof body.adminCode === "string" ? body.adminCode.trim() : "";

    if (!name || !email || !password || !role) {
      return NextResponse.json(
        { error: "Name, email, password, and role are required." },
        { status: 400 }
      );
    }

    if (!ALLOWED_ROLES.includes(role)) {
      return NextResponse.json(
        { error: "Invalid role selected." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters long." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Allow first admin bootstrap freely; subsequent admins require ADMIN_REGISTRATION_CODE
    if (role === "admin") {
      const existingAdmin = await User.exists({ role: "admin" });
      if (existingAdmin) {
        const expectedCode = process.env.ADMIN_REGISTRATION_CODE;
        if (!expectedCode || adminCode !== expectedCode) {
          return NextResponse.json(
            {
              error:
                "An Admin already exists. Provide a valid Admin Registration Code.",
            },
            { status: 403 }
          );
        }
      }
    }

    const existingUser = await User.findOne({ email }).lean();
    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const createdUser = await User.create({
      name,
      email,
      passwordHash,
      role,
    });

    const userId = createdUser._id.toString();
    const token = await signSessionToken({
      userId,
      email: createdUser.email,
      name: createdUser.name,
      role: createdUser.role,
    });

    const response = NextResponse.json(
      {
        user: {
          id: userId,
          name: createdUser.name,
          email: createdUser.email,
          role: createdUser.role,
        },
      },
      { status: 201 }
    );
    attachSessionCookie(response, token);
    return response;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Registration failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
