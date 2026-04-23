export type ContributionType = "pull_request" | "issue" | "commit" | "review";
export type ContributionStatus = "pending" | "validated" | "rejected";

export interface Contribution {
  id: string;
  type: ContributionType;
  url: string;
  title: string;
  description?: string;
  repositoryName: string;
  repositoryUrl: string;
  status: ContributionStatus;
  submittedByFid: number;
  submittedByUsername: string;
  submittedByPfp: string;
  submittedAt: string;
  mergedAt?: string;
  tags: string[];
  peerApprovals: number;
  peerRejections: number;
  score?: number;
}

export interface ElaraProfile {
  fid: number;
  username: string;
  displayName: string;
  pfpUrl: string;
  bio: string;
  followerCount: number;
  followingCount: number;
  stats: {
    total: number;
    validated: number;
    pending: number;
    reputationScore: number;
  };
}

export interface ProjectIssue {
  number: number;
  title: string;
  body: string;
  labels: string[];
  url: string;
  difficulty: "beginner" | "intermediate" | "advanced";
}

export interface Project {
  id: string;
  name: string;
  description: string;
  repositoryUrl: string;
  ownerUsername?: string;
  ownerPfp?: string;
  tags: string[];
  stars: number;
  forks: number;
  openIssues: number;
  status: "new_release" | "trending" | "stable" | "beta";
  statusLabel: string;
  contributorCount: number;
  issues: ProjectIssue[];
}

export type ActiveTab = "feed" | "validate" | "leaderboard" | "profile" | "submit" | "agent";
