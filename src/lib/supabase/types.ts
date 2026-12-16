/**
 * Reserved Supabase integration types for Phase 2+.
 * Phase 1 uses repository mocks with zero active database calls.
 */
export interface SupabaseIntegrationStatus {
  configured: boolean;
  phase: "phase-1-reserved";
  note: string;
}

export interface DatabaseSchemaPlaceholder {
  profiles: unknown;
  posts: unknown;
  confessions: unknown;
  matches: unknown;
  messages: unknown;
  stories: unknown;
  communities: unknown;
  events: unknown;
  notifications: unknown;
}
