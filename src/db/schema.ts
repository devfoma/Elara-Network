import {
  pgTable,
  text,
  integer,
  timestamp,
  uuid,
  pgEnum,
} from "drizzle-orm/pg-core";

/**
 * Key-Value Store Table
 * ⚠️ DO NOT DELETE OR EDIT THIS TABLE DEFINITION ⚠️
 */
export const kv = pgTable("kv", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

// --- Enums ---

export const contributionTypeEnum = pgEnum("contribution_type", [
  "pull_request",
  "issue",
  "commit",
  "review",
]);

export const contributionStatusEnum = pgEnum("contribution_status", [
  "pending",
  "validated",
  "rejected",
]);

export const validationVerdictEnum = pgEnum("validation_verdict", [
  "approve",
  "reject",
]);

// --- Contributions ---

export const contributions = pgTable("contributions", {
  id: uuid("id").primaryKey().defaultRandom(),
  type: contributionTypeEnum("type").notNull(),
  url: text("url").notNull().unique(),
  title: text("title").notNull(),
  description: text("description"),
  repositoryName: text("repository_name").notNull(),
  repositoryUrl: text("repository_url").notNull(),
  status: contributionStatusEnum("status").notNull().default("pending"),
  submittedByFid: integer("submitted_by_fid").notNull(),
  submittedByUsername: text("submitted_by_username").notNull(),
  submittedByPfp: text("submitted_by_pfp").notNull(),
  tags: text("tags").notNull().default("[]"), // JSON array stored as text
  peerApprovals: integer("peer_approvals").notNull().default(0),
  peerRejections: integer("peer_rejections").notNull().default(0),
  score: integer("score"),
  submittedAt: timestamp("submitted_at").defaultNow().notNull(),
  mergedAt: timestamp("merged_at"),
});

// --- Peer Validations ---

export const validations = pgTable("validations", {
  id: uuid("id").primaryKey().defaultRandom(),
  contributionId: uuid("contribution_id")
    .notNull()
    .references(() => contributions.id, { onDelete: "cascade" }),
  validatorFid: integer("validator_fid").notNull(),
  validatorUsername: text("validator_username").notNull(),
  verdict: validationVerdictEnum("verdict").notNull(),
  comment: text("comment"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// --- GitHub Connections ---

export const githubConnections = pgTable("github_connections", {
  fid: integer("fid").primaryKey(),
  githubUsername: text("github_username").notNull(),
  githubId: integer("github_id").notNull(),
  avatarUrl: text("avatar_url").notNull(),
  publicRepos: integer("public_repos").notNull().default(0),
  followers: integer("followers").notNull().default(0),
  totalCommits: integer("total_commits").notNull().default(0),
  totalPrs: integer("total_prs").notNull().default(0),
  totalIssues: integer("total_issues").notNull().default(0),
  topLanguages: text("top_languages").notNull().default("[]"), // JSON
  pinnedRepos: text("pinned_repos").notNull().default("[]"),   // JSON
  connectedAt: timestamp("connected_at").defaultNow().notNull(),
  lastSyncedAt: timestamp("last_synced_at").defaultNow().notNull(),
});

// --- Reputation ---

export const reputation = pgTable("reputation", {
  fid: integer("fid").primaryKey(),
  username: text("username").notNull(),
  displayName: text("display_name").notNull(),
  pfpUrl: text("pfp_url").notNull(),
  score: integer("score").notNull().default(0),
  totalContributions: integer("total_contributions").notNull().default(0),
  validatedContributions: integer("validated_contributions").notNull().default(0),
  totalValidations: integer("total_validations").notNull().default(0),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
