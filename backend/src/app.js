import express from "express";

import { correlationId, errorHandler, notFound } from "./middleware/errors.js";
import { applySecurityMiddleware, DEVBAR_PATH } from "./middleware/security.js";
import { createSessionMiddleware } from "./middleware/session.js";
import { createCsrfProtection } from "./middleware/csrf.js";
import { createAgentSetupStore, createAiCallLog, getAgentCollections, getCollections, log } from "@orbik/core";
import { createUserRepository } from "./repositories/userRepository.js";
import { createWorkspaceRepository } from "./repositories/workspaceRepository.js";
import { createAuthService, signInSession } from "./services/authService.js";
import { createAuthRouter } from "./routes/authRoutes.js";
import { createGoogleSignInService } from "./services/googleSignInService.js";
import { createGoogleSignInRouter } from "./routes/googleSignInRoutes.js";
import { createWorkspaceService } from "./services/workspaceService.js";
import { createWorkspaceMembershipService } from "./services/workspaceMembershipService.js";
import { createWorkspaceOwnershipService } from "./services/workspaceOwnershipService.js";
import { createWorkspaceProvisioningService } from "./services/workspaceProvisioningService.js";
import { createWorkspaceRouter } from "./routes/workspaceRoutes.js";
import { createWorkspaceErasureRepository } from "./repositories/workspaceErasureRepository.js";
import { createCrawlRepository } from "./repositories/crawlRepository.js";
import { createCrawlService } from "./services/crawlService.js";
import { createCrawlRouter } from "./routes/crawlRoutes.js";
import { createSourceRepository } from "./repositories/sourceRepository.js";
import { createSourceService } from "./services/sourceService.js";
import { createPageProbe } from "./services/pageProbe.js";
import { createSourceRouter } from "./routes/sourceRoutes.js";
import { createHealthRouter } from "./routes/healthRoutes.js";
import { createRunRepository } from "./repositories/runRepository.js";
import { createAgentScheduleRepository } from "./repositories/agentScheduleRepository.js";
import { createRunService } from "./services/runService.js";
import { createRunRouter } from "./routes/runRoutes.js";
import { createAiCallRouter } from "./routes/aiCallRoutes.js";
import { createActivityRouter } from "./routes/activityRoutes.js";
import { createActivityService } from "./services/activityService.js";
import { createAiCallRepository } from "./repositories/aiCallRepository.js";
import { createAiCallService } from "./services/aiCallService.js";
import { createAgentSetupService } from "./services/agentSetupService.js";
import { createAgentSetupRouter } from "./routes/agentSetupRoutes.js";
import { createAiModelRouter } from "./routes/aiModelRoutes.js";
import { createModelService } from "./services/modelService.js";
import { createKnowledgeRepository } from "./repositories/knowledgeRepository.js";
import { createKnowledgeService } from "./services/knowledgeService.js";
import { createKnowledgeRouter } from "./routes/knowledgeRoutes.js";
import { createLibraryService } from "./services/libraryService.js";
import { createLibraryRouter } from "./routes/libraryRoutes.js";
import { createConversationRepository } from "./repositories/conversationRepository.js";
import { createConversationService } from "./services/conversationService.js";
import { createConversationRouter } from "./routes/conversationRoutes.js";
import { createMcpTokenRepository } from "./mcp/mcpTokenRepository.js";
import { createMcpTokenService } from "./mcp/mcpTokenService.js";
import { createMcpTokenRouter } from "./routes/mcpTokenRoutes.js";
import { createMcpService } from "./mcp/mcpService.js";
import { createMcpRouter } from "./mcp/mcpRoutes.js";
import { createMcpCallLog } from "./mcp/mcpCallLog.js";
import { createMcpUsageService } from "./services/mcpUsageService.js";
import { createOauthRepository } from "./oauth/oauthRepository.js";
import { createOauthClientService } from "./oauth/oauthClientService.js";
import { createOauthService } from "./oauth/oauthService.js";
import { createOauthRouter } from "./oauth/oauthRoutes.js";
import { createOauthConsentRouter } from "./routes/oauthConsentRoutes.js";
import { createBrandRepository } from "./repositories/brandRepository.js";
import { createBrandService } from "./services/brandService.js";
import { createBrandRouter } from "./routes/brandRoutes.js";
import { createAssetStore, createAssetUrlSigner, createWorkspaceIconStore } from "@orbik/assets";
import { createBrandChangeLog, createDesignSystemStore } from "@orbik/design-system";
import { createCrawlBudget } from "@orbik/crawl-budget";
import { createIndexEraser, createRetrieval } from "@orbik/retrieval";
import { createWorkspaceMemberRepository } from "./repositories/workspaceMemberRepository.js";
import { createWorkspaceInviteRepository } from "./repositories/workspaceInviteRepository.js";
import { createMemberService } from "./services/memberService.js";
import { createInviteService } from "./services/inviteService.js";
import { createMemberRouter } from "./routes/memberRoutes.js";
import { createInviteRouter } from "./routes/inviteRoutes.js";
import { createCredentialRelease } from "./mcp/credentialRelease.js";
import { createHomePreferenceRepository } from "./repositories/homePreferenceRepository.js";
import { createHomeService } from "./services/homeService.js";
import { createHomeRouter } from "./routes/homeRoutes.js";
import { createAgentOverviewRepository } from "./repositories/agentOverviewRepository.js";
import { createAgentOverviewService } from "./services/agentOverviewService.js";
import { createAgentOverviewRouter } from "./routes/agentOverviewRoutes.js";
import { createAiCallHooks, createExtensionHost } from "@orbik/extensions";
import { createEditionRouter } from "./routes/editionRoutes.js";
import { createAiAvailabilityReader } from "./services/aiAvailability.js";
import { createSetupService } from "./services/setupService.js";
import { createEmailSender } from "./services/email.js";
import { createInstallAdmins } from "./services/installAdmin.js";
import { createAccessRequestService } from "./services/accessRequestService.js";
import { createPasswordResetService } from "./services/passwordResetService.js";
import { createAccessRouter } from "./routes/accessRoutes.js";
import { createWorkspaceAccessCheck } from "./services/workspaceAccess.js";
import { requireAuthentication } from "./middleware/auth.js";
import { AppError } from "./errors/appError.js";
import { createRateLimit } from "./middleware/rateLimits.js";

/**
 * Assembles the complete API without opening a network listener.
 *
 * `extensions` is the host `loadExtensions` built at startup. Left out — a script, or a process
 * with `ORBIK_EXTENSIONS` unset — it is the open-source edition: every limit unlimited, nothing
 * listening, no extra routes.
 *
 * `devbar` is the development toolbar's handler (`createDevbar` from `@codalent/devbar/server`), made at
 * startup when ORBIK_DEVBAR is on; null otherwise, and nothing is served at /v1/devbar.
 */
export function createApp({ config, database, readiness, extensions = createExtensionHost({ processName: "api" }), devbar = null }) {
  const collections = getCollections(database);
  // Every plan limit core enforces is read through here: a workspace's (`{ ownerId, workspaceId }`)
  // whoever acts in it, or the account's (`workspaceId: null`) for creating one.
  const limitsFor = (subject) => extensions.limitsFor(subject);
  const userRepository = createUserRepository(collections.users);
  const workspaceRepository = createWorkspaceRepository(collections.workspaces, collections.workspaceMembers);
  // The install's own admins (ORBIK_ADMIN_EMAILS, or its first account): the Admin page's people.
  // None with ORBIK_INSTALL_ADMIN=off, and then nobody can ask for access either.
  const admins = createInstallAdmins({
    users: collections.users,
    adminEmails: config.adminEmails ?? [],
    enabled: config.installAdmin ?? true,
  });
  const sendEmail = createEmailSender({ config, extensionSender: extensions.emailSender });
  const authService = createAuthService({
    userRepository,
    workspaceRepository,
    admins,
    sessions: collections.sessions,
  });
  // Signing in with Google, when GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are set; null otherwise.
  // It makes an account for an address with none only when an extension asks it to.
  const googleSignIn = config.googleClientId
    ? createGoogleSignInService({
      config,
      userRepository,
      signupCheck: extensions.googleSignupCheck,
      events: extensions,
      logger: log,
    })
    : null;
  // First-run setup (the setup code and page); null with ORBIK_FIRST_RUN_SETUP=off, and then
  // nothing is served at /v1/setup and the edition never asks for setup.
  const setupService = config.firstRunSetup
    ? createSetupService({ database, userRepository, events: extensions, origin: config.frontendOrigins[0] })
    : null;
  // Getting in by asking (an access request an admin approves), and back in without the password
  // (a reset link).
  const accessRequestService = createAccessRequestService({ database, userRepository, admins, config, sendEmail, events: extensions, logger: log });
  const passwordResetService = createPasswordResetService({ database, userRepository, config, sendEmail, logger: log });
  // Who besides the owner belongs to a workspace, and the invite links that add them.
  const memberRepository = createWorkspaceMemberRepository(collections.workspaceMembers);
  const inviteRepository = createWorkspaceInviteRepository(collections.workspaceInvites, collections.workspaces);
  // A person removed from a workspace, or leaving it, also lets go of the MCP tokens and OAuth
  // grants that read only it, and stops naming it in the ones that read others.
  const credentialRelease = createCredentialRelease(collections);
  const memberService = createMemberService({
    workspaceRepository,
    memberRepository,
    inviteRepository,
    userRepository,
    credentialRelease,
    limitsFor,
    logger: log,
  });
  const inviteService = createInviteService({
    workspaceRepository,
    inviteRepository,
    memberRepository,
    userRepository,
    config,
    limitsFor,
    sendEmail,
    events: extensions,
    logger: log,
  });
  const agentCollections = getAgentCollections(database);
  const crawlRepository = createCrawlRepository(agentCollections);
  // One reader of the month's page allowance for the API: the crawl page shows it.
  const crawlBudget = createCrawlBudget({ database, limitsFor });
  const crawlService = createCrawlService({
    workspaceRepository,
    crawlRepository,
    crawlBudget,
    database,
  });
  // Everything the workspace reads, as sources: the website and the rest. A removed source's pages
  // leave the index through the same Qdrant-only eraser a deleted workspace uses.
  const sourceService = createSourceService({
    workspaceRepository,
    crawlRepository,
    sourceRepository: createSourceRepository(database),
    userRepository,
    crawlBudget,
    pageProbe: createPageProbe(),
    indexEraser: createIndexEraser({ config }),
    logger: log,
  });
  const setupStore = createAgentSetupStore({ database });
  const runRepository = createRunRepository(agentCollections);
  const aiCallRepository = createAiCallRepository(agentCollections);
  const runService = createRunService({
    workspaceRepository,
    runRepository,
    crawlRepository,
    limitsFor,
  });
  // Which models the install offers, from the model catalog and the provider the worker recorded:
  // for the Ask panel's picker and an agent's Model setting.
  const modelService = createModelService({ database });
  const agentSetupService = createAgentSetupService({
    workspaceRepository,
    setupStore,
    agentScheduleRepository: createAgentScheduleRepository(agentCollections),
    runRepository,
    crawlRepository,
    modelService,
  });
  const knowledgeRepository = createKnowledgeRepository(agentCollections, database);
  const knowledgeService = createKnowledgeService({
    workspaceRepository,
    knowledgeRepository,
    crawlRepository,
    runRepository,
  });
  // The search index, built once for the process. It holds an embedding credential and a Qdrant
  // client, so a copy per request would open a connection per request; and the reason it is null
  // rather than absent when unconfigured is that `content_search` must be able to say *why* it
  // cannot answer, rather than return an empty list a model would read as "the site says nothing".
  //
  // The API only ever reads it: a search for an MCP client or for the Library page's quick
  // switcher. Filling the index remains the agents worker's job, and no route here writes to it.
  const { index: retrieval, reason: retrievalReason } = createRetrieval({
    database,
    config,
    logger: log,
    callLog: createAiCallLog({ database, logger: log, hooks: createAiCallHooks({ database, host: extensions }) }),
  });
  if (!retrieval) log("info", "mcp.index_disabled", { code: retrievalReason.code });
  const libraryService = createLibraryService({
    workspaceRepository,
    knowledgeRepository,
    crawlRepository,
    runRepository,
    userRepository,
    database,
    retrieval,
    retrievalReason,
  });
  // The images of a workspace's brand, in the one store the agents worker writes them through.
  // Built once: it holds a GridFS bucket over the shared connection.
  const assetStore = createAssetStore({ database });
  // The signer behind the links an outside AI fetches an image by. Null without a secret, in
  // which case everything else about a brand is still served and the tools that would carry a
  // link say that links are not configured.
  const assetUrls = config.assetUrlSecret
    ? createAssetUrlSigner({ secret: config.assetUrlSecret, baseUrl: config.publicApiUrl })
    : null;
  if (!assetUrls) log("info", "brand.asset_links_disabled", { code: "ASSET_LINKS_NOT_CONFIGURED" });
  const designSystemStore = createDesignSystemStore({ database });
  const brandRepository = createBrandRepository({
    collections: agentCollections,
    assetStore,
    designSystemStore,
    changeLog: createBrandChangeLog({ database, designSystemStore, assetStore }),
  });
  const brandService = createBrandService({ workspaceRepository, brandRepository, assetUrls });
  // Chat reuses the run service rather than creating runs its own way, so a question costs, is
  // recorded and can be cancelled exactly as pressing Run on any agent does. Each answer's model
  // and cost are read from the AI call log as the answer is folded in.
  const conversationService = createConversationService({
    workspaceRepository,
    conversationRepository: createConversationRepository(agentCollections),
    runRepository,
    runService,
    brandRepository,
    aiCallRepository,
  });

  // Workspaces themselves: made, listed and selected, renamed or moved to another website, given
  // an icon, and deleted. Built after everything a deletion reaches into — the crawl, the brand
  // images — because removing a workspace is removing what each of them holds for it. The index
  // eraser needs only Qdrant, not the embedding key `retrieval` above needs, so a workspace indexed
  // before a key was taken away can still be removed from the index. The icons are the crawler's
  // and the person's (`createWorkspaceIconStore`), and a deletion sweeps them with the other rows.
  const workspaceService = createWorkspaceService({
    userRepository,
    workspaceRepository,
    limitsFor,
    events: extensions,
    crawlRepository,
    erasure: createWorkspaceErasureRepository(database),
    credentialRelease,
    assetStore,
    iconStore: createWorkspaceIconStore({ database }),
    indexEraser: createIndexEraser({ config }),
    logger: log,
  });

  const mcpTokenService = createMcpTokenService({
    mcpTokenRepository: createMcpTokenRepository(collections.mcpTokens),
    workspaceRepository,
  });
  // Orbik as an OAuth authorization server, which is how the clients that will not take a pasted
  // token — Claude.ai, Claude Desktop, ChatGPT — connect. It issues credentials the MCP endpoint
  // resolves to exactly what a pasted token resolves to, so nothing below this line knows which
  // kind it was handed.
  const oauthRepository = createOauthRepository(collections);
  const oauthClientService = createOauthClientService({ oauthRepository, config, logger: log });
  const oauthService = createOauthService({
    oauthRepository,
    oauthClientService,
    workspaceRepository,
    config,
    logger: log,
  });

  const mcpService = createMcpService({
    mcpTokenService,
    oauthService,
    workspaceRepository,
    crawlRepository,
    database,
    retrieval,
    retrievalReason,
    assetUrls,
  });
  // Every MCP tool call, kept for the settings page's "What your AI asked".
  const mcpCallLog = createMcpCallLog({ collection: collections.mcpCalls, logger: log });
  const mcpUsageService = createMcpUsageService({ workspaceRepository, mcpCallLog });

  // The Home page: a composition of the reads above — the crawl, the Library, the person's own
  // tokens and apps, the members, the brand — into one setup checklist, plus the one thing it
  // stores itself, each person's skips and hidden checklist.
  const homeService = createHomeService({
    workspaceRepository,
    crawlService,
    crawlRepository,
    libraryService,
    mcpTokenService,
    oauthService,
    memberRepository,
    inviteRepository,
    brandRepository,
    runRepository,
    userRepository,
    homePreferenceRepository: createHomePreferenceRepository(database),
  });

  // The Agents overview: every agent's newest run and schedule, in one read.
  const agentOverviewService = createAgentOverviewService({
    workspaceRepository,
    agentOverviewRepository: createAgentOverviewRepository(agentCollections),
  });

  const csrfProtection = createCsrfProtection(config);
  const app = express();
  app.use(correlationId);
  applySecurityMiddleware(app, config);
  app.use(createHealthRouter(readiness));
  // devbar, the development toolbar, when ORBIK_DEVBAR is on: no session, the API's CORS only.
  if (devbar) app.use(DEVBAR_PATH, devbar.handle);
  app.use(createEditionRouter({
    extensions,
    setupRequired: async () => (setupService ? setupService.required() : false),
    passwordReset: passwordResetService.selfService ? "email" : "admin",
    accessRequests: admins.enabled,
    signInWith: googleSignIn ? ["google"] : [],
    aiAvailability: createAiAvailabilityReader({ database, searchConfigured: Boolean(retrieval) }),
  }));
  app.use(createSessionMiddleware(config, log));
  app.use(createAuthRouter({
    config,
    authService,
    setupService,
    csrfProtection,
    rateLimitCollection: collections.rateLimits,
  }));
  if (googleSignIn) app.use(createGoogleSignInRouter({ config, googleSignIn, rateLimitCollection: collections.rateLimits, logger: log }));
  app.use(createAccessRouter({
    accessRequestService,
    passwordResetService,
    admins,
    authService,
    csrfProtection,
    rateLimitCollection: collections.rateLimits,
  }));
  app.use(createWorkspaceRouter({ workspaceService, csrfProtection }));
  app.use(createMemberRouter({ memberService, inviteService, csrfProtection, rateLimitCollection: collections.rateLimits }));
  app.use(createInviteRouter({ inviteService, csrfProtection, rateLimitCollection: collections.rateLimits }));
  app.use(createCrawlRouter({ crawlService, csrfProtection }));
  app.use(createSourceRouter({ sourceService, csrfProtection }));
  app.use(createRunRouter({ runService, csrfProtection }));
  app.use(createAiCallRouter({
    aiCallService: createAiCallService({ workspaceRepository, aiCallRepository }),
  }));
  app.use(createActivityRouter({
    activityService: createActivityService({
      workspaceRepository,
      crawlRepository,
      runRepository,
      aiCallRepository,
      userRepository,
    }),
  }));
  app.use(createAgentSetupRouter({ agentSetupService, csrfProtection }));
  app.use(createAiModelRouter({ modelService }));
  app.use(createKnowledgeRouter({ knowledgeService, csrfProtection }));
  app.use(createLibraryRouter({ libraryService, csrfProtection }));
  app.use(createHomeRouter({ homeService, csrfProtection }));
  app.use(createAgentOverviewRouter({ agentOverviewService }));
  app.use(createBrandRouter({ brandService, csrfProtection, rateLimitCollection: collections.rateLimits }));
  app.use(createConversationRouter({ conversationService, csrfProtection }));
  app.use(createMcpTokenRouter({ mcpTokenService, oauthService, mcpUsageService, csrfProtection }));
  app.use(createOauthConsentRouter({ oauthService, csrfProtection }));
  // The last two are the ones outside software talks to, and neither takes a session. They share
  // the API's listener: one listener, one certificate, one nginx block to operate.
  app.use(createOauthRouter({
    oauthService,
    oauthClientService,
    config,
    rateLimitCollection: collections.rateLimits,
    logger: log,
  }));
  app.use(createMcpRouter({ mcpService, config, rateLimitCollection: collections.rateLimits, logger: log, callLog: mcpCallLog }));
  // An extension's routes, after every core route so none can shadow one. Each factory is handed
  // what a route of the API's own is built from; a route that needs a session uses
  // `requireAuthentication`, and one that writes uses `csrfProtection` as well.
  //
  // `accounts` lets a route make an account and sign a browser in to it, as core's own ways in
  // (setup, an invite, an approved access request) do: `create` keeps the address canonical and
  // unique (a taken one is `409 ACCOUNT_EXISTS`) and tells extensions `account.created` with the
  // `via` the route names; `signIn` regenerates the session and answers it as login does.
  // `workspaces.transferOwnership` gives a workspace to another account, and `workspaces.addMember`
  // adds somebody to one without an invite; no route of core's does either.
  // `workspaces.create`, `workspaces.startFirstCrawl` and `workspaces.startSetup` make one for an
  // account, start its website's crawl or its whole setup, as that account would in the web app.
  // `sendEmail` is the install's mail (SMTP, or an extension's sender), null without any, and
  // `rateLimit` a limiter kept in the database, as core's routes use.
  const accounts = Object.freeze({
    findByEmail: (email) => userRepository.findByEmail(email),
    async create({ email, passwordHash = null, googleSub = null, via }) {
      if (typeof via !== "string" || !/^[a-z][a-z0-9-]{0,31}$/.test(via)) {
        throw new TypeError("accounts.create needs `via`: lowercase letters, digits and dashes, saying how the account was made.");
      }
      if (passwordHash === null && googleSub === null) throw new TypeError("accounts.create needs a passwordHash or a googleSub.");
      let user;
      try {
        user = await userRepository.create({ email, passwordHash, status: "active", googleSub });
      } catch (error) {
        if (error.code !== 11000) throw error;
        throw new AppError({ status: 409, code: "ACCOUNT_EXISTS", message: "An account already uses that address. Sign in instead." });
      }
      await extensions.emit("account.created", { user: { id: user._id.toHexString(), email: user.email }, via });
      return user;
    },
    async signIn(request, user) {
      await signInSession(request, user);
      return { ...(await authService.getSession(request)), csrfToken: request.session.csrfToken };
    },
  });
  const { transferOwnership } = createWorkspaceOwnershipService({
    workspaceRepository,
    memberRepository,
    inviteRepository,
    userRepository,
    credentialRelease,
    extensions,
    logger: log,
  });
  const { addMember } = createWorkspaceMembershipService({ workspaceRepository, memberRepository, userRepository, limitsFor, logger: log });
  const { create, startFirstCrawl, startSetup } = createWorkspaceProvisioningService({
    workspaceService, crawlService, libraryService, agentSetupService,
  });
  const http = Object.freeze({
    database,
    config,
    logger: log,
    AppError,
    requireAuthentication,
    csrfProtection,
    requireWorkspaceAccess: createWorkspaceAccessCheck(workspaceRepository),
    accounts,
    workspaces: Object.freeze({ create, startFirstCrawl, startSetup, transferOwnership, addMember }),
    sendEmail,
    rateLimit: ({ keyPrefix, points, durationSeconds, keyFromRequest }) => createRateLimit({
      collection: collections.rateLimits, keyPrefix: `extension:${keyPrefix}`, points, durationSeconds, keyFromRequest,
    }),
  });
  for (const routes of extensions.routes) app.use(routes(http));
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
