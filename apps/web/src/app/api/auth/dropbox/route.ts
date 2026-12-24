import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "#/features/accounts/session";
import { CloudOAuthService } from "#/features/cloud-storage/cloud-oauth.service";
import { generateOAuthState } from "#/features/cloud-storage/oauth-state";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.redirect(new URL("/login", request.url));

    if (!CloudOAuthService.isDropboxConfigured()) {
      return NextResponse.redirect(new URL("/account?error=dropbox-not-configured", request.url));
    }

    const state = generateOAuthState();
    const origin = new URL(request.url).origin;
    const redirectUri = `${origin}/api/auth/dropbox/callback`;

    const authUrl = CloudOAuthService.getDropboxAuthUrl(redirectUri, state);

    const response = NextResponse.redirect(authUrl);
    response.cookies.set("dropbox_oauth_state", state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 10 * 60,
      path: "/",
    });
    return response;
  } catch (error) {
    console.error("GET /api/auth/dropbox error:", error);
    return NextResponse.redirect(new URL("/account?error=dropbox-oauth", new URL(request.url).origin));
  }
}
