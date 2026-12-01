import { log as defaultLog } from "@orbik/core";

import { AppError } from "../errors/appError.js";

/**
 * Creates the one way a workspace's owner changes. No route of core's calls it: it is handed to
 * extensions' routes as `http.workspaces.transferOwnership`, for a deployment that lets a
 * workspace change hands, and that decides who may ask (docs/architecture/extensions.md).
 *
 * @param {object} dependencies
 * @param {object} dependencies.workspaceRepository
 * @param {object} dependencies.memberRepository `workspace_members`
 * @param {object} dependencies.inviteRepository `workspace_invites`
 * @param {object} dependencies.userRepository
 * @param {object} dependencies.credentialRelease `mcp/credentialRelease.js`
 * @param {{emit: Function, forgetLimits: Function}} dependencies.extensions
 * @param {Function} [dependencies.logger]
 */
export function createWorkspaceOwnershipService({
  workspaceRepository,
  memberRepository,
  inviteRepository,
  userRepository,
  credentialRelease,
  extensions,
  logger = defaultLog,
}) {
  return {
    /**
     * Makes `toUserId` the owner of a workspace `fromUserId` owns. Everything in the workspace
     * stays, its other members included. The previous owner keeps no access: they get no member
     * row, the invites they issued are revoked, and their MCP tokens and OAuth grants let go of
     * the workspace, as when a member is removed.
     *
     * The change itself is one conditional write naming the owner it is taken from, so of two
     * transfers racing one succeeds and the other is `409 OWNER_CHANGED`. Everything else can be
     * repeated: the same call made again, after a failure half way, finds the new owner in place
     * and finishes the rest. Only the call that changed the owner emits
     * `workspace.owner.changed`, so a caller that must not miss it acts on the result instead.
     *
     * `maxWorkspaces` is not asked: the deployment calling this decides whether the new owner may
     * have the workspace.
     *
     * @param {{workspaceId: unknown, fromUserId: unknown, toUserId: unknown}} options
     * @returns {Promise<{workspace: {id: string, name: string, websiteUrl: string|null,
     *   ownerId: string}, transferred: boolean}>} `transferred` is false when `toUserId` owned it
     *   already
     */
    async transferOwnership({ workspaceId, fromUserId, toUserId }) {
      if (!workspaceId || !fromUserId || !toUserId || String(fromUserId) === String(toUserId)) {
        throw new TypeError("transferOwnership needs workspaceId, and two different accounts: fromUserId and toUserId.");
      }
      const newOwner = await userRepository.findActiveById(toUserId);
      if (!newOwner) throw new AppError({ status: 404, code: "ACCOUNT_NOT_FOUND", message: "That account was not found." });

      let workspace;
      try {
        workspace = await workspaceRepository.changeOwner(workspaceId, fromUserId, toUserId);
      } catch (error) {
        // The unique (ownerId, creationKey) index: the new owner made a workspace with the same key.
        if (error.code !== 11000) throw error;
        throw new AppError({ status: 409, code: "OWNER_CHANGE_CONFLICT", message: "This workspace cannot be given to that account." });
      }
      const transferred = Boolean(workspace);
      if (!workspace) workspace = await workspaceRepository.findOwnedById(toUserId, workspaceId);
      if (!workspace) {
        throw new AppError({ status: 409, code: "OWNER_CHANGED", message: "This workspace's owner has changed, or it no longer exists." });
      }

      // An owner has no member row. The new owner's, if they were a member, has nothing left to
      // say, and a stray one of the previous owner's would now let them back in.
      await memberRepository.remove(workspace._id, fromUserId);
      await memberRepository.remove(workspace._id, toUserId);
      const invitesRevoked = await inviteRepository.revokePendingByInviter(workspace._id, fromUserId);
      await credentialRelease.release({ userId: fromUserId, workspaceId: workspace._id });
      // The previous owner's own selection of it is repaired the next time they list workspaces.
      await userRepository.setSelectedWorkspace(toUserId, workspace._id);
      extensions.forgetLimits({ workspaceId: workspace._id });

      const summary = {
        id: workspace._id.toHexString(),
        name: workspace.name,
        websiteUrl: workspace.websiteUrl ?? null,
        ownerId: String(toUserId),
      };
      if (transferred) {
        logger("info", "workspace.owner_changed", { workspaceId: summary.id, from: String(fromUserId), to: summary.ownerId, invitesRevoked });
        await extensions.emit("workspace.owner.changed", { workspace: summary, previousOwnerId: String(fromUserId) });
      }
      return { workspace: summary, transferred };
    },
  };
}
