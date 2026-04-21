// Supabase database types — generated from Prisma schema.
// Regenerate with: npx supabase gen types typescript --project-id YOUR_PROJECT_ID > src/types/supabase.ts

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      teams: {
        Row: {
          id: string;
          name: string;
          region: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          region?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          region?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      users: {
        Row: {
          id: string;
          zoho_id: string;
          email: string;
          name: string;
          phone: string | null;
          avatar_url: string | null;
          role: string;
          team_id: string | null;
          manager_id: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          zoho_id: string;
          email: string;
          name: string;
          phone?: string | null;
          avatar_url?: string | null;
          role?: string;
          team_id?: string | null;
          manager_id?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          zoho_id?: string;
          email?: string;
          name?: string;
          phone?: string | null;
          avatar_url?: string | null;
          role?: string;
          team_id?: string | null;
          manager_id?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "users_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "users_manager_id_fkey";
            columns: ["manager_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      leads: {
        Row: {
          id: string;
          zoho_id: string;
          deal_code: string;
          customer_name: string;
          address: string;
          city: string | null;
          municipio: string | null;
          zip_code: string | null;
          phone: string | null;
          email: string | null;
          status: string;
          source: string | null;
          consultant_id: string | null;
          sales_assist_id: string | null;
          appointment_date: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          zoho_id: string;
          deal_code: string;
          customer_name: string;
          address: string;
          city?: string | null;
          municipio?: string | null;
          zip_code?: string | null;
          phone?: string | null;
          email?: string | null;
          status?: string;
          source?: string | null;
          consultant_id?: string | null;
          sales_assist_id?: string | null;
          appointment_date?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          zoho_id?: string;
          deal_code?: string;
          customer_name?: string;
          address?: string;
          city?: string | null;
          municipio?: string | null;
          zip_code?: string | null;
          phone?: string | null;
          email?: string | null;
          status?: string;
          source?: string | null;
          consultant_id?: string | null;
          sales_assist_id?: string | null;
          appointment_date?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "leads_consultant_id_fkey";
            columns: ["consultant_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "leads_sales_assist_id_fkey";
            columns: ["sales_assist_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      deals: {
        Row: {
          id: string;
          zoho_id: string;
          deal_code: string;
          lead_id: string | null;
          consultant_id: string | null;
          sales_assist_id: string | null;
          customer_name: string;
          address: string;
          municipio: string | null;
          stage: string;
          system_size_kw: number | null;
          battery_count: number | null;
          epc_value: number | null;
          closed_date: string | null;
          install_date: string | null;
          permit_number: string | null;
          permit_status: string | null;
          utility: string;
          financing_type: string | null;
          source: string | null;
          stage_changed_at: string | null;
          is_cancelled: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          zoho_id: string;
          deal_code: string;
          lead_id?: string | null;
          consultant_id?: string | null;
          sales_assist_id?: string | null;
          customer_name: string;
          address: string;
          municipio?: string | null;
          stage?: string;
          system_size_kw?: number | null;
          battery_count?: number | null;
          epc_value?: number | null;
          closed_date?: string | null;
          install_date?: string | null;
          permit_number?: string | null;
          permit_status?: string | null;
          utility?: string;
          financing_type?: string | null;
          source?: string | null;
          stage_changed_at?: string | null;
          is_cancelled?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          zoho_id?: string;
          deal_code?: string;
          lead_id?: string | null;
          consultant_id?: string | null;
          sales_assist_id?: string | null;
          customer_name?: string;
          address?: string;
          municipio?: string | null;
          stage?: string;
          system_size_kw?: number | null;
          battery_count?: number | null;
          epc_value?: number | null;
          closed_date?: string | null;
          install_date?: string | null;
          permit_number?: string | null;
          permit_status?: string | null;
          utility?: string;
          financing_type?: string | null;
          source?: string | null;
          stage_changed_at?: string | null;
          is_cancelled?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "deals_lead_id_fkey";
            columns: ["lead_id"];
            isOneToOne: true;
            referencedRelation: "leads";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "deals_consultant_id_fkey";
            columns: ["consultant_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "deals_sales_assist_id_fkey";
            columns: ["sales_assist_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      commissions: {
        Row: {
          id: string;
          zoho_id: string | null;
          deal_id: string;
          user_id: string;
          type: string;
          line_level: string;
          amount: number;
          status: string;
          paid_amount: number | null;
          chargeback_amount: number | null;
          payment_date: string | null;
          approved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          zoho_id?: string | null;
          deal_id: string;
          user_id: string;
          type?: string;
          line_level?: string;
          amount: number;
          status?: string;
          paid_amount?: number | null;
          chargeback_amount?: number | null;
          payment_date?: string | null;
          approved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          zoho_id?: string | null;
          deal_id?: string;
          user_id?: string;
          type?: string;
          line_level?: string;
          amount?: number;
          status?: string;
          paid_amount?: number | null;
          chargeback_amount?: number | null;
          payment_date?: string | null;
          approved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "commissions_deal_id_fkey";
            columns: ["deal_id"];
            isOneToOne: false;
            referencedRelation: "deals";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "commissions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      roof_claims: {
        Row: {
          id: string;
          zoho_id: string | null;
          deal_id: string | null;
          consultant_id: string | null;
          customer_name: string;
          address: string;
          claim_type: string | null;
          insurance_company: string | null;
          claim_number: string | null;
          status: string;
          amount: number | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          zoho_id?: string | null;
          deal_id?: string | null;
          consultant_id?: string | null;
          customer_name: string;
          address: string;
          claim_type?: string | null;
          insurance_company?: string | null;
          claim_number?: string | null;
          status?: string;
          amount?: number | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          zoho_id?: string | null;
          deal_id?: string | null;
          consultant_id?: string | null;
          customer_name?: string;
          address?: string;
          claim_type?: string | null;
          insurance_company?: string | null;
          claim_number?: string | null;
          status?: string;
          amount?: number | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "roof_claims_deal_id_fkey";
            columns: ["deal_id"];
            isOneToOne: false;
            referencedRelation: "deals";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "roof_claims_consultant_id_fkey";
            columns: ["consultant_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      roof_quotes: {
        Row: {
          id: string;
          customer_name: string;
          address: string;
          roof_type: string | null;
          square_footage: number | null;
          estimated_cost: number | null;
          consultant_id: string | null;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          customer_name: string;
          address: string;
          roof_type?: string | null;
          square_footage?: number | null;
          estimated_cost?: number | null;
          consultant_id?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          customer_name?: string;
          address?: string;
          roof_type?: string | null;
          square_footage?: number | null;
          estimated_cost?: number | null;
          consultant_id?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "roof_quotes_consultant_id_fkey";
            columns: ["consultant_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      sync_log: {
        Row: {
          id: string;
          source: string;
          entity_type: string;
          zoho_id: string | null;
          action: string;
          payload: Json | null;
          status: string;
          error_message: string | null;
          processed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          source?: string;
          entity_type: string;
          zoho_id?: string | null;
          action?: string;
          payload?: Json | null;
          status?: string;
          error_message?: string | null;
          processed_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          source?: string;
          entity_type?: string;
          zoho_id?: string | null;
          action?: string;
          payload?: Json | null;
          status?: string;
          error_message?: string | null;
          processed_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      refresh_leaderboard: {
        Args: Record<string, never>;
        Returns: undefined;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
