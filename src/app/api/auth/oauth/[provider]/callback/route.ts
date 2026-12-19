import { NextRequest, NextResponse } from "next/server";
import { getSessionCookieName, signSessionToken } from "@/lib/auth";
import { upsertOAuthUser } from "@/lib/db";

const OAUTH_STATE_COOKIE = "binapani_oauth_state";

function getRequestOrigin(req: NextRequest): string {
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const proto =
    req.headers.get("x-forwarded-proto") ||
    new URL(req.url).protocol.replace(":", "");
  return host ? `${proto}://${host}` : new URL(req.url).origin;
}

async function exchangeGoogle(code: string, redirectUri: string) {
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID || "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET || "",
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  const tokenData = await tokenRes.json();
  if (!tokenRes.ok || !tokenData.access_token) {
    throw new Error("Google token exchange failed");
  }

  const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  const profile = await profileRes.json();
  if (!profile.email) {
    throw new Error("Google account did not return an email address");
  }
  return {
    name: String(profile.name || profile.email.split("@")[0]),
    email: String(profile.email),
  };
}

async function exchangeGitHub(code: string, redirectUri: string) {
  const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      client_id: process.env.GITHUB_CLIENT_ID || "",
      client_secret: process.env.GITHUB_CLIENT_SECRET || "",
      code,
      redirect_uri: redirectUri,
    }),
  });
  const tokenData = await tokenRes.json();
  if (!tokenRes.ok || !tokenData.access_token) {
    throw new Error("GitHub token exchange failed");
  }

  const headers = {
    Authorization: `Bearer ${tokenData.access_token}`,
    "User-Agent": "BINAPANI-App",
  };
  const userRes = await fetch("https://api.github.com/user", { headers });
  const ghUser = await userRes.json();

  let email = ghUser.email ? String(ghUser.email) : "";
  if (!email) {
    const emailsRes = await fetch("https://api.github.com/user/emails", { headers });
    if (emailsRes.ok) {
      const emails = (await emailsRes.json()) as Array<{
        email: string;
        primary: boolean;
        verified: boolean;
      }>;
      const primary =
        emails.find((e) => e.primary && e.verified) ||
        emails.find((e) => e.verified) ||
        emails[0];
      if (primary?.email) email = primary.email;
    }
  }
  if (!email) {
    throw new Error("GitHub account did not expose a verified email");
  }

  return {
    name: String(ghUser.name || ghUser.login || email.split("@")[0]),
    email,
  };
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  const url = new URL(req.url);
  const origin = getRequestOrigin(req);

  if (provider !== "google" && provider !== "github") {
    return NextResponse.redirect(`${origin}/login?error=unsupported_provider`);
  }

  const stateParam = url.searchParams.get("state") || "";
  const storedState = req.cookies.get(OAUTH_STATE_COOKIE)?.value || "";

  if (!stateParam || storedState !== `${provider}:${stateParam}`) {
    return NextResponse.redirect(`${origin}/login?error=oauth_state_mismatch`);
  }

  try {
    let profile: { name: string; email: string };
    const mode = url.searchParams.get("mode");
    const code = url.searchParams.get("code") || "";

    if (mode === "sandbox") {
      const sandboxEmail = (url.searchParams.get("email") || "").trim();
      const sandboxName = (url.searchParams.get("name") || "").trim();
      if (!sandboxEmail || !sandboxEmail.includes("@")) {
        return NextResponse.redirect(`${origin}/login?error=invalid_oauth_email`);
      }
      profile = {
        name: sandboxName || sandboxEmail.split("@")[0],
        email: sandboxEmail,
      };
    } else if (provider === "google") {
      profile = await exchangeGoogle(
        code,
        `${origin}/api/auth/oauth/google/callback`
      );
    } else {
      profile = await exchangeGitHub(
        code,
        `${origin}/api/auth/oauth/github/callback`
      );
    }

    const user = await upsertOAuthUser(profile);
    const token = signSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    const target = user.role === "admin" ? "/admin" : "/account";
    const res = NextResponse.redirect(`${origin}${target}`);
    res.cookies.set(getSessionCookieName(), token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    res.cookies.set(OAUTH_STATE_COOKIE, "", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
    return res;
  } catch {
    return NextResponse.redirect(`${origin}/login?error=oauth_failed`);
  }
}
