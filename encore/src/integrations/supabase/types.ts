export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      account_closures: {
        Row: {
          auth_closed_at: string | null
          requested_at: string
          storage_closed_at: string | null
          user_id: string
        }
        Insert: {
          auth_closed_at?: string | null
          requested_at?: string
          storage_closed_at?: string | null
          user_id: string
        }
        Update: {
          auth_closed_at?: string | null
          requested_at?: string
          storage_closed_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_closures_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      app_user_connections: {
        Row: {
          connection_key_ciphertext: string
          connector_id: string
          created_at: string
          id: string
          provider_expires_at: string | null
          provider_user_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          connection_key_ciphertext: string
          connector_id: string
          created_at?: string
          id?: string
          provider_expires_at?: string | null
          provider_user_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          connection_key_ciphertext?: string
          connector_id?: string
          created_at?: string
          id?: string
          provider_expires_at?: string | null
          provider_user_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_user_connections_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      artist_applications: {
        Row: {
          created_at: string
          id: string
          notes: string
          payload: Json
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          notes?: string
          payload?: Json
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string
          payload?: Json
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      artist_documents: {
        Row: {
          created_at: string
          id: string
          kind: string
          path: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          kind: string
          path: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          path?: string
          user_id?: string
        }
        Relationships: []
      }
      artist_metrics: {
        Row: {
          artist_id: string
          created_at: string
          id: string
          kind: string
        }
        Insert: {
          artist_id: string
          created_at?: string
          id?: string
          kind: string
        }
        Update: {
          artist_id?: string
          created_at?: string
          id?: string
          kind?: string
        }
        Relationships: [
          {
            foreignKeyName: "artist_metrics_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "artists"
            referencedColumns: ["id"]
          },
        ]
      }
      artist_view_limits: {
        Row: {
          artist_id: string
          last_seen: string
          visitor_hash: string
        }
        Insert: {
          artist_id: string
          last_seen?: string
          visitor_hash: string
        }
        Update: {
          artist_id?: string
          last_seen?: string
          visitor_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "artist_view_limits_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "artists"
            referencedColumns: ["id"]
          },
        ]
      }
      artists: {
        Row: {
          bio: string
          buffer_minutes: number
          catalog_id: string | null
          category: string
          created_at: string
          headline: string
          id: string
          media: Json
          neighborhood: string
          published: boolean
          rating: number
          response_minutes: number | null
          slug: string
          stage_name: string
          tier: Database["public"]["Enums"]["artist_tier"]
          travel_radius: number
          user_id: string | null
          verified: boolean
        }
        Insert: {
          bio?: string
          buffer_minutes?: number
          catalog_id?: string | null
          category: string
          created_at?: string
          headline?: string
          id?: string
          media?: Json
          neighborhood?: string
          published?: boolean
          rating?: number
          response_minutes?: number | null
          slug: string
          stage_name: string
          tier?: Database["public"]["Enums"]["artist_tier"]
          travel_radius?: number
          user_id?: string | null
          verified?: boolean
        }
        Update: {
          bio?: string
          buffer_minutes?: number
          catalog_id?: string | null
          category?: string
          created_at?: string
          headline?: string
          id?: string
          media?: Json
          neighborhood?: string
          published?: boolean
          rating?: number
          response_minutes?: number | null
          slug?: string
          stage_name?: string
          tier?: Database["public"]["Enums"]["artist_tier"]
          travel_radius?: number
          user_id?: string | null
          verified?: boolean
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: Json
          entity_id: string | null
          entity_type: string
          id: string
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: Json
          entity_id?: string | null
          entity_type: string
          id?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: Json
          entity_id?: string | null
          entity_type?: string
          id?: string
        }
        Relationships: []
      }
      availability: {
        Row: {
          artist_id: string
          booking_id: string | null
          ends_at: string
          id: string
          starts_at: string
          state: string
        }
        Insert: {
          artist_id: string
          booking_id?: string | null
          ends_at: string
          id?: string
          starts_at: string
          state?: string
        }
        Update: {
          artist_id?: string
          booking_id?: string | null
          ends_at?: string
          id?: string
          starts_at?: string
          state?: string
        }
        Relationships: [
          {
            foreignKeyName: "availability_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "artists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "availability_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      availability_rules: {
        Row: {
          artist_id: string
          ends_on: string
          id: string
          starts_on: string
          state: string
          weekday: number
        }
        Insert: {
          artist_id: string
          ends_on: string
          id?: string
          starts_on: string
          state?: string
          weekday: number
        }
        Update: {
          artist_id?: string
          ends_on?: string
          id?: string
          starts_on?: string
          state?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "availability_rules_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "artists"
            referencedColumns: ["id"]
          },
        ]
      }
      bids: {
        Row: {
          amount: number
          artist_id: string
          booking_id: string | null
          created_at: string
          gig_id: string
          id: string
          package_id: string | null
          proposal: string
          status: string
        }
        Insert: {
          amount: number
          artist_id: string
          booking_id?: string | null
          created_at?: string
          gig_id: string
          id?: string
          package_id?: string | null
          proposal: string
          status?: string
        }
        Update: {
          amount?: number
          artist_id?: string
          booking_id?: string | null
          created_at?: string
          gig_id?: string
          id?: string
          package_id?: string | null
          proposal?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "bids_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "artists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bids_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bids_gig_id_fkey"
            columns: ["gig_id"]
            isOneToOne: false
            referencedRelation: "gigs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bids_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_change_requests: {
        Row: {
          booking_id: string
          created_at: string
          id: string
          kind: string
          reason: string
          requested_by: string
          status: string
        }
        Insert: {
          booking_id: string
          created_at?: string
          id?: string
          kind: string
          reason: string
          requested_by: string
          status?: string
        }
        Update: {
          booking_id?: string
          created_at?: string
          id?: string
          kind?: string
          reason?: string
          requested_by?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_change_requests_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          artist_id: string
          artist_net_payout: number | null
          artist_payout: number | null
          artist_rate: number
          artist_service_fee: number
          attorney_billing_snapshot: string
          attorney_fee: number
          client_id: string
          created_at: string
          encore_fee: number
          event_date: string | null
          event_end: string | null
          event_id: string | null
          event_time: string
          event_time_zone: string
          event_type: string
          gig_id: string | null
          guests: number
          id: string
          legal_remittance: number
          notes: string
          package_id: string | null
          pricing_ready: boolean
          pricing_snapshot: Json | null
          profit_pricing: boolean
          quote_notes: string
          selected_add_ons: Json
          status: Database["public"]["Enums"]["booking_status"]
          tax: number
          total: number | null
          travel: number
          venue: string
        }
        Insert: {
          artist_id: string
          artist_net_payout?: number | null
          artist_payout?: number | null
          artist_rate?: number
          artist_service_fee?: number
          attorney_billing_snapshot?: string
          attorney_fee?: number
          client_id: string
          created_at?: string
          encore_fee?: number
          event_date?: string | null
          event_end?: string | null
          event_id?: string | null
          event_time?: string
          event_time_zone?: string
          event_type: string
          gig_id?: string | null
          guests?: number
          id?: string
          legal_remittance?: number
          notes?: string
          package_id?: string | null
          pricing_ready?: boolean
          pricing_snapshot?: Json | null
          profit_pricing?: boolean
          quote_notes?: string
          selected_add_ons?: Json
          status?: Database["public"]["Enums"]["booking_status"]
          tax?: number
          total?: number | null
          travel?: number
          venue?: string
        }
        Update: {
          artist_id?: string
          artist_net_payout?: number | null
          artist_payout?: number | null
          artist_rate?: number
          artist_service_fee?: number
          attorney_billing_snapshot?: string
          attorney_fee?: number
          client_id?: string
          created_at?: string
          encore_fee?: number
          event_date?: string | null
          event_end?: string | null
          event_id?: string | null
          event_time?: string
          event_time_zone?: string
          event_type?: string
          gig_id?: string | null
          guests?: number
          id?: string
          legal_remittance?: number
          notes?: string
          package_id?: string | null
          pricing_ready?: boolean
          pricing_snapshot?: Json | null
          profit_pricing?: boolean
          quote_notes?: string
          selected_add_ons?: Json
          status?: Database["public"]["Enums"]["booking_status"]
          tax?: number
          total?: number | null
          travel?: number
          venue?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "artists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "encore_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_gig_id_fkey"
            columns: ["gig_id"]
            isOneToOne: false
            referencedRelation: "gigs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_feed_keys: {
        Row: {
          created_at: string
          token_hash: string
          user_id: string
        }
        Insert: {
          created_at?: string
          token_hash: string
          user_id: string
        }
        Update: {
          created_at?: string
          token_hash?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_feed_keys_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      content_flags: {
        Row: {
          created_at: string
          id: string
          kind: string
          notes: string
          reason: string
          status: string
          target_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          kind: string
          notes?: string
          reason: string
          status?: string
          target_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          notes?: string
          reason?: string
          status?: string
          target_id?: string
          user_id?: string
        }
        Relationships: []
      }
      contract_signatures: {
        Row: {
          consent: boolean
          contract_id: string
          id: string
          ip_address: string
          ip_source: string
          signed_at: string
          typed_name: string
          user_id: string
          version: number
        }
        Insert: {
          consent: boolean
          contract_id: string
          id?: string
          ip_address?: string
          ip_source?: string
          signed_at?: string
          typed_name: string
          user_id: string
          version: number
        }
        Update: {
          consent?: boolean
          contract_id?: string
          id?: string
          ip_address?: string
          ip_source?: string
          signed_at?: string
          typed_name?: string
          user_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "contract_signatures_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      contract_templates: {
        Row: {
          body: string
          created_at: string
          created_by: string
          id: string
          version: number
        }
        Insert: {
          body: string
          created_at?: string
          created_by: string
          id?: string
          version: number
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string
          id?: string
          version?: number
        }
        Relationships: []
      }
      contract_versions: {
        Row: {
          body: string
          contract_id: string
          created_at: string
          created_by: string
          id: string
          terms: Json
          version: number
        }
        Insert: {
          body: string
          contract_id: string
          created_at?: string
          created_by: string
          id?: string
          terms?: Json
          version: number
        }
        Update: {
          body?: string
          contract_id?: string
          created_at?: string
          created_by?: string
          id?: string
          terms?: Json
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "contract_versions_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      contracts: {
        Row: {
          attorney_brief: string | null
          attorney_id: string | null
          booking_id: string
          brief_error: string | null
          brief_lease_until: string | null
          created_at: string
          current_version: number
          id: string
          review_notes: string
          review_status: string
          template_version: number
          terms_ready: boolean
        }
        Insert: {
          attorney_brief?: string | null
          attorney_id?: string | null
          booking_id: string
          brief_error?: string | null
          brief_lease_until?: string | null
          created_at?: string
          current_version?: number
          id?: string
          review_notes?: string
          review_status?: string
          template_version?: number
          terms_ready?: boolean
        }
        Update: {
          attorney_brief?: string | null
          attorney_id?: string | null
          booking_id?: string
          brief_error?: string | null
          brief_lease_until?: string | null
          created_at?: string
          current_version?: number
          id?: string
          review_notes?: string
          review_status?: string
          template_version?: number
          terms_ready?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "contracts_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      dispute_evidence: {
        Row: {
          created_at: string
          dispute_id: string
          id: string
          notes: string
          path: string
          user_id: string
        }
        Insert: {
          created_at?: string
          dispute_id: string
          id?: string
          notes?: string
          path: string
          user_id: string
        }
        Update: {
          created_at?: string
          dispute_id?: string
          id?: string
          notes?: string
          path?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dispute_evidence_dispute_id_fkey"
            columns: ["dispute_id"]
            isOneToOne: false
            referencedRelation: "disputes"
            referencedColumns: ["id"]
          },
        ]
      }
      disputes: {
        Row: {
          booking_id: string
          created_at: string
          id: string
          opened_by: string
          reason: string
          refund_requested: number | null
          refund_status: string
          resolution: string
          status: string
        }
        Insert: {
          booking_id: string
          created_at?: string
          id?: string
          opened_by: string
          reason: string
          refund_requested?: number | null
          refund_status?: string
          resolution?: string
          status?: string
        }
        Update: {
          booking_id?: string
          created_at?: string
          id?: string
          opened_by?: string
          reason?: string
          refund_requested?: number | null
          refund_status?: string
          resolution?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "disputes_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      editorial_authors: {
        Row: {
          created_at: string
          granted_by: string
          user_id: string
        }
        Insert: {
          created_at?: string
          granted_by: string
          user_id: string
        }
        Update: {
          created_at?: string
          granted_by?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "editorial_authors_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      encore_account_sanctions: {
        Row: {
          action: string
          case_id: string
          created_at: string
          id: string
          policy_snapshot: Json
          reason: string
          reviewed_by: string
          user_id: string
        }
        Insert: {
          action: string
          case_id: string
          created_at?: string
          id?: string
          policy_snapshot: Json
          reason: string
          reviewed_by: string
          user_id: string
        }
        Update: {
          action?: string
          case_id?: string
          created_at?: string
          id?: string
          policy_snapshot?: Json
          reason?: string
          reviewed_by?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "encore_account_sanctions_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "encore_operations_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encore_account_sanctions_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encore_account_sanctions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      encore_account_scores: {
        Row: {
          policy_snapshot: Json
          reliability: number | null
          risk: number | null
          sample_count: number
          updated_at: string
          user_id: string
        }
        Insert: {
          policy_snapshot?: Json
          reliability?: number | null
          risk?: number | null
          sample_count?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          policy_snapshot?: Json
          reliability?: number | null
          risk?: number | null
          sample_count?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "encore_account_scores_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      encore_bundles: {
        Row: {
          created_at: string
          description: string
          id: string
          name: string
          package_ids: string[]
          published: boolean
        }
        Insert: {
          created_at?: string
          description?: string
          id?: string
          name: string
          package_ids: string[]
          published?: boolean
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          name?: string
          package_ids?: string[]
          published?: boolean
        }
        Relationships: []
      }
      encore_calendar_blocks: {
        Row: {
          artist_id: string
          availability_id: string | null
          ends_at: string
          external_id: string
          id: string
          starts_at: string
          user_id: string
        }
        Insert: {
          artist_id: string
          availability_id?: string | null
          ends_at: string
          external_id: string
          id?: string
          starts_at: string
          user_id: string
        }
        Update: {
          artist_id?: string
          availability_id?: string | null
          ends_at?: string
          external_id?: string
          id?: string
          starts_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "encore_calendar_blocks_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "artists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encore_calendar_blocks_availability_id_fkey"
            columns: ["availability_id"]
            isOneToOne: true
            referencedRelation: "availability"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encore_calendar_blocks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      encore_calendar_exports: {
        Row: {
          booking_id: string
          external_id: string
          user_id: string
        }
        Insert: {
          booking_id: string
          external_id: string
          user_id: string
        }
        Update: {
          booking_id?: string
          external_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "encore_calendar_exports_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encore_calendar_exports_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      encore_calendar_sync: {
        Row: {
          calendar_id: string
          last_synced_at: string | null
          lease_until: string | null
          reconnect_required: boolean
          sync_token: string | null
          user_id: string
        }
        Insert: {
          calendar_id?: string
          last_synced_at?: string | null
          lease_until?: string | null
          reconnect_required?: boolean
          sync_token?: string | null
          user_id: string
        }
        Update: {
          calendar_id?: string
          last_synced_at?: string | null
          lease_until?: string | null
          reconnect_required?: boolean
          sync_token?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "encore_calendar_sync_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      encore_case_events: {
        Row: {
          actor_id: string
          case_id: string
          created_at: string
          id: string
          kind: string
          note: string
        }
        Insert: {
          actor_id: string
          case_id: string
          created_at?: string
          id?: string
          kind: string
          note?: string
        }
        Update: {
          actor_id?: string
          case_id?: string
          created_at?: string
          id?: string
          kind?: string
          note?: string
        }
        Relationships: [
          {
            foreignKeyName: "encore_case_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encore_case_events_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "encore_operations_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      encore_case_outcomes: {
        Row: {
          after_terms: Json
          before_terms: Json
          booking_id: string
          case_id: string
          contract_id: string | null
          contract_version: number | null
          created_at: string
          credit_amount: number | null
          effective_at: string | null
          id: string
          kind: string
          overtime_amount: number | null
          policy_snapshot: Json
          refund_amount: number | null
          replacement_booking_id: string | null
          state: string
        }
        Insert: {
          after_terms: Json
          before_terms: Json
          booking_id: string
          case_id: string
          contract_id?: string | null
          contract_version?: number | null
          created_at?: string
          credit_amount?: number | null
          effective_at?: string | null
          id?: string
          kind: string
          overtime_amount?: number | null
          policy_snapshot: Json
          refund_amount?: number | null
          replacement_booking_id?: string | null
          state?: string
        }
        Update: {
          after_terms?: Json
          before_terms?: Json
          booking_id?: string
          case_id?: string
          contract_id?: string | null
          contract_version?: number | null
          created_at?: string
          credit_amount?: number | null
          effective_at?: string | null
          id?: string
          kind?: string
          overtime_amount?: number | null
          policy_snapshot?: Json
          refund_amount?: number | null
          replacement_booking_id?: string | null
          state?: string
        }
        Relationships: [
          {
            foreignKeyName: "encore_case_outcomes_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encore_case_outcomes_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: true
            referencedRelation: "encore_operations_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encore_case_outcomes_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encore_case_outcomes_replacement_booking_id_fkey"
            columns: ["replacement_booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      encore_companies: {
        Row: {
          created_at: string
          id: string
          name: string
          net30_approved: boolean
          owner_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          net30_approved?: boolean
          owner_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          net30_approved?: boolean
          owner_id?: string
        }
        Relationships: []
      }
      encore_company_members: {
        Row: {
          accepted: boolean
          company_id: string
          user_id: string
        }
        Insert: {
          accepted?: boolean
          company_id: string
          user_id: string
        }
        Update: {
          accepted?: boolean
          company_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "encore_company_members_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "encore_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      encore_contact_flags: {
        Row: {
          created_at: string
          id: string
          kinds: string[]
          message_id: string
          sender_id: string
          thread_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          kinds: string[]
          message_id: string
          sender_id: string
          thread_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kinds?: string[]
          message_id?: string
          sender_id?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "encore_contact_flags_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encore_contact_flags_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "message_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      encore_deletion_receipts: {
        Row: {
          completed_at: string
          confirmation_code: string
        }
        Insert: {
          completed_at?: string
          confirmation_code: string
        }
        Update: {
          completed_at?: string
          confirmation_code?: string
        }
        Relationships: []
      }
      encore_event_day_updates: {
        Row: {
          actor_id: string
          booking_id: string
          created_at: string
          id: string
          kind: string
          note: string
        }
        Insert: {
          actor_id: string
          booking_id: string
          created_at?: string
          id?: string
          kind: string
          note?: string
        }
        Update: {
          actor_id?: string
          booking_id?: string
          created_at?: string
          id?: string
          kind?: string
          note?: string
        }
        Relationships: [
          {
            foreignKeyName: "encore_event_day_updates_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encore_event_day_updates_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      encore_event_lines: {
        Row: {
          booking_id: string | null
          event_id: string
          id: string
          package_id: string
        }
        Insert: {
          booking_id?: string | null
          event_id: string
          id?: string
          package_id: string
        }
        Update: {
          booking_id?: string | null
          event_id?: string
          id?: string
          package_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "encore_event_lines_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encore_event_lines_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "encore_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encore_event_lines_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
        ]
      }
      encore_events: {
        Row: {
          client_id: string
          company_id: string | null
          created_at: string
          event_date: string
          event_time: string
          guests: number
          id: string
          insurance_requested: boolean
          name: string
          preferences: string
          referral_id: string | null
          rental_ids: string[]
          request_token: string | null
          status: string
          venue: string
        }
        Insert: {
          client_id: string
          company_id?: string | null
          created_at?: string
          event_date: string
          event_time: string
          guests: number
          id?: string
          insurance_requested?: boolean
          name: string
          preferences?: string
          referral_id?: string | null
          rental_ids?: string[]
          request_token?: string | null
          status?: string
          venue: string
        }
        Update: {
          client_id?: string
          company_id?: string | null
          created_at?: string
          event_date?: string
          event_time?: string
          guests?: number
          id?: string
          insurance_requested?: boolean
          name?: string
          preferences?: string
          referral_id?: string | null
          rental_ids?: string[]
          request_token?: string | null
          status?: string
          venue?: string
        }
        Relationships: [
          {
            foreignKeyName: "encore_events_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "encore_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encore_events_referral_id_fkey"
            columns: ["referral_id"]
            isOneToOne: false
            referencedRelation: "encore_partners"
            referencedColumns: ["id"]
          },
        ]
      }
      encore_external_media: {
        Row: {
          artist_id: string
          connector_id: string
          created_at: string
          external_id: string
          id: string
          source_url: string
          status: string
          title: string
          user_id: string
        }
        Insert: {
          artist_id: string
          connector_id: string
          created_at?: string
          external_id: string
          id?: string
          source_url: string
          status?: string
          title: string
          user_id: string
        }
        Update: {
          artist_id?: string
          connector_id?: string
          created_at?: string
          external_id?: string
          id?: string
          source_url?: string
          status?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "encore_external_media_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "artists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encore_external_media_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      encore_health_events: {
        Row: {
          created_at: string
          event: string
          id: string
          status: number | null
        }
        Insert: {
          created_at?: string
          event: string
          id?: string
          status?: number | null
        }
        Update: {
          created_at?: string
          event?: string
          id?: string
          status?: number | null
        }
        Relationships: []
      }
      encore_instagram_oauth: {
        Row: {
          expires_at: string
          return_url: string
          state_hash: string
          user_id: string
        }
        Insert: {
          expires_at: string
          return_url: string
          state_hash: string
          user_id: string
        }
        Update: {
          expires_at?: string
          return_url?: string
          state_hash?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "encore_instagram_oauth_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      encore_integration_job_state: {
        Row: {
          calendar_cursor: string | null
          lease_until: string | null
          name: string
          sms_cursor: string | null
          sms_id: string | null
        }
        Insert: {
          calendar_cursor?: string | null
          lease_until?: string | null
          name: string
          sms_cursor?: string | null
          sms_id?: string | null
        }
        Update: {
          calendar_cursor?: string | null
          lease_until?: string | null
          name?: string
          sms_cursor?: string | null
          sms_id?: string | null
        }
        Relationships: []
      }
      encore_markets: {
        Row: {
          active: boolean
          city: string
          country: string
          created_at: string
          currency: string
          id: string
          time_zone: string
        }
        Insert: {
          active?: boolean
          city: string
          country?: string
          created_at?: string
          currency?: string
          id?: string
          time_zone?: string
        }
        Update: {
          active?: boolean
          city?: string
          country?: string
          created_at?: string
          currency?: string
          id?: string
          time_zone?: string
        }
        Relationships: []
      }
      encore_operations_cases: {
        Row: {
          assigned_to: string | null
          booking_id: string | null
          created_at: string
          description: string
          escalated_at: string | null
          first_response_at: string | null
          id: string
          kind: string
          opened_by: string
          proposal: Json
          resolved_at: string | null
          severity: string
          status: string
          subject: string
          updated_at: string
        }
        Insert: {
          assigned_to?: string | null
          booking_id?: string | null
          created_at?: string
          description: string
          escalated_at?: string | null
          first_response_at?: string | null
          id?: string
          kind: string
          opened_by: string
          proposal?: Json
          resolved_at?: string | null
          severity?: string
          status?: string
          subject: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          booking_id?: string | null
          created_at?: string
          description?: string
          escalated_at?: string | null
          first_response_at?: string | null
          id?: string
          kind?: string
          opened_by?: string
          proposal?: Json
          resolved_at?: string | null
          severity?: string
          status?: string
          subject?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "encore_operations_cases_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encore_operations_cases_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encore_operations_cases_opened_by_fkey"
            columns: ["opened_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      encore_operations_policy: {
        Row: {
          id: boolean
          updated_at: string
          values: Json
        }
        Insert: {
          id?: boolean
          updated_at?: string
          values?: Json
        }
        Update: {
          id?: boolean
          updated_at?: string
          values?: Json
        }
        Relationships: []
      }
      encore_partners: {
        Row: {
          code: string | null
          created_at: string
          id: string
          kind: string
          listing: string
          name: string
          payout_percent: number | null
          price: number | null
          published: boolean
        }
        Insert: {
          code?: string | null
          created_at?: string
          id?: string
          kind: string
          listing?: string
          name: string
          payout_percent?: number | null
          price?: number | null
          published?: boolean
        }
        Update: {
          code?: string | null
          created_at?: string
          id?: string
          kind?: string
          listing?: string
          name?: string
          payout_percent?: number | null
          price?: number | null
          published?: boolean
        }
        Relationships: []
      }
      encore_payment_ledger: {
        Row: {
          account_id: string
          amount_cents: number | null
          booking_id: string | null
          created_at: string
          currency: string
          external_reference: string | null
          id: string
          method: string
          original_entry_id: string | null
          processor: string
          purpose: string
          state: string
        }
        Insert: {
          account_id: string
          amount_cents?: number | null
          booking_id?: string | null
          created_at?: string
          currency?: string
          external_reference?: string | null
          id?: string
          method: string
          original_entry_id?: string | null
          processor: string
          purpose: string
          state?: string
        }
        Update: {
          account_id?: string
          amount_cents?: number | null
          booking_id?: string | null
          created_at?: string
          currency?: string
          external_reference?: string | null
          id?: string
          method?: string
          original_entry_id?: string | null
          processor?: string
          purpose?: string
          state?: string
        }
        Relationships: [
          {
            foreignKeyName: "encore_payment_ledger_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encore_payment_ledger_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encore_payment_ledger_original_entry_id_fkey"
            columns: ["original_entry_id"]
            isOneToOne: false
            referencedRelation: "encore_payment_ledger"
            referencedColumns: ["id"]
          },
        ]
      }
      encore_phone_contacts: {
        Row: {
          phone_e164: string
          stopped_at: string | null
          updated_at: string
          user_id: string
          verified_at: string
        }
        Insert: {
          phone_e164: string
          stopped_at?: string | null
          updated_at?: string
          user_id: string
          verified_at: string
        }
        Update: {
          phone_e164?: string
          stopped_at?: string | null
          updated_at?: string
          user_id?: string
          verified_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "encore_phone_contacts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      encore_phone_verifications: {
        Row: {
          expires_at: string
          phone_e164: string
          user_id: string
        }
        Insert: {
          expires_at: string
          phone_e164: string
          user_id: string
        }
        Update: {
          expires_at?: string
          phone_e164?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "encore_phone_verifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      encore_plan_interest: {
        Row: {
          created_at: string
          plan: string
          user_id: string
        }
        Insert: {
          created_at?: string
          plan: string
          user_id: string
        }
        Update: {
          created_at?: string
          plan?: string
          user_id?: string
        }
        Relationships: []
      }
      encore_pro_entitlements: {
        Row: {
          active: boolean
          artist_id: string
          expires_at: string
          source: string
        }
        Insert: {
          active?: boolean
          artist_id: string
          expires_at: string
          source: string
        }
        Update: {
          active?: boolean
          artist_id?: string
          expires_at?: string
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "encore_pro_entitlements_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: true
            referencedRelation: "artists"
            referencedColumns: ["id"]
          },
        ]
      }
      encore_rate_windows: {
        Row: {
          hits: number
          scope: string
          subject: string
          window_start: string
        }
        Insert: {
          hits?: number
          scope: string
          subject: string
          window_start: string
        }
        Update: {
          hits?: number
          scope?: string
          subject?: string
          window_start?: string
        }
        Relationships: []
      }
      encore_reminders: {
        Row: {
          booking_id: string
          enabled: boolean
          id: string
          last_sent_on: string | null
          next_on: string
          user_id: string
        }
        Insert: {
          booking_id: string
          enabled?: boolean
          id?: string
          last_sent_on?: string | null
          next_on: string
          user_id: string
        }
        Update: {
          booking_id?: string
          enabled?: boolean
          id?: string
          last_sent_on?: string | null
          next_on?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "encore_reminders_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      encore_risk_reviews: {
        Row: {
          adjustment: number | null
          case_id: string | null
          category: string
          created_at: string
          id: string
          reason: string
          reviewed_by: string
          supersedes: string | null
          user_id: string
        }
        Insert: {
          adjustment?: number | null
          case_id?: string | null
          category: string
          created_at?: string
          id?: string
          reason: string
          reviewed_by: string
          supersedes?: string | null
          user_id: string
        }
        Update: {
          adjustment?: number | null
          case_id?: string | null
          category?: string
          created_at?: string
          id?: string
          reason?: string
          reviewed_by?: string
          supersedes?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "encore_risk_reviews_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "encore_operations_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encore_risk_reviews_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encore_risk_reviews_supersedes_fkey"
            columns: ["supersedes"]
            isOneToOne: false
            referencedRelation: "encore_risk_reviews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encore_risk_reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      encore_score_appeals: {
        Row: {
          created_at: string
          decided_by: string | null
          decision_note: string | null
          id: string
          reason: string
          review_id: string
          state: string
          user_id: string
        }
        Insert: {
          created_at?: string
          decided_by?: string | null
          decision_note?: string | null
          id?: string
          reason: string
          review_id: string
          state?: string
          user_id: string
        }
        Update: {
          created_at?: string
          decided_by?: string | null
          decision_note?: string | null
          id?: string
          reason?: string
          review_id?: string
          state?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "encore_score_appeals_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "encore_risk_reviews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encore_score_appeals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      encore_share_attribution: {
        Row: {
          campaign: string
          created_at: string
          id: string
          medium: string
          path: string
          source: string
          user_id: string
        }
        Insert: {
          campaign: string
          created_at?: string
          id?: string
          medium: string
          path: string
          source: string
          user_id: string
        }
        Update: {
          campaign?: string
          created_at?: string
          id?: string
          medium?: string
          path?: string
          source?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "encore_share_attribution_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      encore_sms_delivery: {
        Row: {
          created_at: string
          notification_id: string
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          notification_id: string
          status: string
          user_id: string
        }
        Update: {
          created_at?: string
          notification_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "encore_sms_delivery_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: true
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encore_sms_delivery_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      encore_user_blocks: {
        Row: {
          blocked_id: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          blocked_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          blocked_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "encore_user_blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encore_user_blocks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      founding_applications: {
        Row: {
          application_id: string | null
          approved_at: string | null
          artist_id: string | null
          category: string
          claim_id: string | null
          contact: string
          created_at: string
          fee_expires_at: string | null
          id: string
          invite_id: string | null
          links: Json
          neighborhood: string
          sample_url: string
          slot: number | null
          stage_name: string
          status: string
          user_id: string
        }
        Insert: {
          application_id?: string | null
          approved_at?: string | null
          artist_id?: string | null
          category: string
          claim_id?: string | null
          contact: string
          created_at?: string
          fee_expires_at?: string | null
          id?: string
          invite_id?: string | null
          links?: Json
          neighborhood: string
          sample_url: string
          slot?: number | null
          stage_name: string
          status?: string
          user_id: string
        }
        Update: {
          application_id?: string | null
          approved_at?: string | null
          artist_id?: string | null
          category?: string
          claim_id?: string | null
          contact?: string
          created_at?: string
          fee_expires_at?: string | null
          id?: string
          invite_id?: string | null
          links?: Json
          neighborhood?: string
          sample_url?: string
          slot?: number | null
          stage_name?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "founding_applications_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "artist_applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "founding_applications_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "artists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "founding_applications_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "listing_claims"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "founding_applications_invite_id_fkey"
            columns: ["invite_id"]
            isOneToOne: false
            referencedRelation: "founding_invites"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "founding_applications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      founding_invites: {
        Row: {
          active: boolean
          code: string
          created_at: string
          created_by: string
          id: string
          label: string
          max_uses: number
          uses: number
        }
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          created_by: string
          id?: string
          label: string
          max_uses: number
          uses?: number
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          created_by?: string
          id?: string
          label?: string
          max_uses?: number
          uses?: number
        }
        Relationships: [
          {
            foreignKeyName: "founding_invites_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      gigs: {
        Row: {
          budget: number | null
          categories: string[]
          client_id: string
          created_at: string
          event_date: string | null
          event_type: string
          guests: number
          id: string
          preferences: string
          status: string
          title: string
          venue: string
        }
        Insert: {
          budget?: number | null
          categories?: string[]
          client_id: string
          created_at?: string
          event_date?: string | null
          event_type: string
          guests?: number
          id?: string
          preferences?: string
          status?: string
          title: string
          venue?: string
        }
        Update: {
          budget?: number | null
          categories?: string[]
          client_id?: string
          created_at?: string
          event_date?: string | null
          event_type?: string
          guests?: number
          id?: string
          preferences?: string
          status?: string
          title?: string
          venue?: string
        }
        Relationships: []
      }
      integration_preferences: {
        Row: {
          analytics_consent: boolean
          locale: string
          marketing_consent: boolean
          sms_opt_in: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          analytics_consent?: boolean
          locale?: string
          marketing_consent?: boolean
          sms_opt_in?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          analytics_consent?: boolean
          locale?: string
          marketing_consent?: boolean
          sms_opt_in?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "integration_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      integration_settings: {
        Row: {
          enabled: boolean
          provider: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          enabled?: boolean
          provider: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          enabled?: boolean
          provider?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      journal_articles: {
        Row: {
          artist_id: string | null
          author_id: string | null
          author_name: string
          content: Json
          content_type: string
          cover_alt: string
          cover_path: string | null
          created_at: string
          example: boolean
          excerpt: string
          id: string
          publish_at: string | null
          slug: string
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          artist_id?: string | null
          author_id?: string | null
          author_name?: string
          content?: Json
          content_type?: string
          cover_alt?: string
          cover_path?: string | null
          created_at?: string
          example?: boolean
          excerpt?: string
          id?: string
          publish_at?: string | null
          slug: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          artist_id?: string | null
          author_id?: string | null
          author_name?: string
          content?: Json
          content_type?: string
          cover_alt?: string
          cover_path?: string | null
          created_at?: string
          example?: boolean
          excerpt?: string
          id?: string
          publish_at?: string | null
          slug?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "journal_articles_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "artists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "journal_articles_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      legal_acceptances: {
        Row: {
          acknowledged_at: string
          document_slug: string
          draft: boolean
          id: string
          user_id: string
          version: string
        }
        Insert: {
          acknowledged_at?: string
          document_slug: string
          draft?: boolean
          id?: string
          user_id: string
          version: string
        }
        Update: {
          acknowledged_at?: string
          document_slug?: string
          draft?: boolean
          id?: string
          user_id?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "legal_acceptances_document_slug_fkey"
            columns: ["document_slug"]
            isOneToOne: false
            referencedRelation: "legal_document_versions"
            referencedColumns: ["slug"]
          },
        ]
      }
      legal_document_versions: {
        Row: {
          draft: boolean
          slug: string
          updated_at: string
          version: string
        }
        Insert: {
          draft?: boolean
          slug: string
          updated_at?: string
          version?: string
        }
        Update: {
          draft?: boolean
          slug?: string
          updated_at?: string
          version?: string
        }
        Relationships: []
      }
      listing_claims: {
        Row: {
          artist_id: string
          created_at: string
          evidence: string
          id: string
          notes: string
          status: string
          user_id: string
        }
        Insert: {
          artist_id: string
          created_at?: string
          evidence: string
          id?: string
          notes?: string
          status?: string
          user_id: string
        }
        Update: {
          artist_id?: string
          created_at?: string
          evidence?: string
          id?: string
          notes?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_claims_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "artists"
            referencedColumns: ["id"]
          },
        ]
      }
      message_threads: {
        Row: {
          bid_id: string | null
          booking_id: string | null
          created_at: string
          gig_id: string | null
          id: string
          subject: string
        }
        Insert: {
          bid_id?: string | null
          booking_id?: string | null
          created_at?: string
          gig_id?: string | null
          id?: string
          subject?: string
        }
        Update: {
          bid_id?: string | null
          booking_id?: string | null
          created_at?: string
          gig_id?: string | null
          id?: string
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_threads_bid_id_fkey"
            columns: ["bid_id"]
            isOneToOne: true
            referencedRelation: "bids"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_threads_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_threads_gig_id_fkey"
            columns: ["gig_id"]
            isOneToOne: false
            referencedRelation: "gigs"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          client_token: string | null
          created_at: string
          id: string
          moderated: boolean
          sender_id: string
          thread_id: string
        }
        Insert: {
          body: string
          client_token?: string | null
          created_at?: string
          id?: string
          moderated?: boolean
          sender_id: string
          thread_id: string
        }
        Update: {
          body?: string
          client_token?: string | null
          created_at?: string
          id?: string
          moderated?: boolean
          sender_id?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "message_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      mobile_devices: {
        Row: {
          enabled: boolean
          id: string
          installation_id: string
          platform: string
          preferences: Json
          token: string
          updated_at: string
          user_id: string
        }
        Insert: {
          enabled?: boolean
          id?: string
          installation_id: string
          platform: string
          preferences?: Json
          token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          enabled?: boolean
          id?: string
          installation_id?: string
          platform?: string
          preferences?: Json
          token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mobile_devices_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          settings: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          settings?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          settings?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          email_state: string
          event_key: string | null
          href: string
          id: string
          kind: string
          read_at: string | null
          title: string
          user_id: string
        }
        Insert: {
          body?: string
          created_at?: string
          email_state?: string
          event_key?: string | null
          href?: string
          id?: string
          kind?: string
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          email_state?: string
          event_key?: string | null
          href?: string
          id?: string
          kind?: string
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      packages: {
        Row: {
          add_ons: Json
          artist_id: string
          duration: number
          id: string
          inclusions: Json
          name: string
          price: number
          price_unit: string
        }
        Insert: {
          add_ons?: Json
          artist_id: string
          duration: number
          id?: string
          inclusions?: Json
          name: string
          price: number
          price_unit?: string
        }
        Update: {
          add_ons?: Json
          artist_id?: string
          duration?: number
          id?: string
          inclusions?: Json
          name?: string
          price?: number
          price_unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "packages_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "artists"
            referencedColumns: ["id"]
          },
        ]
      }
      pricing_policy: {
        Row: {
          artist_fee_percent: number | null
          attorney_billing: string
          attorney_fee: number | null
          cancellation: string | null
          client_service_percent: number | null
          confirmed: boolean
          counsel_confirmed: boolean
          deposit_percent: number | null
          fee_percent: number | null
          flat_fee: number | null
          founding_artist_fee_percent: number | null
          id: boolean
          instant_payout_percent: number | null
          liability: string | null
          minimum_fee: number | null
          pro_artist_fee_percent: number | null
          processing_flat: number | null
          processing_percent: number | null
          profit_enabled: boolean
          rider: string | null
          tax_percent: number | null
          travel_rule: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          artist_fee_percent?: number | null
          attorney_billing?: string
          attorney_fee?: number | null
          cancellation?: string | null
          client_service_percent?: number | null
          confirmed?: boolean
          counsel_confirmed?: boolean
          deposit_percent?: number | null
          fee_percent?: number | null
          flat_fee?: number | null
          founding_artist_fee_percent?: number | null
          id?: boolean
          instant_payout_percent?: number | null
          liability?: string | null
          minimum_fee?: number | null
          pro_artist_fee_percent?: number | null
          processing_flat?: number | null
          processing_percent?: number | null
          profit_enabled?: boolean
          rider?: string | null
          tax_percent?: number | null
          travel_rule?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          artist_fee_percent?: number | null
          attorney_billing?: string
          attorney_fee?: number | null
          cancellation?: string | null
          client_service_percent?: number | null
          confirmed?: boolean
          counsel_confirmed?: boolean
          deposit_percent?: number | null
          fee_percent?: number | null
          flat_fee?: number | null
          founding_artist_fee_percent?: number | null
          id?: boolean
          instant_payout_percent?: number | null
          liability?: string | null
          minimum_fee?: number | null
          pro_artist_fee_percent?: number | null
          processing_flat?: number | null
          processing_percent?: number | null
          profit_enabled?: boolean
          rider?: string | null
          tax_percent?: number | null
          travel_rule?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          deleted_at: string | null
          display_name: string
          id: string
          preferences: Json
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          deleted_at?: string | null
          display_name?: string
          id: string
          preferences?: Json
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          deleted_at?: string | null
          display_name?: string
          id?: string
          preferences?: Json
        }
        Relationships: []
      }
      reviews: {
        Row: {
          artist_id: string | null
          body: string
          booking_id: string
          category_ratings: Json
          created_at: string
          direction: string
          id: string
          moderated: boolean
          rating: number
          reviewer_id: string
          subject_id: string
        }
        Insert: {
          artist_id?: string | null
          body?: string
          booking_id: string
          category_ratings?: Json
          created_at?: string
          direction: string
          id?: string
          moderated?: boolean
          rating: number
          reviewer_id: string
          subject_id: string
        }
        Update: {
          artist_id?: string | null
          body?: string
          booking_id?: string
          category_ratings?: Json
          created_at?: string
          direction?: string
          id?: string
          moderated?: boolean
          rating?: number
          reviewer_id?: string
          subject_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "artists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      thread_members: {
        Row: {
          last_read_at: string
          thread_id: string
          user_id: string
        }
        Insert: {
          last_read_at?: string
          thread_id: string
          user_id: string
        }
        Update: {
          last_read_at?: string
          thread_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "thread_members_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "message_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vip_memberships: {
        Row: {
          created_at: string
          expires_at: string | null
          id: string
          perks: Json
          tier: Database["public"]["Enums"]["artist_tier"]
          user_id: string
        }
        Insert: {
          created_at?: string
          expires_at?: string | null
          id?: string
          perks?: Json
          tier?: Database["public"]["Enums"]["artist_tier"]
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          id?: string
          perks?: Json
          tier?: Database["public"]["Enums"]["artist_tier"]
          user_id?: string
        }
        Relationships: []
      }
      wishlist_items: {
        Row: {
          artist_id: string
          created_at: string
          wishlist_id: string
        }
        Insert: {
          artist_id: string
          created_at?: string
          wishlist_id: string
        }
        Update: {
          artist_id?: string
          created_at?: string
          wishlist_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wishlist_items_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "artists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wishlist_items_wishlist_id_fkey"
            columns: ["wishlist_id"]
            isOneToOne: false
            referencedRelation: "wishlists"
            referencedColumns: ["id"]
          },
        ]
      }
      wishlists: {
        Row: {
          created_at: string
          id: string
          name: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      booking_participant: {
        Args: { _booking: string; _user: string }
        Returns: boolean
      }
      encore_accept_company: { Args: { c: string }; Returns: undefined }
      encore_accept_legal: { Args: { _versions: Json }; Returns: undefined }
      encore_account_active: { Args: never; Returns: boolean }
      encore_apply_calendar_block: {
        Args: { _end: string; _external: string; _start: string; _user: string }
        Returns: string
      }
      encore_calendar_edit: { Args: { _data: Json }; Returns: Json }
      encore_clear_calendar_blocks: {
        Args: { _user: string }
        Returns: undefined
      }
      encore_close_account: { Args: { _user: string }; Returns: undefined }
      encore_company_member: {
        Args: { c: string; u: string }
        Returns: boolean
      }
      encore_confirm_phone: {
        Args: { _phone: string; _user: string }
        Returns: undefined
      }
      encore_delete_instagram_data: {
        Args: { _confirmation_code: string; _provider_user_id: string }
        Returns: undefined
      }
      encore_due_reminders: { Args: never; Returns: number }
      encore_escalate_support: { Args: never; Returns: number }
      encore_event_access: { Args: { e: string; u: string }; Returns: boolean }
      encore_event_day_update: {
        Args: { _booking: string; _kind: string; _note: string }
        Returns: string
      }
      encore_featured_artists: {
        Args: never
        Returns: {
          artist_id: string
        }[]
      }
      encore_finish_action: {
        Args: { _action: string; _data: Json }
        Returns: Json
      }
      encore_founding_action: {
        Args: { _action: string; _data: Json }
        Returns: Json
      }
      encore_founding_public: { Args: never; Returns: Json }
      encore_governance: {
        Args: { _action: string; _data: Json }
        Returns: string
      }
      encore_grant_editor: {
        Args: { _enabled: boolean; _user: string }
        Returns: undefined
      }
      encore_integration_setting: {
        Args: { _enabled: boolean; _provider: string }
        Returns: undefined
      }
      encore_is_editor: { Args: { _user: string }; Returns: boolean }
      encore_availability_inquiry: {
        Args: { _data: Json }
        Returns: Json
      }
      encore_confirm_booking: {
        Args: { _data: Json }
        Returns: Json
      }
      encore_marketplace: {
        Args: { _action: string; _data: Json }
        Returns: Json
      }
      encore_mask_contact: { Args: { t: string }; Returns: string }
      encore_message_page: {
        Args: { _before?: string; _before_id?: string; _thread: string }
        Returns: {
          body: string
          client_token: string | null
          created_at: string
          id: string
          moderated: boolean
          sender_id: string
          thread_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "messages"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      encore_operations_action: {
        Args: { _action: string; _data: Json }
        Returns: string
      }
      encore_operations_execute: {
        Args: { _case: string; _note: string }
        Returns: string
      }
      encore_phase_three: {
        Args: { _action: string; _data: Json }
        Returns: Json
      }
      encore_pro_analytics: { Args: never; Returns: Json }
      encore_profile_counts: { Args: { _artist: string }; Returns: Json }
      encore_profit: { Args: { _action: string; _data: Json }; Returns: Json }
      encore_profit_report: { Args: never; Returns: Json }
      encore_reassign_booking: {
        Args: { _artist: string; _booking: string; _notes: string }
        Returns: string
      }
      encore_record_view: { Args: { _artist: string }; Returns: undefined }
      encore_record_view_throttled: {
        Args: { _artist: string; _visitor: string }
        Returns: boolean
      }
      encore_refresh_contract: { Args: { _id: string }; Returns: string }
      encore_refresh_scores: { Args: never; Returns: number }
      encore_run_reminders: { Args: never; Returns: number }
      encore_safe_message: {
        Args: { _body: string; _thread: string; _token: string }
        Returns: {
          body: string
          client_token: string | null
          created_at: string
          id: string
          moderated: boolean
          sender_id: string
          thread_id: string
        }
        SetofOptions: {
          from: "*"
          to: "messages"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      encore_safe_messages: {
        Args: never
        Returns: {
          body: string
          client_token: string | null
          created_at: string
          id: string
          moderated: boolean
          sender_id: string
          thread_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "messages"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      encore_set_market: {
        Args: { _active: boolean; _city: string; _zone: string }
        Returns: string
      }
      encore_sign_verified: {
        Args: {
          _actor: string
          _contract: string
          _ip: string
          _name: string
          _source: string
          _version: number
        }
        Returns: Json
      }
      encore_take_limit: {
        Args: { _scope: string; _subject: string }
        Returns: Json
      }
      encore_update_partner: {
        Args: {
          _id: string
          _percent: number
          _price: number
          _published: boolean
        }
        Returns: undefined
      }
      encore_upload_limit: { Args: never; Returns: boolean }
      grant_encore_role: {
        Args: { _role: Database["public"]["Enums"]["app_role"]; _user: string }
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      thread_participant: {
        Args: { _thread: string; _user: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "client" | "artist" | "ops" | "attorney"
      artist_tier: "Essential" | "Signature" | "Premier"
      booking_status:
        | "requested"
        | "quoted"
        | "accepted"
        | "contract_pending"
        | "attorney_review"
        | "signed"
        | "paid_deposit"
        | "confirmed"
        | "completed"
        | "cancelled"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["client", "artist", "ops", "attorney"],
      artist_tier: ["Essential", "Signature", "Premier"],
      booking_status: [
        "requested",
        "quoted",
        "accepted",
        "contract_pending",
        "attorney_review",
        "signed",
        "paid_deposit",
        "confirmed",
        "completed",
        "cancelled",
      ],
    },
  },
} as const
