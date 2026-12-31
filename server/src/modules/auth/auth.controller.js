import { prisma } from "../../lib/prisma.js";
import * as authValidation from "./auth.validation.js";
import * as authService from "./auth.service.js";

function validate(schema, request, response) {
  const result = schema.safeParse(request.body);

  if (!result.success) {
    response.status(400).json({
      error: "Invalid request",
      details: result.error.flatten(),
    });
    return null;
  }

  request.validated = result.data;
  return result.data;
}

export function register(request, response, next) {
  if (!validate(authValidation.registerSchema, request, response)) {
    return;
  }
  authService.register(request, response).catch(next);
}

export function login(request, response, next) {
  if (!validate(authValidation.loginSchema, request, response)) {
    return;
  }
  authService.login(request, response).catch(next);
}

export function google(request, response, next) {
  if (!validate(authValidation.googleSchema, request, response)) {
    return;
  }
  authService.google(request, response).catch(next);
}

export function refresh(request, response, next) {
  authService.refresh(request, response).catch(next);
}

export function logout(request, response, next) {
  authService.logout(request, response).catch(next);
}

export async function me(request, response, next) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: request.user.sub },
    });

    if (!user) {
      response.status(404).json({ error: "User not found" });
      return;
    }

    response.json({
      id: user.id,
      name: user.name,
      email: user.email,
      googleId: user.googleId,
      emailVerified: user.emailVerified,
    });
  } catch (error) {
    next(error);
  }
}
