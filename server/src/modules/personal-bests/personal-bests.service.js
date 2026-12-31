import { prisma } from "../../lib/prisma.js";

export async function getPersonalBest(request, response) {
  const { mode, length, contentType } = request.validated;
  const modeKey = `${mode}:${length}:${contentType}`;
  const personalBest = await prisma.personalBest.findUnique({
    where: {
      userId_mode: {
        userId: request.user.sub,
        mode: modeKey,
      },
    },
  });

  response.json(personalBest);
}
