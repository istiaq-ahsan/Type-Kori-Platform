import crypto from "node:crypto";
import { prisma } from "../../lib/prisma.js";
import { hashPassword, verifyPassword } from "../../lib/password.js";
import { signAccessToken } from "../../lib/jwt.js";
import { createRefreshToken, hashToken } from "../../lib/tokens.js";
import { verifyGoogleIdToken } from "../../lib/google.js";

const REFRESH_TOKEN_DAYS = 30;

function setRefreshCookie(response, token) {
  response.cookie("refresh_token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
    maxAge: REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000,
  });
}

function setCsrfCookie(response) {
  const token = crypto.randomBytes(32).toString("base64url");
  response.cookie("csrf", token, {
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
    maxAge: REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000,
  });
  return token;
}

async function issueTokens(response, user) {
  const refreshToken = createRefreshToken();
  const familyId = crypto.randomUUID();
  const expiresAt = new Date(
    Date.now() + REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000,
  );

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      familyId,
      tokenHash: hashToken(refreshToken),
      expiresAt,
    },
  });

  setRefreshCookie(response, refreshToken);
  const csrfToken = setCsrfCookie(response);

  return {
    accessToken: signAccessToken(user),
    csrfToken,
  };
}

async function rotateRefreshToken(response, token) {
  const tokenHash = hashToken(token);
  const storedToken = await prisma.refreshToken.findUnique({
    where: { tokenHash },
  });

  if (!storedToken) {
    throw new Error("Invalid refresh token");
  }

  if (storedToken.revokedAt) {
    await prisma.refreshToken.updateMany({
      where: { userId: storedToken.userId },
      data: { revokedAt: new Date() },
    });
    throw new Error("Refresh token reuse detected");
  }

  if (storedToken.expiresAt <= new Date()) {
    throw new Error("Refresh token expired");
  }

  const replacement = createRefreshToken();
  const expiresAt = new Date(
    Date.now() + REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000,
  );
  const nextHash = hashToken(replacement);

  await prisma.$transaction(async (transaction) => {
    await transaction.refreshToken.update({
      where: { id: storedToken.id },
      data: { revokedAt: new Date(), replacedBy: nextHash },
    });
    await transaction.refreshToken.create({
      data: {
        userId: storedToken.userId,
        familyId: storedToken.familyId,
        tokenHash: nextHash,
        expiresAt,
      },
    });
  });

  setRefreshCookie(response, replacement);
  const csrfToken = setCsrfCookie(response);
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: storedToken.userId },
  });

  return {
    accessToken: signAccessToken(user),
    csrfToken,
  };
}

export async function register(request, response) {
  const existingUser = await prisma.user.findUnique({
    where: { email: request.validated.email },
  });

  if (existingUser) {
    response.status(409).json({ error: "Email is already registered" });
    return;
  }

  const user = await prisma.user.create({
    data: {
      name: request.validated.name,
      email: request.validated.email,
      passwordHash: await hashPassword(request.validated.password),
    },
  });

  response.status(201).json(await issueTokens(response, user));
}

export async function login(request, response) {
  const user = await prisma.user.findUnique({
    where: { email: request.validated.email },
  });

  if (!user?.passwordHash ||
      !(await verifyPassword(user.passwordHash, request.validated.password))) {
    response.status(401).json({ error: "Invalid email or password" });
    return;
  }

  response.json(await issueTokens(response, user));
}

export async function google(request, response) {
  const googleUser = await verifyGoogleIdToken(request.validated.idToken);
  let user = await prisma.user.findUnique({
    where: { googleId: googleUser.googleId },
  });

  if (!user) {
    const existingEmailUser = await prisma.user.findUnique({
      where: { email: googleUser.email },
    });

    if (existingEmailUser) {
      response.status(409).json({
        error:
          "This email already uses password sign-in. Sign in with your password.",
      });
      return;
    }

    user = await prisma.user.create({
      data: {
        name: googleUser.name,
        email: googleUser.email,
        googleId: googleUser.googleId,
        emailVerified: true,
      },
    });
  }

  response.json(await issueTokens(response, user));
}

export async function refresh(request, response) {
  const token = request.cookies.refresh_token;

  if (!token) {
    response.status(401).json({ error: "Refresh token required" });
    return;
  }

  try {
    response.json(await rotateRefreshToken(response, token));
  } catch (error) {
    const storedToken = await prisma.refreshToken.findUnique({
      where: { tokenHash: hashToken(token) },
    });

    if (storedToken?.revokedAt) {
      await prisma.refreshToken.updateMany({
        where: { userId: storedToken.userId },
        data: { revokedAt: new Date() },
      });
    }

    response.clearCookie("refresh_token", { path: "/api/auth" });
    response.clearCookie("csrf", { path: "/api/auth" });
    response.status(401).json({ error: error.message });
  }
}

export async function logout(request, response) {
  const token = request.cookies.refresh_token;

  if (token) {
    const storedToken = await prisma.refreshToken.findUnique({
      where: { tokenHash: hashToken(token) },
    });

    if (storedToken && !storedToken.revokedAt) {
      await prisma.refreshToken.updateMany({
        where: {
          userId: storedToken.userId,
          familyId: storedToken.familyId,
        },
        data: { revokedAt: new Date() },
      });
    }
  }

  response.clearCookie("refresh_token", { path: "/api/auth" });
  response.clearCookie("csrf", { path: "/api/auth" });
  response.status(204).end();
}
