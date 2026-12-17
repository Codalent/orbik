import { log as defaultLog, toObjectId } from "@orbik/core";

import { AppError } from "../errors/appError.js";
import { MEMBER_ROLES } from "./workspaceAccess.js";

/**
 * Creates the way an extension adds somebody to a workspace without an invite. No route of core's
 * calls it: it is handed to extensions' routes as `http.workspaces.addMember`, for a deployment
 * that lets people join by some proof of its own, and that decides who may
 * (docs/architecture/extensions.md).
 *
 * @param {object} dependencies
 * @param {object} dependencies.workspaceRepository
 * @param {object} dependencies.memberRepository `workspace_members`
 * @param {object} dependencies.userRepository
 * @param {(subject: {ownerId: unknown, workspaceId: unknown}) => Promise<{maxMembersPerWorkspace: number|null}>} dependencies.limitsFor
 *   the owner's plan limits
 * @param {Function} [dependencies.logger]
 */
export function createWorkspaceMembershipService({ workspaceRepository, memberRepository, userRepository, limitsFor, logger = defaultLog }) {
  return {
    /**
     * Makes `userId` a member of the workspace `ownerId` owns, with `role`, as accepting an invite
     * would: the same member row, the same `maxMembersPerWorkspace` (a row made past the limit is
     * taken back, so of several racing past it the earliest are kept), and the workspace selected
     * for that account. Somebody who already belongs keeps the role they have; the owner is
     * answered as the owner and gets no row.
     *
     * `ownerId` is who the caller believes owns the workspace: when somebody else does, or it is
     * gone, nothing is added and it is `409 OWNER_CHANGED`.
     *
     * @param {{workspaceId: unknown, ownerId: unknown, userId: unknown, role?: string}} options
     * @returns {Promise<{workspace: {id: string}, role: string, added: boolean}>} `added` is false
     *   when they belonged already, or own it
     */
    async addMember({ workspaceId, ownerId, userId, role = "member" }) {
      if (!workspaceId || !ownerId || !userId) throw new TypeError("addMember needs workspaceId, ownerId and userId.");
      if (!MEMBER_ROLES.includes(role)) throw new TypeError(`addMember's role must be one of ${MEMBER_ROLES.join(", ")}.`);
      const workspace = await workspaceRepository.findOwnedById(ownerId, workspaceId);
      if (!workspace) {
        throw new AppError({ status: 409, code: "OWNER_CHANGED", message: "This workspace's owner has changed, or it no longer exists." });
      }
      const id = workspace._id.toHexString();
      if (String(ownerId) === String(userId)) return { workspace: { id }, role: "owner", added: false };
      if (!(await userRepository.findActiveById(userId))) {
        throw new AppError({ status: 404, code: "ACCOUNT_NOT_FOUND", message: "That account was not found." });
      }

      const { member, created } = await memberRepository.addIfAbsent({ workspaceId: workspace._id, userId, role, invitedBy: null });
      if (created) {
        const limit = (await limitsFor({ ownerId: toObjectId(ownerId), workspaceId: workspace._id })).maxMembersPerWorkspace;
        if (typeof limit === "number" && !(await memberRepository.isWithinLimit(workspace._id, ownerId, member._id, limit))) {
          await memberRepository.removeRow(member._id);
          throw new AppError({ status: 409, code: "MEMBER_LIMIT_REACHED", message: "This workspace has as many members as it may have." });
        }
        logger("info", "workspace.member_added", { workspaceId: id, memberId: String(userId), role: member.role });
      }
      await userRepository.setSelectedWorkspace(userId, workspace._id);
      return { workspace: { id }, role: member.role, added: created };
    },
  };
}
