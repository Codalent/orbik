import { KNOWLEDGE_AGENT_SLUG, toObjectId } from "@orbik/core";

import { readNewWorkspace } from "../validators/workspaceValidators.js";
import { validationError } from "../validators/shared.js";

/**
 * Creates what makes a workspace for an account and sets its setup going without anybody being
 * signed in. No route of core's calls it: it is handed to extensions' routes as
 * `http.workspaces.create`, `http.workspaces.startFirstCrawl` and `http.workspaces.startSetup`, for
 * a deployment that prepares workspaces for people, and that decides who may ask
 * (docs/architecture/extensions.md).
 *
 * Nothing here is another way to do anything: each step is the service behind the web app's own
 * button, called as the account it is done for, so every rule of theirs (the account is active,
 * its role, the plan's limits, the crawl budget) holds here too.
 *
 * @param {object} dependencies
 * @param {object} dependencies.workspaceService
 * @param {object} dependencies.crawlService
 * @param {object} dependencies.libraryService
 * @param {object} dependencies.agentSetupService
 */
export function createWorkspaceProvisioningService({ workspaceService, crawlService, libraryService, agentSetupService }) {
  /** Asks for the website's first crawl, unless its crawl is set up already. Says whether it did. */
  async function askForFirstCrawl(caller) {
    const { site } = await crawlService.getOverview(caller);
    if (site) return false;
    await crawlService.saveSite({ ...caller, settings: {} });
    return true;
  }

  return {
    /**
     * Makes a workspace owned by `userId`, as `POST /v1/workspaces` does: the same rules for the
     * name, the website and the key, `maxWorkspaces` included, and the same `workspace.created`.
     * It becomes that account's selected workspace. The same key again answers the workspace it
     * made, with `created: false`.
     *
     * @param {{userId: unknown, name: string, websiteUrl: string, idempotencyKey: string}} options
     */
    async create({ userId, ...details }) {
      const { fields, value } = readNewWorkspace(details);
      if (fields.length) throw validationError(fields);
      const { workspace, created } = await workspaceService.create({ userId: toObjectId(userId), ...value });
      return { workspace, created };
    },

    /**
     * Asks for the website's first crawl and nothing else, as Home's **Start first crawl** does:
     * from the workspace's website, with the settings it offers by default. A crawl already set up
     * is left as it was (`started: false`). Refused (`CRAWL_NOT_INCLUDED`, `CRAWL_BUDGET_SPENT`)
     * when the plan has no pages for it.
     *
     * @param {{userId: unknown, workspaceId: unknown}} options `userId` needs the member role
     * @returns {Promise<{started: boolean}>}
     */
    async startFirstCrawl({ userId, workspaceId }) {
      return { started: await askForFirstCrawl({ userId: toObjectId(userId), workspaceId: String(workspaceId) }) };
    },

    /**
     * Does the steps of a workspace's setup that Home asks a person for, with what Home offers by
     * default: the website's first crawl is asked for, the standard Library folders are chosen and
     * the knowledge agent is set to work, so the Library is written once the crawl is in.
     *
     * A step already done is left as it was: a start address or folders somebody chose are kept,
     * and so is a rebuild waiting for somebody's choice. So it can be called again after a failure,
     * and finishes what was left. The crawl comes first, and is refused (`CRAWL_NOT_INCLUDED`,
     * `CRAWL_BUDGET_SPENT`) when the plan has no pages for it, before anything else is done.
     *
     * @param {{userId: unknown, workspaceId: unknown}} options `userId` needs the member role
     */
    async startSetup({ userId, workspaceId }) {
      // The account as a signed-in request gives it, since it is recorded as who did each step.
      const caller = { userId: toObjectId(userId), workspaceId: String(workspaceId) };
      await askForFirstCrawl(caller);
      const { structure } = await libraryService.getStructure(caller);
      if (structure.reason === "first") await libraryService.chooseStructure({ ...caller, groups: structure.defaults });
      const { setup } = await agentSetupService.getSetup({ ...caller, agentSlug: KNOWLEDGE_AGENT_SLUG });
      if (!setup?.working) await agentSetupService.setWorking({ ...caller, agentSlug: KNOWLEDGE_AGENT_SLUG, working: true });
    },
  };
}
