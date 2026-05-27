import { prisma } from "../../prisma/prisma.js";

export const createTeamService = async ({ userId, name, tag, game }) => {
    if (!userId || !name || !tag || !game) throw new Error('userId, name, tag et game requis');

    const existing = await prisma.team.findFirst({
        where: {
            OR: [{ owner_id: userId }, { name }, { tag }]
        }
    });

    if (existing) throw new Error("Le user a déjà une team, ou le nom/tag est déjà pris");

    const team = await prisma.team.create({
        data: { owner_id: userId, name, tag, game }
    });

    return team;
};

export const findTeamService = async ({ teamId, userId }) => {
    if (!teamId && !userId) throw new Error('teamId ou userId requis');

    const team = teamId
        ? await prisma.team.findUnique({ where: { id: teamId } })
        : await prisma.team.findUnique({ where: { owner_id: userId } });

    if (!team) throw new Error('Team introuvable');

    return team;
};

export const updateTeamService = async ({ teamId, data }) => {
    if (!teamId) throw new Error("teamId requis");
    if (!data?.name && !data?.tag) throw new Error("Aucune donnée à modifier");

    const team = await prisma.team.update({
        where: { id: teamId },
        data: {
            ...(data?.name && { name: data.name }),
            ...(data?.tag  && { tag: data.tag }),
        }
    });

    return team;
};

export const deleteTeamService = async ({ teamId }) => {
    if (!teamId) throw new Error("teamId requis");

    const team = await prisma.team.delete({
        where: { id: teamId }
    });

    return team;
};