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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      contracts: {
        Row: {
          auto_renew: boolean
          contract_no: string | null
          contract_type: Database["public"]["Enums"]["contract_type"]
          created_at: string
          currency: string
          customer_id: string
          end_date: string | null
          entrapment_response_minutes: number
          id: string
          includes_parts: boolean
          is_active: boolean
          monthly_fee: number
          notes: string | null
          organization_id: string
          response_time_minutes: number
          site_id: string | null
          start_date: string
          updated_at: string
          visits_per_month: number
        }
        Insert: {
          auto_renew?: boolean
          contract_no?: string | null
          contract_type?: Database["public"]["Enums"]["contract_type"]
          created_at?: string
          currency?: string
          customer_id: string
          end_date?: string | null
          entrapment_response_minutes?: number
          id?: string
          includes_parts?: boolean
          is_active?: boolean
          monthly_fee?: number
          notes?: string | null
          organization_id: string
          response_time_minutes?: number
          site_id?: string | null
          start_date: string
          updated_at?: string
          visits_per_month?: number
        }
        Update: {
          auto_renew?: boolean
          contract_no?: string | null
          contract_type?: Database["public"]["Enums"]["contract_type"]
          created_at?: string
          currency?: string
          customer_id?: string
          end_date?: string | null
          entrapment_response_minutes?: number
          id?: string
          includes_parts?: boolean
          is_active?: boolean
          monthly_fee?: number
          notes?: string | null
          organization_id?: string
          response_time_minutes?: number
          site_id?: string | null
          start_date?: string
          updated_at?: string
          visits_per_month?: number
        }
        Relationships: [
          {
            foreignKeyName: "contracts_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contracts_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "v_elevator_health"
            referencedColumns: ["customer_id"]
          },
          {
            foreignKeyName: "contracts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contracts_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contracts_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "v_elevator_health"
            referencedColumns: ["site_id"]
          },
          {
            foreignKeyName: "contracts_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "v_sites"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          address: string | null
          city: string | null
          code: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          customer_type: string
          district: string | null
          email: string | null
          id: string
          is_active: boolean
          name: string
          notes: string | null
          organization_id: string
          payment_term_days: number
          phone: string | null
          risk_note: string | null
          tax_number: string | null
          tax_office: string | null
          updated_at: string
        }
        Insert: {
          address?: string | null
          city?: string | null
          code?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          customer_type?: string
          district?: string | null
          email?: string | null
          id?: string
          is_active?: boolean
          name: string
          notes?: string | null
          organization_id: string
          payment_term_days?: number
          phone?: string | null
          risk_note?: string | null
          tax_number?: string | null
          tax_office?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          city?: string | null
          code?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          customer_type?: string
          district?: string | null
          email?: string | null
          id?: string
          is_active?: boolean
          name?: string
          notes?: string | null
          organization_id?: string
          payment_term_days?: number
          phone?: string | null
          risk_note?: string | null
          tax_number?: string | null
          tax_office?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      elevators: {
        Row: {
          brand: string | null
          capacity_kg: number | null
          code: string
          control_panel_brand: string | null
          created_at: string
          door_brand: string | null
          drive_type: Database["public"]["Enums"]["drive_type"]
          elevator_type: Database["public"]["Enums"]["elevator_type"]
          floors: number | null
          has_machine_room: boolean
          id: string
          inspection_body: string | null
          inspection_label: Database["public"]["Enums"]["inspection_label"]
          installation_date: string | null
          is_active: boolean
          last_inspection_at: string | null
          last_maintenance_at: string | null
          maintenance_interval_days: number
          model: string | null
          next_inspection_due: string | null
          next_maintenance_due: string | null
          notes: string | null
          organization_id: string
          person_capacity: number | null
          photo_url: string | null
          qr_token: string | null
          registration_no: string | null
          serial_no: string | null
          site_id: string
          speed_mps: number | null
          stops: number | null
          updated_at: string
          warranty_end_date: string | null
        }
        Insert: {
          brand?: string | null
          capacity_kg?: number | null
          code: string
          control_panel_brand?: string | null
          created_at?: string
          door_brand?: string | null
          drive_type?: Database["public"]["Enums"]["drive_type"]
          elevator_type?: Database["public"]["Enums"]["elevator_type"]
          floors?: number | null
          has_machine_room?: boolean
          id?: string
          inspection_body?: string | null
          inspection_label?: Database["public"]["Enums"]["inspection_label"]
          installation_date?: string | null
          is_active?: boolean
          last_inspection_at?: string | null
          last_maintenance_at?: string | null
          maintenance_interval_days?: number
          model?: string | null
          next_inspection_due?: string | null
          next_maintenance_due?: string | null
          notes?: string | null
          organization_id: string
          person_capacity?: number | null
          photo_url?: string | null
          qr_token?: string | null
          registration_no?: string | null
          serial_no?: string | null
          site_id: string
          speed_mps?: number | null
          stops?: number | null
          updated_at?: string
          warranty_end_date?: string | null
        }
        Update: {
          brand?: string | null
          capacity_kg?: number | null
          code?: string
          control_panel_brand?: string | null
          created_at?: string
          door_brand?: string | null
          drive_type?: Database["public"]["Enums"]["drive_type"]
          elevator_type?: Database["public"]["Enums"]["elevator_type"]
          floors?: number | null
          has_machine_room?: boolean
          id?: string
          inspection_body?: string | null
          inspection_label?: Database["public"]["Enums"]["inspection_label"]
          installation_date?: string | null
          is_active?: boolean
          last_inspection_at?: string | null
          last_maintenance_at?: string | null
          maintenance_interval_days?: number
          model?: string | null
          next_inspection_due?: string | null
          next_maintenance_due?: string | null
          notes?: string | null
          organization_id?: string
          person_capacity?: number | null
          photo_url?: string | null
          qr_token?: string | null
          registration_no?: string | null
          serial_no?: string | null
          site_id?: string
          speed_mps?: number | null
          stops?: number | null
          updated_at?: string
          warranty_end_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "elevators_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "elevators_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "elevators_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "v_elevator_health"
            referencedColumns: ["site_id"]
          },
          {
            foreignKeyName: "elevators_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "v_sites"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          email: string | null
          expires_at: string
          full_name: string
          id: string
          organization_id: string
          phone: string | null
          revoked_at: string | null
          role: Database["public"]["Enums"]["user_role"]
          technician_id: string | null
          used_at: string | null
          used_by: string | null
        }
        Insert: {
          code?: string
          created_at?: string
          created_by?: string | null
          email?: string | null
          expires_at?: string
          full_name: string
          id?: string
          organization_id: string
          phone?: string | null
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          technician_id?: string | null
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          email?: string | null
          expires_at?: string
          full_name?: string
          id?: string
          organization_id?: string
          phone?: string | null
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          technician_id?: string | null
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invitations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "technicians"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "v_technician_performance"
            referencedColumns: ["technician_id"]
          },
          {
            foreignKeyName: "invitations_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "v_technicians"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "v_technicians_live"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_used_by_fkey"
            columns: ["used_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_counters: {
        Row: {
          last_seq: number
          organization_id: string
          year: number
        }
        Insert: {
          last_seq?: number
          organization_id: string
          year: number
        }
        Update: {
          last_seq?: number
          organization_id?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoice_counters_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_lines: {
        Row: {
          description: string
          id: string
          invoice_id: string
          line_total: number | null
          organization_id: string
          quantity: number
          sort_order: number
          tax_rate: number
          unit: string
          unit_price: number
        }
        Insert: {
          description: string
          id?: string
          invoice_id: string
          line_total?: number | null
          organization_id: string
          quantity?: number
          sort_order?: number
          tax_rate?: number
          unit?: string
          unit_price?: number
        }
        Update: {
          description?: string
          id?: string
          invoice_id?: string
          line_total?: number | null
          organization_id?: string
          quantity?: number
          sort_order?: number
          tax_rate?: number
          unit?: string
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoice_lines_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_lines_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          created_at: string
          created_by: string | null
          currency: string
          customer_id: string
          discount: number
          due_date: string | null
          id: string
          invoice_no: string | null
          issue_date: string
          notes: string | null
          organization_id: string
          status: Database["public"]["Enums"]["invoice_status"]
          subtotal: number
          tax_total: number
          total: number
          updated_at: string
          work_order_id: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          currency?: string
          customer_id: string
          discount?: number
          due_date?: string | null
          id?: string
          invoice_no?: string | null
          issue_date?: string
          notes?: string | null
          organization_id: string
          status?: Database["public"]["Enums"]["invoice_status"]
          subtotal?: number
          tax_total?: number
          total?: number
          updated_at?: string
          work_order_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          currency?: string
          customer_id?: string
          discount?: number
          due_date?: string | null
          id?: string
          invoice_no?: string | null
          issue_date?: string
          notes?: string | null
          organization_id?: string
          status?: Database["public"]["Enums"]["invoice_status"]
          subtotal?: number
          tax_total?: number
          total?: number
          updated_at?: string
          work_order_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "v_elevator_health"
            referencedColumns: ["customer_id"]
          },
          {
            foreignKeyName: "invoices_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "v_work_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      maintenance_plans: {
        Row: {
          checklist_template: Json
          contract_id: string | null
          created_at: string
          elevator_id: string
          id: string
          interval_days: number
          is_active: boolean
          last_generated_at: string | null
          next_due_date: string
          organization_id: string
          preferred_technician_id: string | null
          updated_at: string
        }
        Insert: {
          checklist_template?: Json
          contract_id?: string | null
          created_at?: string
          elevator_id: string
          id?: string
          interval_days?: number
          is_active?: boolean
          last_generated_at?: string | null
          next_due_date: string
          organization_id: string
          preferred_technician_id?: string | null
          updated_at?: string
        }
        Update: {
          checklist_template?: Json
          contract_id?: string | null
          created_at?: string
          elevator_id?: string
          id?: string
          interval_days?: number
          is_active?: boolean
          last_generated_at?: string | null
          next_due_date?: string
          organization_id?: string
          preferred_technician_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "maintenance_plans_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maintenance_plans_elevator_id_fkey"
            columns: ["elevator_id"]
            isOneToOne: true
            referencedRelation: "elevators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maintenance_plans_elevator_id_fkey"
            columns: ["elevator_id"]
            isOneToOne: true
            referencedRelation: "v_elevator_health"
            referencedColumns: ["elevator_id"]
          },
          {
            foreignKeyName: "maintenance_plans_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maintenance_plans_preferred_technician_id_fkey"
            columns: ["preferred_technician_id"]
            isOneToOne: false
            referencedRelation: "technicians"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maintenance_plans_preferred_technician_id_fkey"
            columns: ["preferred_technician_id"]
            isOneToOne: false
            referencedRelation: "v_technician_performance"
            referencedColumns: ["technician_id"]
          },
          {
            foreignKeyName: "maintenance_plans_preferred_technician_id_fkey"
            columns: ["preferred_technician_id"]
            isOneToOne: false
            referencedRelation: "v_technicians"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maintenance_plans_preferred_technician_id_fkey"
            columns: ["preferred_technician_id"]
            isOneToOne: false
            referencedRelation: "v_technicians_live"
            referencedColumns: ["id"]
          },
        ]
      }
      materials: {
        Row: {
          barcode: string | null
          brand: string | null
          category: string | null
          code: string
          cost_price: number
          created_at: string
          id: string
          is_active: boolean
          is_serialized: boolean
          min_stock: number
          name: string
          notes: string | null
          organization_id: string
          photo_url: string | null
          sale_price: number
          tax_rate: number
          unit: string
          updated_at: string
        }
        Insert: {
          barcode?: string | null
          brand?: string | null
          category?: string | null
          code: string
          cost_price?: number
          created_at?: string
          id?: string
          is_active?: boolean
          is_serialized?: boolean
          min_stock?: number
          name: string
          notes?: string | null
          organization_id: string
          photo_url?: string | null
          sale_price?: number
          tax_rate?: number
          unit?: string
          updated_at?: string
        }
        Update: {
          barcode?: string | null
          brand?: string | null
          category?: string | null
          code?: string
          cost_price?: number
          created_at?: string
          id?: string
          is_active?: boolean
          is_serialized?: boolean
          min_stock?: number
          name?: string
          notes?: string | null
          organization_id?: string
          photo_url?: string | null
          sale_price?: number
          tax_rate?: number
          unit?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "materials_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          address: string | null
          base_price_monthly: number
          created_at: string
          default_labor_rate: number
          email: string | null
          id: string
          included_technicians: number
          logo_url: string | null
          min_labor_minutes: number
          name: string
          phone: string | null
          plan: string
          price_per_extra_technician: number
          settings: Json
          slug: string
          subscription_status: string
          tax_number: string | null
          timezone: string
          trial_ends_at: string | null
          updated_at: string
        }
        Insert: {
          address?: string | null
          base_price_monthly?: number
          created_at?: string
          default_labor_rate?: number
          email?: string | null
          id?: string
          included_technicians?: number
          logo_url?: string | null
          min_labor_minutes?: number
          name: string
          phone?: string | null
          plan?: string
          price_per_extra_technician?: number
          settings?: Json
          slug: string
          subscription_status?: string
          tax_number?: string | null
          timezone?: string
          trial_ends_at?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          base_price_monthly?: number
          created_at?: string
          default_labor_rate?: number
          email?: string | null
          id?: string
          included_technicians?: number
          logo_url?: string | null
          min_labor_minutes?: number
          name?: string
          phone?: string | null
          plan?: string
          price_per_extra_technician?: number
          settings?: Json
          slug?: string
          subscription_status?: string
          tax_number?: string | null
          timezone?: string
          trial_ends_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      platform_admins: {
        Row: {
          created_at: string
          full_name: string
          id: string
        }
        Insert: {
          created_at?: string
          full_name: string
          id: string
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string | null
          full_name: string
          id: string
          is_active: boolean
          last_seen_at: string | null
          organization_id: string | null
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id: string
          is_active?: boolean
          last_seen_at?: string | null
          organization_id?: string | null
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          is_active?: boolean
          last_seen_at?: string | null
          organization_id?: string | null
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          last_used_at: string | null
          organization_id: string
          p256dh: string
          profile_id: string
          user_agent: string | null
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          last_used_at?: string | null
          organization_id: string
          p256dh: string
          profile_id: string
          user_agent?: string | null
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          last_used_at?: string | null
          organization_id?: string
          p256dh?: string
          profile_id?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "push_subscriptions_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sites: {
        Row: {
          access_note: string | null
          address: string
          building_type: string | null
          city: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          customer_id: string
          district: string | null
          entrance_code: string | null
          floor_count: number | null
          id: string
          is_active: boolean
          key_note: string | null
          location: unknown
          name: string
          organization_id: string
          parking_note: string | null
          postal_code: string | null
          updated_at: string
        }
        Insert: {
          access_note?: string | null
          address: string
          building_type?: string | null
          city?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          customer_id: string
          district?: string | null
          entrance_code?: string | null
          floor_count?: number | null
          id?: string
          is_active?: boolean
          key_note?: string | null
          location?: unknown
          name: string
          organization_id: string
          parking_note?: string | null
          postal_code?: string | null
          updated_at?: string
        }
        Update: {
          access_note?: string | null
          address?: string
          building_type?: string | null
          city?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          customer_id?: string
          district?: string | null
          entrance_code?: string | null
          floor_count?: number | null
          id?: string
          is_active?: boolean
          key_note?: string | null
          location?: unknown
          name?: string
          organization_id?: string
          parking_note?: string | null
          postal_code?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sites_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sites_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "v_elevator_health"
            referencedColumns: ["customer_id"]
          },
          {
            foreignKeyName: "sites_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_items: {
        Row: {
          id: string
          location_id: string
          material_id: string
          min_quantity: number
          organization_id: string
          quantity: number
          updated_at: string
        }
        Insert: {
          id?: string
          location_id: string
          material_id: string
          min_quantity?: number
          organization_id: string
          quantity?: number
          updated_at?: string
        }
        Update: {
          id?: string
          location_id?: string
          material_id?: string
          min_quantity?: number
          organization_id?: string
          quantity?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_items_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "stock_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_items_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "v_stock_levels"
            referencedColumns: ["location_id"]
          },
          {
            foreignKeyName: "stock_items_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_items_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "v_stock_levels"
            referencedColumns: ["material_id"]
          },
          {
            foreignKeyName: "stock_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_locations: {
        Row: {
          address: string | null
          created_at: string
          id: string
          is_active: boolean
          name: string
          organization_id: string
          technician_id: string | null
          type: Database["public"]["Enums"]["stock_location_type"]
        }
        Insert: {
          address?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          organization_id: string
          technician_id?: string | null
          type?: Database["public"]["Enums"]["stock_location_type"]
        }
        Update: {
          address?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          organization_id?: string
          technician_id?: string | null
          type?: Database["public"]["Enums"]["stock_location_type"]
        }
        Relationships: [
          {
            foreignKeyName: "stock_locations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_locations_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "technicians"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_locations_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "v_technician_performance"
            referencedColumns: ["technician_id"]
          },
          {
            foreignKeyName: "stock_locations_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "v_technicians"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_locations_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "v_technicians_live"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_movements: {
        Row: {
          created_at: string
          created_by: string | null
          from_location_id: string | null
          id: number
          material_id: string
          note: string | null
          organization_id: string
          quantity: number
          to_location_id: string | null
          type: Database["public"]["Enums"]["stock_movement_type"]
          unit_cost: number | null
          work_order_id: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          from_location_id?: string | null
          id?: number
          material_id: string
          note?: string | null
          organization_id: string
          quantity: number
          to_location_id?: string | null
          type: Database["public"]["Enums"]["stock_movement_type"]
          unit_cost?: number | null
          work_order_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          from_location_id?: string | null
          id?: number
          material_id?: string
          note?: string | null
          organization_id?: string
          quantity?: number
          to_location_id?: string | null
          type?: Database["public"]["Enums"]["stock_movement_type"]
          unit_cost?: number | null
          work_order_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_from_location_id_fkey"
            columns: ["from_location_id"]
            isOneToOne: false
            referencedRelation: "stock_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_from_location_id_fkey"
            columns: ["from_location_id"]
            isOneToOne: false
            referencedRelation: "v_stock_levels"
            referencedColumns: ["location_id"]
          },
          {
            foreignKeyName: "stock_movements_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "v_stock_levels"
            referencedColumns: ["material_id"]
          },
          {
            foreignKeyName: "stock_movements_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_to_location_id_fkey"
            columns: ["to_location_id"]
            isOneToOne: false
            referencedRelation: "stock_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_to_location_id_fkey"
            columns: ["to_location_id"]
            isOneToOne: false
            referencedRelation: "v_stock_levels"
            referencedColumns: ["location_id"]
          },
          {
            foreignKeyName: "stock_movements_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "v_work_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      technician_locations: {
        Row: {
          accuracy: number | null
          battery_level: number | null
          created_at: string
          heading: number | null
          id: number
          location: unknown
          organization_id: string
          recorded_at: string
          speed: number | null
          technician_id: string
          work_order_id: string | null
        }
        Insert: {
          accuracy?: number | null
          battery_level?: number | null
          created_at?: string
          heading?: number | null
          id?: number
          location: unknown
          organization_id: string
          recorded_at?: string
          speed?: number | null
          technician_id: string
          work_order_id?: string | null
        }
        Update: {
          accuracy?: number | null
          battery_level?: number | null
          created_at?: string
          heading?: number | null
          id?: number
          location?: unknown
          organization_id?: string
          recorded_at?: string
          speed?: number | null
          technician_id?: string
          work_order_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_techloc_wo"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "v_work_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_techloc_wo"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "work_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "technician_locations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "technician_locations_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "technicians"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "technician_locations_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "v_technician_performance"
            referencedColumns: ["technician_id"]
          },
          {
            foreignKeyName: "technician_locations_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "v_technicians"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "technician_locations_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "v_technicians_live"
            referencedColumns: ["id"]
          },
        ]
      }
      technicians: {
        Row: {
          battery_level: number | null
          brands: string[]
          certifications: Json
          created_at: string
          current_accuracy: number | null
          current_heading: number | null
          current_location: unknown
          current_speed: number | null
          employee_code: string | null
          full_name: string
          home_base: unknown
          home_base_address: string | null
          id: string
          is_active: boolean
          is_on_call: boolean
          last_location_at: string | null
          max_daily_jobs: number
          organization_id: string
          phone: string | null
          profile_id: string | null
          skills: string[]
          status: Database["public"]["Enums"]["technician_status"]
          updated_at: string
          vehicle_plate: string | null
          work_end: string
          work_start: string
        }
        Insert: {
          battery_level?: number | null
          brands?: string[]
          certifications?: Json
          created_at?: string
          current_accuracy?: number | null
          current_heading?: number | null
          current_location?: unknown
          current_speed?: number | null
          employee_code?: string | null
          full_name: string
          home_base?: unknown
          home_base_address?: string | null
          id?: string
          is_active?: boolean
          is_on_call?: boolean
          last_location_at?: string | null
          max_daily_jobs?: number
          organization_id: string
          phone?: string | null
          profile_id?: string | null
          skills?: string[]
          status?: Database["public"]["Enums"]["technician_status"]
          updated_at?: string
          vehicle_plate?: string | null
          work_end?: string
          work_start?: string
        }
        Update: {
          battery_level?: number | null
          brands?: string[]
          certifications?: Json
          created_at?: string
          current_accuracy?: number | null
          current_heading?: number | null
          current_location?: unknown
          current_speed?: number | null
          employee_code?: string | null
          full_name?: string
          home_base?: unknown
          home_base_address?: string | null
          id?: string
          is_active?: boolean
          is_on_call?: boolean
          last_location_at?: string | null
          max_daily_jobs?: number
          organization_id?: string
          phone?: string | null
          profile_id?: string | null
          skills?: string[]
          status?: Database["public"]["Enums"]["technician_status"]
          updated_at?: string
          vehicle_plate?: string | null
          work_end?: string
          work_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "technicians_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "technicians_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wo_counters: {
        Row: {
          last_seq: number
          organization_id: string
          year: number
        }
        Insert: {
          last_seq?: number
          organization_id: string
          year: number
        }
        Update: {
          last_seq?: number
          organization_id?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "wo_counters_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      work_order_events: {
        Row: {
          actor_id: string | null
          actor_name: string | null
          created_at: string
          event_type: string
          from_status: Database["public"]["Enums"]["work_order_status"] | null
          id: number
          location: unknown
          meta: Json
          note: string | null
          occurred_at: string
          organization_id: string
          to_status: Database["public"]["Enums"]["work_order_status"] | null
          work_order_id: string
        }
        Insert: {
          actor_id?: string | null
          actor_name?: string | null
          created_at?: string
          event_type: string
          from_status?: Database["public"]["Enums"]["work_order_status"] | null
          id?: number
          location?: unknown
          meta?: Json
          note?: string | null
          occurred_at?: string
          organization_id: string
          to_status?: Database["public"]["Enums"]["work_order_status"] | null
          work_order_id: string
        }
        Update: {
          actor_id?: string | null
          actor_name?: string | null
          created_at?: string
          event_type?: string
          from_status?: Database["public"]["Enums"]["work_order_status"] | null
          id?: number
          location?: unknown
          meta?: Json
          note?: string | null
          occurred_at?: string
          organization_id?: string
          to_status?: Database["public"]["Enums"]["work_order_status"] | null
          work_order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_order_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_order_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_order_events_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "v_work_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_order_events_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      work_order_materials: {
        Row: {
          barcode: string | null
          client_uuid: string | null
          created_at: string
          created_by: string | null
          from_location_id: string | null
          id: string
          is_warranty: boolean
          material_id: string | null
          name_snapshot: string
          old_serial_no: string | null
          organization_id: string
          quantity: number
          serial_no: string | null
          tax_rate: number
          total: number | null
          unit: string
          unit_price: number
          work_order_id: string
        }
        Insert: {
          barcode?: string | null
          client_uuid?: string | null
          created_at?: string
          created_by?: string | null
          from_location_id?: string | null
          id?: string
          is_warranty?: boolean
          material_id?: string | null
          name_snapshot: string
          old_serial_no?: string | null
          organization_id: string
          quantity?: number
          serial_no?: string | null
          tax_rate?: number
          total?: number | null
          unit?: string
          unit_price?: number
          work_order_id: string
        }
        Update: {
          barcode?: string | null
          client_uuid?: string | null
          created_at?: string
          created_by?: string | null
          from_location_id?: string | null
          id?: string
          is_warranty?: boolean
          material_id?: string | null
          name_snapshot?: string
          old_serial_no?: string | null
          organization_id?: string
          quantity?: number
          serial_no?: string | null
          tax_rate?: number
          total?: number | null
          unit?: string
          unit_price?: number
          work_order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_order_materials_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_order_materials_from_location_id_fkey"
            columns: ["from_location_id"]
            isOneToOne: false
            referencedRelation: "stock_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_order_materials_from_location_id_fkey"
            columns: ["from_location_id"]
            isOneToOne: false
            referencedRelation: "v_stock_levels"
            referencedColumns: ["location_id"]
          },
          {
            foreignKeyName: "work_order_materials_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_order_materials_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "v_stock_levels"
            referencedColumns: ["material_id"]
          },
          {
            foreignKeyName: "work_order_materials_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_order_materials_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "v_work_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_order_materials_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      work_order_photos: {
        Row: {
          caption: string | null
          client_uuid: string | null
          created_at: string
          file_size: number | null
          id: string
          kind: string
          location: unknown
          organization_id: string
          storage_path: string
          taken_at: string | null
          uploaded_by: string | null
          work_order_id: string
        }
        Insert: {
          caption?: string | null
          client_uuid?: string | null
          created_at?: string
          file_size?: number | null
          id?: string
          kind?: string
          location?: unknown
          organization_id: string
          storage_path: string
          taken_at?: string | null
          uploaded_by?: string | null
          work_order_id: string
        }
        Update: {
          caption?: string | null
          client_uuid?: string | null
          created_at?: string
          file_size?: number | null
          id?: string
          kind?: string
          location?: unknown
          organization_id?: string
          storage_path?: string
          taken_at?: string | null
          uploaded_by?: string | null
          work_order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_order_photos_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_order_photos_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_order_photos_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "v_work_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_order_photos_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      work_orders: {
        Row: {
          accepted_at: string | null
          arrival_distance_m: number | null
          arrival_location: unknown
          arrived_at: string | null
          assigned_at: string | null
          assigned_by: string | null
          assigned_technician_id: string | null
          assignment_method: string | null
          assignment_reason: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          checklist: Json
          client_uuid: string | null
          completed_at: string | null
          contract_id: string | null
          created_at: string
          created_by: string | null
          customer_feedback: string | null
          customer_id: string | null
          customer_rating: number | null
          customer_signature_name: string | null
          customer_signature_path: string | null
          customer_signature_title: string | null
          description: string | null
          diagnosis: string | null
          discount: number
          duration_minutes: number | null
          elevator_id: string | null
          en_route_at: string | null
          entrapment_person_count: number | null
          entrapment_released_at: string | null
          fault_code: string | null
          followup_note: string | null
          id: string
          invoice_id: string | null
          is_billable: boolean
          is_entrapment: boolean
          labor_minutes: number | null
          labor_rate: number
          labor_total: number
          materials_total: number
          needs_followup: boolean
          organization_id: string
          paused_minutes: number
          priority: Database["public"]["Enums"]["work_order_priority"]
          recommendation: string | null
          reported_by_name: string | null
          reported_by_phone: string | null
          root_cause: string | null
          scheduled_end: string | null
          scheduled_start: string | null
          signed_at: string | null
          site_id: string | null
          sla_breached: boolean
          sla_due_at: string | null
          source: string
          started_at: string | null
          status: Database["public"]["Enums"]["work_order_status"]
          tax_rate: number
          title: string
          total_amount: number
          travel_distance_km: number | null
          travel_minutes: number | null
          type: Database["public"]["Enums"]["work_order_type"]
          updated_at: string
          wo_number: string | null
          work_done: string | null
        }
        Insert: {
          accepted_at?: string | null
          arrival_distance_m?: number | null
          arrival_location?: unknown
          arrived_at?: string | null
          assigned_at?: string | null
          assigned_by?: string | null
          assigned_technician_id?: string | null
          assignment_method?: string | null
          assignment_reason?: string | null
          cancel_reason?: string | null
          cancelled_at?: string | null
          checklist?: Json
          client_uuid?: string | null
          completed_at?: string | null
          contract_id?: string | null
          created_at?: string
          created_by?: string | null
          customer_feedback?: string | null
          customer_id?: string | null
          customer_rating?: number | null
          customer_signature_name?: string | null
          customer_signature_path?: string | null
          customer_signature_title?: string | null
          description?: string | null
          diagnosis?: string | null
          discount?: number
          duration_minutes?: number | null
          elevator_id?: string | null
          en_route_at?: string | null
          entrapment_person_count?: number | null
          entrapment_released_at?: string | null
          fault_code?: string | null
          followup_note?: string | null
          id?: string
          invoice_id?: string | null
          is_billable?: boolean
          is_entrapment?: boolean
          labor_minutes?: number | null
          labor_rate?: number
          labor_total?: number
          materials_total?: number
          needs_followup?: boolean
          organization_id: string
          paused_minutes?: number
          priority?: Database["public"]["Enums"]["work_order_priority"]
          recommendation?: string | null
          reported_by_name?: string | null
          reported_by_phone?: string | null
          root_cause?: string | null
          scheduled_end?: string | null
          scheduled_start?: string | null
          signed_at?: string | null
          site_id?: string | null
          sla_breached?: boolean
          sla_due_at?: string | null
          source?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["work_order_status"]
          tax_rate?: number
          title: string
          total_amount?: number
          travel_distance_km?: number | null
          travel_minutes?: number | null
          type?: Database["public"]["Enums"]["work_order_type"]
          updated_at?: string
          wo_number?: string | null
          work_done?: string | null
        }
        Update: {
          accepted_at?: string | null
          arrival_distance_m?: number | null
          arrival_location?: unknown
          arrived_at?: string | null
          assigned_at?: string | null
          assigned_by?: string | null
          assigned_technician_id?: string | null
          assignment_method?: string | null
          assignment_reason?: string | null
          cancel_reason?: string | null
          cancelled_at?: string | null
          checklist?: Json
          client_uuid?: string | null
          completed_at?: string | null
          contract_id?: string | null
          created_at?: string
          created_by?: string | null
          customer_feedback?: string | null
          customer_id?: string | null
          customer_rating?: number | null
          customer_signature_name?: string | null
          customer_signature_path?: string | null
          customer_signature_title?: string | null
          description?: string | null
          diagnosis?: string | null
          discount?: number
          duration_minutes?: number | null
          elevator_id?: string | null
          en_route_at?: string | null
          entrapment_person_count?: number | null
          entrapment_released_at?: string | null
          fault_code?: string | null
          followup_note?: string | null
          id?: string
          invoice_id?: string | null
          is_billable?: boolean
          is_entrapment?: boolean
          labor_minutes?: number | null
          labor_rate?: number
          labor_total?: number
          materials_total?: number
          needs_followup?: boolean
          organization_id?: string
          paused_minutes?: number
          priority?: Database["public"]["Enums"]["work_order_priority"]
          recommendation?: string | null
          reported_by_name?: string | null
          reported_by_phone?: string | null
          root_cause?: string | null
          scheduled_end?: string | null
          scheduled_start?: string | null
          signed_at?: string | null
          site_id?: string | null
          sla_breached?: boolean
          sla_due_at?: string | null
          source?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["work_order_status"]
          tax_rate?: number
          title?: string
          total_amount?: number
          travel_distance_km?: number | null
          travel_minutes?: number | null
          type?: Database["public"]["Enums"]["work_order_type"]
          updated_at?: string
          wo_number?: string | null
          work_done?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_wo_invoice"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_assigned_technician_id_fkey"
            columns: ["assigned_technician_id"]
            isOneToOne: false
            referencedRelation: "technicians"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_assigned_technician_id_fkey"
            columns: ["assigned_technician_id"]
            isOneToOne: false
            referencedRelation: "v_technician_performance"
            referencedColumns: ["technician_id"]
          },
          {
            foreignKeyName: "work_orders_assigned_technician_id_fkey"
            columns: ["assigned_technician_id"]
            isOneToOne: false
            referencedRelation: "v_technicians"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_assigned_technician_id_fkey"
            columns: ["assigned_technician_id"]
            isOneToOne: false
            referencedRelation: "v_technicians_live"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "v_elevator_health"
            referencedColumns: ["customer_id"]
          },
          {
            foreignKeyName: "work_orders_elevator_id_fkey"
            columns: ["elevator_id"]
            isOneToOne: false
            referencedRelation: "elevators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_elevator_id_fkey"
            columns: ["elevator_id"]
            isOneToOne: false
            referencedRelation: "v_elevator_health"
            referencedColumns: ["elevator_id"]
          },
          {
            foreignKeyName: "work_orders_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "v_elevator_health"
            referencedColumns: ["site_id"]
          },
          {
            foreignKeyName: "work_orders_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "v_sites"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      v_elevator_health: {
        Row: {
          address: string | null
          age_years: number | null
          brand: string | null
          breakdowns_12m: number | null
          code: string | null
          customer_id: string | null
          customer_name: string | null
          elevator_id: string | null
          elevator_type: Database["public"]["Enums"]["elevator_type"] | null
          entrapments_12m: number | null
          health_flag: string | null
          inspection_label:
            | Database["public"]["Enums"]["inspection_label"]
            | null
          installation_date: string | null
          last_breakdown_at: string | null
          last_maintenance_at: string | null
          model: string | null
          next_maintenance_due: string | null
          organization_id: string | null
          parts_cost_12m: number | null
          site_id: string | null
          site_name: string | null
        }
        Relationships: [
          {
            foreignKeyName: "elevators_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      v_sites: {
        Row: {
          access_note: string | null
          address: string | null
          building_type: string | null
          city: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string | null
          customer_id: string | null
          district: string | null
          entrance_code: string | null
          floor_count: number | null
          id: string | null
          is_active: boolean | null
          key_note: string | null
          lat: number | null
          lng: number | null
          location: unknown
          name: string | null
          organization_id: string | null
          parking_note: string | null
          postal_code: string | null
          updated_at: string | null
        }
        Insert: {
          access_note?: string | null
          address?: string | null
          building_type?: string | null
          city?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string | null
          customer_id?: string | null
          district?: string | null
          entrance_code?: string | null
          floor_count?: number | null
          id?: string | null
          is_active?: boolean | null
          key_note?: string | null
          lat?: never
          lng?: never
          location?: unknown
          name?: string | null
          organization_id?: string | null
          parking_note?: string | null
          postal_code?: string | null
          updated_at?: string | null
        }
        Update: {
          access_note?: string | null
          address?: string | null
          building_type?: string | null
          city?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string | null
          customer_id?: string | null
          district?: string | null
          entrance_code?: string | null
          floor_count?: number | null
          id?: string | null
          is_active?: boolean | null
          key_note?: string | null
          lat?: never
          lng?: never
          location?: unknown
          name?: string | null
          organization_id?: string | null
          parking_note?: string | null
          postal_code?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sites_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sites_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "v_elevator_health"
            referencedColumns: ["customer_id"]
          },
          {
            foreignKeyName: "sites_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      v_stock_levels: {
        Row: {
          barcode: string | null
          category: string | null
          code: string | null
          cost_price: number | null
          id: string | null
          is_low: boolean | null
          location_id: string | null
          location_name: string | null
          location_type:
            | Database["public"]["Enums"]["stock_location_type"]
            | null
          material_id: string | null
          material_name: string | null
          min_level: number | null
          organization_id: string | null
          quantity: number | null
          sale_price: number | null
          technician_id: string | null
          technician_name: string | null
          unit: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_locations_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "technicians"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_locations_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "v_technician_performance"
            referencedColumns: ["technician_id"]
          },
          {
            foreignKeyName: "stock_locations_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "v_technicians"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_locations_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "v_technicians_live"
            referencedColumns: ["id"]
          },
        ]
      }
      v_technician_performance: {
        Row: {
          avg_duration_min: number | null
          avg_rating: number | null
          avg_travel_min: number | null
          full_name: string | null
          jobs_30d: number | null
          jobs_7d: number | null
          jobs_today: number | null
          organization_id: string | null
          revenue_30d: number | null
          sla_breaches_30d: number | null
          technician_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "technicians_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      v_technicians: {
        Row: {
          battery_level: number | null
          brands: string[] | null
          certifications: Json | null
          created_at: string | null
          current_accuracy: number | null
          current_heading: number | null
          current_location: unknown
          current_speed: number | null
          employee_code: string | null
          full_name: string | null
          home_base: unknown
          home_base_address: string | null
          home_lat: number | null
          home_lng: number | null
          id: string | null
          is_active: boolean | null
          is_on_call: boolean | null
          last_location_at: string | null
          max_daily_jobs: number | null
          organization_id: string | null
          phone: string | null
          profile_id: string | null
          skills: string[] | null
          status: Database["public"]["Enums"]["technician_status"] | null
          updated_at: string | null
          vehicle_plate: string | null
          work_end: string | null
          work_start: string | null
        }
        Insert: {
          battery_level?: number | null
          brands?: string[] | null
          certifications?: Json | null
          created_at?: string | null
          current_accuracy?: number | null
          current_heading?: number | null
          current_location?: unknown
          current_speed?: number | null
          employee_code?: string | null
          full_name?: string | null
          home_base?: unknown
          home_base_address?: string | null
          home_lat?: never
          home_lng?: never
          id?: string | null
          is_active?: boolean | null
          is_on_call?: boolean | null
          last_location_at?: string | null
          max_daily_jobs?: number | null
          organization_id?: string | null
          phone?: string | null
          profile_id?: string | null
          skills?: string[] | null
          status?: Database["public"]["Enums"]["technician_status"] | null
          updated_at?: string | null
          vehicle_plate?: string | null
          work_end?: string | null
          work_start?: string | null
        }
        Update: {
          battery_level?: number | null
          brands?: string[] | null
          certifications?: Json | null
          created_at?: string | null
          current_accuracy?: number | null
          current_heading?: number | null
          current_location?: unknown
          current_speed?: number | null
          employee_code?: string | null
          full_name?: string | null
          home_base?: unknown
          home_base_address?: string | null
          home_lat?: never
          home_lng?: never
          id?: string | null
          is_active?: boolean | null
          is_on_call?: boolean | null
          last_location_at?: string | null
          max_daily_jobs?: number | null
          organization_id?: string | null
          phone?: string | null
          profile_id?: string | null
          skills?: string[] | null
          status?: Database["public"]["Enums"]["technician_status"] | null
          updated_at?: string | null
          vehicle_plate?: string | null
          work_end?: string | null
          work_start?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "technicians_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "technicians_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      v_technicians_live: {
        Row: {
          active_wo_number: string | null
          active_work_order_id: string | null
          battery_level: number | null
          brands: string[] | null
          completed_today: number | null
          full_name: string | null
          id: string | null
          is_online: boolean | null
          last_location_at: string | null
          lat: number | null
          lng: number | null
          open_jobs: number | null
          organization_id: string | null
          phone: string | null
          skills: string[] | null
          status: Database["public"]["Enums"]["technician_status"] | null
          vehicle_plate: string | null
        }
        Insert: {
          active_wo_number?: never
          active_work_order_id?: never
          battery_level?: number | null
          brands?: string[] | null
          completed_today?: never
          full_name?: string | null
          id?: string | null
          is_online?: never
          last_location_at?: string | null
          lat?: never
          lng?: never
          open_jobs?: never
          organization_id?: string | null
          phone?: string | null
          skills?: string[] | null
          status?: Database["public"]["Enums"]["technician_status"] | null
          vehicle_plate?: string | null
        }
        Update: {
          active_wo_number?: never
          active_work_order_id?: never
          battery_level?: number | null
          brands?: string[] | null
          completed_today?: never
          full_name?: string | null
          id?: string | null
          is_online?: never
          last_location_at?: string | null
          lat?: never
          lng?: never
          open_jobs?: never
          organization_id?: string | null
          phone?: string | null
          skills?: string[] | null
          status?: Database["public"]["Enums"]["technician_status"] | null
          vehicle_plate?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "technicians_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      v_work_orders: {
        Row: {
          accepted_at: string | null
          arrival_distance_m: number | null
          arrived_at: string | null
          assigned_at: string | null
          assigned_technician_id: string | null
          assignment_method: string | null
          assignment_reason: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          capacity_kg: number | null
          checklist: Json | null
          completed_at: string | null
          control_panel_brand: string | null
          created_at: string | null
          customer_id: string | null
          customer_name: string | null
          customer_phone: string | null
          customer_rating: number | null
          customer_signature_name: string | null
          customer_signature_path: string | null
          description: string | null
          diagnosis: string | null
          drive_type: Database["public"]["Enums"]["drive_type"] | null
          duration_minutes: number | null
          elevator_brand: string | null
          elevator_code: string | null
          elevator_id: string | null
          elevator_model: string | null
          elevator_type: Database["public"]["Enums"]["elevator_type"] | null
          en_route_at: string | null
          entrance_code: string | null
          entrapment_person_count: number | null
          id: string | null
          inspection_label:
            | Database["public"]["Enums"]["inspection_label"]
            | null
          invoice_id: string | null
          is_billable: boolean | null
          is_entrapment: boolean | null
          key_note: string | null
          labor_minutes: number | null
          labor_rate: number | null
          labor_total: number | null
          material_count: number | null
          materials_total: number | null
          needs_followup: boolean | null
          organization_id: string | null
          photo_count: number | null
          priority: Database["public"]["Enums"]["work_order_priority"] | null
          recommendation: string | null
          root_cause: string | null
          scheduled_start: string | null
          signed_at: string | null
          site_address: string | null
          site_contact_name: string | null
          site_contact_phone: string | null
          site_district: string | null
          site_id: string | null
          site_lat: number | null
          site_lng: number | null
          site_name: string | null
          sla_breached: boolean | null
          sla_due_at: string | null
          sla_minutes_left: number | null
          source: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["work_order_status"] | null
          stops: number | null
          technician_lat: number | null
          technician_lng: number | null
          technician_location_at: string | null
          technician_name: string | null
          technician_phone: string | null
          technician_status:
            | Database["public"]["Enums"]["technician_status"]
            | null
          title: string | null
          total_amount: number | null
          travel_minutes: number | null
          type: Database["public"]["Enums"]["work_order_type"] | null
          updated_at: string | null
          wo_number: string | null
          work_done: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_wo_invoice"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_assigned_technician_id_fkey"
            columns: ["assigned_technician_id"]
            isOneToOne: false
            referencedRelation: "technicians"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_assigned_technician_id_fkey"
            columns: ["assigned_technician_id"]
            isOneToOne: false
            referencedRelation: "v_technician_performance"
            referencedColumns: ["technician_id"]
          },
          {
            foreignKeyName: "work_orders_assigned_technician_id_fkey"
            columns: ["assigned_technician_id"]
            isOneToOne: false
            referencedRelation: "v_technicians"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_assigned_technician_id_fkey"
            columns: ["assigned_technician_id"]
            isOneToOne: false
            referencedRelation: "v_technicians_live"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "v_elevator_health"
            referencedColumns: ["customer_id"]
          },
          {
            foreignKeyName: "work_orders_elevator_id_fkey"
            columns: ["elevator_id"]
            isOneToOne: false
            referencedRelation: "elevators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_elevator_id_fkey"
            columns: ["elevator_id"]
            isOneToOne: false
            referencedRelation: "v_elevator_health"
            referencedColumns: ["elevator_id"]
          },
          {
            foreignKeyName: "work_orders_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "v_elevator_health"
            referencedColumns: ["site_id"]
          },
          {
            foreignKeyName: "work_orders_site_id_fkey"
            columns: ["site_id"]
            isOneToOne: false
            referencedRelation: "v_sites"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      apply_stock_delta: {
        Args: {
          p_delta: number
          p_location: string
          p_material: string
          p_org: string
        }
        Returns: undefined
      }
      assert_wo_access: {
        Args: { p_require_manager?: boolean; p_work_order_id: string }
        Returns: {
          accepted_at: string | null
          arrival_distance_m: number | null
          arrival_location: unknown
          arrived_at: string | null
          assigned_at: string | null
          assigned_by: string | null
          assigned_technician_id: string | null
          assignment_method: string | null
          assignment_reason: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          checklist: Json
          client_uuid: string | null
          completed_at: string | null
          contract_id: string | null
          created_at: string
          created_by: string | null
          customer_feedback: string | null
          customer_id: string | null
          customer_rating: number | null
          customer_signature_name: string | null
          customer_signature_path: string | null
          customer_signature_title: string | null
          description: string | null
          diagnosis: string | null
          discount: number
          duration_minutes: number | null
          elevator_id: string | null
          en_route_at: string | null
          entrapment_person_count: number | null
          entrapment_released_at: string | null
          fault_code: string | null
          followup_note: string | null
          id: string
          invoice_id: string | null
          is_billable: boolean
          is_entrapment: boolean
          labor_minutes: number | null
          labor_rate: number
          labor_total: number
          materials_total: number
          needs_followup: boolean
          organization_id: string
          paused_minutes: number
          priority: Database["public"]["Enums"]["work_order_priority"]
          recommendation: string | null
          reported_by_name: string | null
          reported_by_phone: string | null
          root_cause: string | null
          scheduled_end: string | null
          scheduled_start: string | null
          signed_at: string | null
          site_id: string | null
          sla_breached: boolean
          sla_due_at: string | null
          source: string
          started_at: string | null
          status: Database["public"]["Enums"]["work_order_status"]
          tax_rate: number
          title: string
          total_amount: number
          travel_distance_km: number | null
          travel_minutes: number | null
          type: Database["public"]["Enums"]["work_order_type"]
          updated_at: string
          wo_number: string | null
          work_done: string | null
        }
        SetofOptions: {
          from: "*"
          to: "work_orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      assign_work_order: {
        Args: {
          p_method?: string
          p_reason?: string
          p_technician_id: string
          p_work_order_id: string
        }
        Returns: {
          accepted_at: string | null
          arrival_distance_m: number | null
          arrival_location: unknown
          arrived_at: string | null
          assigned_at: string | null
          assigned_by: string | null
          assigned_technician_id: string | null
          assignment_method: string | null
          assignment_reason: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          checklist: Json
          client_uuid: string | null
          completed_at: string | null
          contract_id: string | null
          created_at: string
          created_by: string | null
          customer_feedback: string | null
          customer_id: string | null
          customer_rating: number | null
          customer_signature_name: string | null
          customer_signature_path: string | null
          customer_signature_title: string | null
          description: string | null
          diagnosis: string | null
          discount: number
          duration_minutes: number | null
          elevator_id: string | null
          en_route_at: string | null
          entrapment_person_count: number | null
          entrapment_released_at: string | null
          fault_code: string | null
          followup_note: string | null
          id: string
          invoice_id: string | null
          is_billable: boolean
          is_entrapment: boolean
          labor_minutes: number | null
          labor_rate: number
          labor_total: number
          materials_total: number
          needs_followup: boolean
          organization_id: string
          paused_minutes: number
          priority: Database["public"]["Enums"]["work_order_priority"]
          recommendation: string | null
          reported_by_name: string | null
          reported_by_phone: string | null
          root_cause: string | null
          scheduled_end: string | null
          scheduled_start: string | null
          signed_at: string | null
          site_id: string | null
          sla_breached: boolean
          sla_due_at: string | null
          source: string
          started_at: string | null
          status: Database["public"]["Enums"]["work_order_status"]
          tax_rate: number
          title: string
          total_amount: number
          travel_distance_km: number | null
          travel_minutes: number | null
          type: Database["public"]["Enums"]["work_order_type"]
          updated_at: string
          wo_number: string | null
          work_done: string | null
        }
        SetofOptions: {
          from: "*"
          to: "work_orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      auto_assign_work_order: {
        Args: { p_work_order_id: string }
        Returns: {
          accepted_at: string | null
          arrival_distance_m: number | null
          arrival_location: unknown
          arrived_at: string | null
          assigned_at: string | null
          assigned_by: string | null
          assigned_technician_id: string | null
          assignment_method: string | null
          assignment_reason: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          checklist: Json
          client_uuid: string | null
          completed_at: string | null
          contract_id: string | null
          created_at: string
          created_by: string | null
          customer_feedback: string | null
          customer_id: string | null
          customer_rating: number | null
          customer_signature_name: string | null
          customer_signature_path: string | null
          customer_signature_title: string | null
          description: string | null
          diagnosis: string | null
          discount: number
          duration_minutes: number | null
          elevator_id: string | null
          en_route_at: string | null
          entrapment_person_count: number | null
          entrapment_released_at: string | null
          fault_code: string | null
          followup_note: string | null
          id: string
          invoice_id: string | null
          is_billable: boolean
          is_entrapment: boolean
          labor_minutes: number | null
          labor_rate: number
          labor_total: number
          materials_total: number
          needs_followup: boolean
          organization_id: string
          paused_minutes: number
          priority: Database["public"]["Enums"]["work_order_priority"]
          recommendation: string | null
          reported_by_name: string | null
          reported_by_phone: string | null
          root_cause: string | null
          scheduled_end: string | null
          scheduled_start: string | null
          signed_at: string | null
          site_id: string | null
          sla_breached: boolean
          sla_due_at: string | null
          source: string
          started_at: string | null
          status: Database["public"]["Enums"]["work_order_status"]
          tax_rate: number
          title: string
          total_amount: number
          travel_distance_km: number | null
          travel_minutes: number | null
          type: Database["public"]["Enums"]["work_order_type"]
          updated_at: string
          wo_number: string | null
          work_done: string | null
        }
        SetofOptions: {
          from: "*"
          to: "work_orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      cleanup_push_subscription: {
        Args: { p_endpoint: string }
        Returns: undefined
      }
      create_invoice_draft: {
        Args: { p_work_order_id: string }
        Returns: {
          created_at: string
          created_by: string | null
          currency: string
          customer_id: string
          discount: number
          due_date: string | null
          id: string
          invoice_no: string | null
          issue_date: string
          notes: string | null
          organization_id: string
          status: Database["public"]["Enums"]["invoice_status"]
          subtotal: number
          tax_total: number
          total: number
          updated_at: string
          work_order_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "invoices"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_site: {
        Args: {
          p_access_note?: string
          p_address: string
          p_building_type?: string
          p_city?: string
          p_contact_name?: string
          p_contact_phone?: string
          p_customer_id: string
          p_district?: string
          p_entrance_code?: string
          p_floor_count?: number
          p_key_note?: string
          p_lat?: number
          p_lng?: number
          p_name: string
          p_parking_note?: string
          p_postal_code?: string
        }
        Returns: {
          access_note: string | null
          address: string
          building_type: string | null
          city: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          customer_id: string
          district: string | null
          entrance_code: string | null
          floor_count: number | null
          id: string
          is_active: boolean
          key_note: string | null
          location: unknown
          name: string
          organization_id: string
          parking_note: string | null
          postal_code: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "sites"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_technician_invite:
        | {
            Args: {
              p_brands?: string[]
              p_certifications?: Json
              p_email?: string
              p_employee_code?: string
              p_full_name: string
              p_phone?: string
              p_role?: Database["public"]["Enums"]["user_role"]
              p_skills?: string[]
              p_vehicle_plate?: string
            }
            Returns: {
              code: string
              expires_at: string
              invitation_id: string
              technician_id: string
            }[]
          }
        | {
            Args: {
              p_brands?: string[]
              p_certifications?: Json
              p_email?: string
              p_employee_code?: string
              p_full_name: string
              p_home_lat?: number
              p_home_lng?: number
              p_phone?: string
              p_role?: Database["public"]["Enums"]["user_role"]
              p_skills?: string[]
              p_vehicle_plate?: string
              p_work_end?: string
              p_work_start?: string
            }
            Returns: {
              code: string
              expires_at: string
              invitation_id: string
              technician_id: string
            }[]
          }
      current_org_id: { Args: never; Returns: string }
      current_role: {
        Args: never
        Returns: Database["public"]["Enums"]["user_role"]
      }
      current_technician_id: { Args: never; Returns: string }
      dashboard_stats: { Args: never; Returns: Json }
      deactivate_technician: {
        Args: { p_reassign_to?: string; p_technician_id: string }
        Returns: Json
      }
      find_best_technicians: {
        Args: { p_limit?: number; p_work_order_id: string }
        Returns: {
          brand_match: boolean
          distance_km: number
          eta_minutes: number
          full_name: string
          open_jobs: number
          reason: string
          score: number
          skill_match: boolean
          status: Database["public"]["Enums"]["technician_status"]
          technician_id: string
        }[]
      }
      generate_due_maintenance_orders: {
        Args: { p_days_ahead?: number; p_org?: string }
        Returns: number
      }
      get_push_targets: {
        Args: { p_work_order_id: string }
        Returns: {
          auth: string
          body: string
          endpoint: string
          p256dh: string
          subscription_id: string
          title: string
          url: string
        }[]
      }
      invitation_info: {
        Args: { p_code: string }
        Returns: {
          full_name: string
          organization_name: string
          reason: string
          role: Database["public"]["Enums"]["user_role"]
          valid: boolean
        }[]
      }
      is_manager: { Args: never; Returns: boolean }
      is_platform_admin: { Args: never; Returns: boolean }
      next_invoice_number: { Args: { p_org: string }; Returns: string }
      next_wo_number: { Args: { p_org: string }; Returns: string }
      platform_create_organization: {
        Args: {
          p_address?: string
          p_email?: string
          p_name: string
          p_owner_email?: string
          p_owner_name: string
          p_owner_phone?: string
          p_phone?: string
          p_tax_number?: string
        }
        Returns: {
          expires_at: string
          invitation_code: string
          organization_id: string
          slug: string
        }[]
      }
      platform_extend_trial: {
        Args: { p_days: number; p_org_id: string }
        Returns: string
      }
      platform_organizations: {
        Args: never
        Returns: {
          active_technicians: number
          active_users: number
          base_price_monthly: number
          created_at: string
          email: string
          id: string
          included_technicians: number
          last_activity: string
          monthly_fee: number
          name: string
          owner_email: string
          owner_name: string
          owner_registered: boolean
          phone: string
          price_per_extra_technician: number
          slug: string
          subscription_status: string
          total_work_orders: number
          trial_ends_at: string
        }[]
      }
      platform_resend_owner_invite: {
        Args: { p_org_id: string }
        Returns: {
          expires_at: string
          invitation_code: string
        }[]
      }
      platform_set_subscription: {
        Args: { p_org_id: string; p_status: string; p_trial_ends_at?: string }
        Returns: undefined
      }
      platform_stats: { Args: never; Returns: Json }
      platform_update_plan: {
        Args: {
          p_base_price_monthly: number
          p_included_technicians: number
          p_org_id: string
          p_price_per_extra_technician: number
        }
        Returns: undefined
      }
      reactivate_technician: {
        Args: { p_technician_id: string }
        Returns: undefined
      }
      recalc_work_order_total: {
        Args: { p_work_order_id: string }
        Returns: undefined
      }
      slugify_org_name: { Args: { p_name: string }; Returns: string }
      update_site: {
        Args: {
          p_access_note?: string
          p_address: string
          p_building_type?: string
          p_city?: string
          p_contact_name?: string
          p_contact_phone?: string
          p_district?: string
          p_entrance_code?: string
          p_floor_count?: number
          p_key_note?: string
          p_lat?: number
          p_lng?: number
          p_name: string
          p_parking_note?: string
          p_postal_code?: string
          p_site_id: string
        }
        Returns: {
          access_note: string | null
          address: string
          building_type: string | null
          city: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          customer_id: string
          district: string | null
          entrance_code: string | null
          floor_count: number | null
          id: string
          is_active: boolean
          key_note: string | null
          location: unknown
          name: string
          organization_id: string
          parking_note: string | null
          postal_code: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "sites"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_technician_location: {
        Args: {
          p_accuracy?: number
          p_battery?: number
          p_heading?: number
          p_lat: number
          p_lng: number
          p_recorded_at?: string
          p_speed?: number
          p_technician_id: string
          p_work_order_id?: string
        }
        Returns: undefined
      }
      update_technician_profile: {
        Args: {
          p_brands?: string[]
          p_employee_code?: string
          p_full_name: string
          p_home_lat?: number
          p_home_lng?: number
          p_phone?: string
          p_skills?: string[]
          p_technician_id: string
          p_vehicle_plate?: string
          p_work_end?: string
          p_work_start?: string
        }
        Returns: {
          battery_level: number | null
          brands: string[]
          certifications: Json
          created_at: string
          current_accuracy: number | null
          current_heading: number | null
          current_location: unknown
          current_speed: number | null
          employee_code: string | null
          full_name: string
          home_base: unknown
          home_base_address: string | null
          id: string
          is_active: boolean
          is_on_call: boolean
          last_location_at: string | null
          max_daily_jobs: number
          organization_id: string
          phone: string | null
          profile_id: string | null
          skills: string[]
          status: Database["public"]["Enums"]["technician_status"]
          updated_at: string
          vehicle_plate: string | null
          work_end: string
          work_start: string
        }
        SetofOptions: {
          from: "*"
          to: "technicians"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      wo_action: {
        Args: {
          p_action: string
          p_lat?: number
          p_lng?: number
          p_occurred_at?: string
          p_payload?: Json
          p_work_order_id: string
        }
        Returns: {
          accepted_at: string | null
          arrival_distance_m: number | null
          arrival_location: unknown
          arrived_at: string | null
          assigned_at: string | null
          assigned_by: string | null
          assigned_technician_id: string | null
          assignment_method: string | null
          assignment_reason: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          checklist: Json
          client_uuid: string | null
          completed_at: string | null
          contract_id: string | null
          created_at: string
          created_by: string | null
          customer_feedback: string | null
          customer_id: string | null
          customer_rating: number | null
          customer_signature_name: string | null
          customer_signature_path: string | null
          customer_signature_title: string | null
          description: string | null
          diagnosis: string | null
          discount: number
          duration_minutes: number | null
          elevator_id: string | null
          en_route_at: string | null
          entrapment_person_count: number | null
          entrapment_released_at: string | null
          fault_code: string | null
          followup_note: string | null
          id: string
          invoice_id: string | null
          is_billable: boolean
          is_entrapment: boolean
          labor_minutes: number | null
          labor_rate: number
          labor_total: number
          materials_total: number
          needs_followup: boolean
          organization_id: string
          paused_minutes: number
          priority: Database["public"]["Enums"]["work_order_priority"]
          recommendation: string | null
          reported_by_name: string | null
          reported_by_phone: string | null
          root_cause: string | null
          scheduled_end: string | null
          scheduled_start: string | null
          signed_at: string | null
          site_id: string | null
          sla_breached: boolean
          sla_due_at: string | null
          source: string
          started_at: string | null
          status: Database["public"]["Enums"]["work_order_status"]
          tax_rate: number
          title: string
          total_amount: number
          travel_distance_km: number | null
          travel_minutes: number | null
          type: Database["public"]["Enums"]["work_order_type"]
          updated_at: string
          wo_number: string | null
          work_done: string | null
        }
        SetofOptions: {
          from: "*"
          to: "work_orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      contract_type:
        | "full_service"
        | "basic_maintenance"
        | "on_call"
        | "warranty"
      drive_type:
        | "traction_geared"
        | "traction_gearless"
        | "hydraulic"
        | "mrl"
        | "other"
      elevator_type:
        | "passenger"
        | "freight"
        | "service"
        | "escalator"
        | "moving_walk"
        | "home_lift"
        | "disabled_lift"
      inspection_label: "green" | "blue" | "yellow" | "red" | "none"
      invoice_status: "draft" | "sent" | "paid" | "cancelled"
      stock_location_type: "warehouse" | "vehicle"
      stock_movement_type:
        | "purchase"
        | "issue"
        | "consume"
        | "return"
        | "transfer"
        | "adjustment"
      technician_status:
        | "offline"
        | "available"
        | "en_route"
        | "on_site"
        | "busy"
        | "break"
      user_role: "owner" | "admin" | "dispatcher" | "technician" | "accountant"
      work_order_priority: "low" | "normal" | "high" | "critical"
      work_order_status:
        | "draft"
        | "pending"
        | "assigned"
        | "accepted"
        | "en_route"
        | "on_site"
        | "in_progress"
        | "awaiting_parts"
        | "awaiting_photo"
        | "completed"
        | "invoiced"
        | "cancelled"
      work_order_type:
        | "breakdown"
        | "entrapment"
        | "maintenance"
        | "inspection"
        | "installation"
        | "modernization"
        | "revision"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      contract_type: [
        "full_service",
        "basic_maintenance",
        "on_call",
        "warranty",
      ],
      drive_type: [
        "traction_geared",
        "traction_gearless",
        "hydraulic",
        "mrl",
        "other",
      ],
      elevator_type: [
        "passenger",
        "freight",
        "service",
        "escalator",
        "moving_walk",
        "home_lift",
        "disabled_lift",
      ],
      inspection_label: ["green", "blue", "yellow", "red", "none"],
      invoice_status: ["draft", "sent", "paid", "cancelled"],
      stock_location_type: ["warehouse", "vehicle"],
      stock_movement_type: [
        "purchase",
        "issue",
        "consume",
        "return",
        "transfer",
        "adjustment",
      ],
      technician_status: [
        "offline",
        "available",
        "en_route",
        "on_site",
        "busy",
        "break",
      ],
      user_role: ["owner", "admin", "dispatcher", "technician", "accountant"],
      work_order_priority: ["low", "normal", "high", "critical"],
      work_order_status: [
        "draft",
        "pending",
        "assigned",
        "accepted",
        "en_route",
        "on_site",
        "in_progress",
        "awaiting_parts",
        "awaiting_photo",
        "completed",
        "invoiced",
        "cancelled",
      ],
      work_order_type: [
        "breakdown",
        "entrapment",
        "maintenance",
        "inspection",
        "installation",
        "modernization",
        "revision",
      ],
    },
  },
} as const
