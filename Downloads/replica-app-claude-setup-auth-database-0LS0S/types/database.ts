export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          avatar_url: string | null;
          onboarding_completed: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          avatar_url?: string | null;
          onboarding_completed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          onboarding_completed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      github_installations: {
        Row: {
          id: string;
          user_id: string;
          installation_id: number;
          account_login: string;
          account_type: string;
          account_avatar_url: string | null;
          permissions: Json | null;
          repository_selection: string | null;
          suspended_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          installation_id: number;
          account_login: string;
          account_type: string;
          account_avatar_url?: string | null;
          permissions?: Json | null;
          repository_selection?: string | null;
          suspended_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          installation_id?: number;
          account_login?: string;
          account_type?: string;
          account_avatar_url?: string | null;
          permissions?: Json | null;
          repository_selection?: string | null;
          suspended_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "github_installations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      vercel_connections: {
        Row: {
          id: string;
          user_id: string;
          access_token: string;
          token_type: string;
          team_id: string | null;
          team_slug: string | null;
          team_name: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          access_token: string;
          token_type?: string;
          team_id?: string | null;
          team_slug?: string | null;
          team_name?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          access_token?: string;
          token_type?: string;
          team_id?: string | null;
          team_slug?: string | null;
          team_name?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "vercel_connections_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      projects: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          github_installation_id: string | null;
          github_repo_full_name: string | null;
          github_repo_id: number | null;
          github_default_branch: string;
          deployment_provider: string | null;
          deployment_url: string | null;
          vercel_connection_id: string | null;
          vercel_project_id: string | null;
          vercel_project_name: string | null;
          auto_simulate_on_pr: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          github_installation_id?: string | null;
          github_repo_full_name?: string | null;
          github_repo_id?: number | null;
          github_default_branch?: string;
          deployment_provider?: string | null;
          deployment_url?: string | null;
          vercel_connection_id?: string | null;
          vercel_project_id?: string | null;
          vercel_project_name?: string | null;
          auto_simulate_on_pr?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          github_installation_id?: string | null;
          github_repo_full_name?: string | null;
          github_repo_id?: number | null;
          github_default_branch?: string;
          deployment_provider?: string | null;
          deployment_url?: string | null;
          vercel_connection_id?: string | null;
          vercel_project_id?: string | null;
          vercel_project_name?: string | null;
          auto_simulate_on_pr?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "projects_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projects_github_installation_id_fkey";
            columns: ["github_installation_id"];
            isOneToOne: false;
            referencedRelation: "github_installations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projects_vercel_connection_id_fkey";
            columns: ["vercel_connection_id"];
            isOneToOne: false;
            referencedRelation: "vercel_connections";
            referencedColumns: ["id"];
          }
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

// Helper types
export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export type InsertTables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];
export type UpdateTables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];

// GitHub types
export interface GitHubRepo {
  id: number;
  name: string;
  full_name: string;
  private: boolean;
  default_branch: string;
  html_url: string;
  description: string | null;
  language: string | null;
  installation_id: string;
  installation_account: string;
}

export type GitHubInstallation = Tables<"github_installations">;
