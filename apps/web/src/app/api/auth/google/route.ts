import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "#/features/accounts/session";
import { CloudOAuthService } from "#/features/cloud-storage/cloud-oauth.service";
import { generateOAuthState } from "#/features/cloud-storage/oauth-state";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.redirect(new URL("/login", request.url));

    if (!CloudOAuthService.isGoogleDriveConfigured()) {
      return NextResponse.redirect(new URL("/account?error=drive-not-configured", request.url));
    }

    const state = generateOAuthState();
    const origin = new URL(request.url).origin;
    const redirectUri = `${origin}/api/auth/google/callback`;

    const authUrl = CloudOAuthService.getGoogleAuthUrl(redirectUri, state);

    const response = NextResponse.redirect(authUrl);
    response.cookies.set("drive_oauth_state", state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 10 * 60,
      path: "/",
    });
    return response;
  } catch (error) {
    console.error("GET /api/auth/google error:", error);
    return NextResponse.redirect(new URL("/account?error=drive-oauth", new URL(request.url).origin));
  }
}
