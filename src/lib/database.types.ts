export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      addresses: {
        Row: {
          city: string
          created_at: string
          full_name: string
          governorate: string
          id: string
          is_default: boolean
          label: string
          notes: string
          phone: string
          street: string
          updated_at: string
          user_id: string
        }
        Insert: {
          city: string
          created_at?: string
          full_name: string
          governorate: string
          id?: string
          is_default?: boolean
          label?: string
          notes?: string
          phone: string
          street: string
          updated_at?: string
          user_id: string
        }
        Update: {
          city?: string
          created_at?: string
          full_name?: string
          governorate?: string
          id?: string
          is_default?: boolean
          label?: string
          notes?: string
          phone?: string
          street?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          actor: string | null
          changes: Json
          created_at: string
          entity: string
          entity_id: string
          id: number
        }
        Insert: {
          action: string
          actor?: string | null
          changes?: Json
          created_at?: string
          entity: string
          entity_id: string
          id?: never
        }
        Update: {
          action?: string
          actor?: string | null
          changes?: Json
          created_at?: string
          entity?: string
          entity_id?: string
          id?: never
        }
        Relationships: []
      }
      cart_items: {
        Row: {
          added_at: string
          cart_id: string
          quantity: number
          variant_id: string
        }
        Insert: {
          added_at?: string
          cart_id: string
          quantity: number
          variant_id: string
        }
        Update: {
          added_at?: string
          cart_id?: string
          quantity?: number
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cart_items_cart_id_fkey"
            columns: ["cart_id"]
            isOneToOne: false
            referencedRelation: "carts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      carts: {
        Row: {
          coupon_code: string | null
          created_at: string
          id: string
          token: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          coupon_code?: string | null
          created_at?: string
          id?: string
          token?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          coupon_code?: string | null
          created_at?: string
          id?: string
          token?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          id: string
          name_ar: string
          name_en: string
          slug: string
          sort: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name_ar: string
          name_en: string
          slug: string
          sort?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name_ar?: string
          name_en?: string
          slug?: string
          sort?: number
          updated_at?: string
        }
        Relationships: []
      }
      conversations: {
        Row: {
          created_at: string
          id: string
          kind: string
          locale: string
          updated_at: string
          user_id: string | null
          visitor_token: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          locale?: string
          updated_at?: string
          user_id?: string | null
          visitor_token?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          locale?: string
          updated_at?: string
          user_id?: string | null
          visitor_token?: string | null
        }
        Relationships: []
      }
      coupons: {
        Row: {
          code: string
          created_at: string
          ends_at: string | null
          id: string
          is_active: boolean
          max_discount: number | null
          min_order: number
          per_customer_limit: number | null
          starts_at: string | null
          type: Database["public"]["Enums"]["coupon_type"]
          updated_at: string
          usage_limit: number | null
          used_count: number
          value: number
        }
        Insert: {
          code: string
          created_at?: string
          ends_at?: string | null
          id?: string
          is_active?: boolean
          max_discount?: number | null
          min_order?: number
          per_customer_limit?: number | null
          starts_at?: string | null
          type: Database["public"]["Enums"]["coupon_type"]
          updated_at?: string
          usage_limit?: number | null
          used_count?: number
          value: number
        }
        Update: {
          code?: string
          created_at?: string
          ends_at?: string | null
          id?: string
          is_active?: boolean
          max_discount?: number | null
          min_order?: number
          per_customer_limit?: number | null
          starts_at?: string | null
          type?: Database["public"]["Enums"]["coupon_type"]
          updated_at?: string
          usage_limit?: number | null
          used_count?: number
          value?: number
        }
        Relationships: []
      }
      customer_events: {
        Row: {
          created_at: string
          id: number
          is_demo: boolean
          meta: Json
          product_id: string | null
          type: string
          user_id: string | null
          visitor_token: string | null
        }
        Insert: {
          created_at?: string
          id?: never
          is_demo?: boolean
          meta?: Json
          product_id?: string | null
          type: string
          user_id?: string | null
          visitor_token?: string | null
        }
        Update: {
          created_at?: string
          id?: never
          is_demo?: boolean
          meta?: Json
          product_id?: string | null
          type?: string
          user_id?: string | null
          visitor_token?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customer_events_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory: {
        Row: {
          low_stock_threshold: number
          quantity: number
          updated_at: string
          variant_id: string
        }
        Insert: {
          low_stock_threshold?: number
          quantity?: number
          updated_at?: string
          variant_id: string
        }
        Update: {
          low_stock_threshold?: number
          quantity?: number
          updated_at?: string
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: true
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_movements: {
        Row: {
          actor: string | null
          created_at: string
          delta: number
          id: number
          note: string
          order_id: string | null
          reason: Database["public"]["Enums"]["stock_reason"]
          variant_id: string
        }
        Insert: {
          actor?: string | null
          created_at?: string
          delta: number
          id?: never
          note?: string
          order_id?: string | null
          reason: Database["public"]["Enums"]["stock_reason"]
          variant_id: string
        }
        Update: {
          actor?: string | null
          created_at?: string
          delta?: number
          id?: never
          note?: string
          order_id?: string | null
          reason?: Database["public"]["Enums"]["stock_reason"]
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_movements_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          data: Json
          id: number
          mode: string | null
          role: string
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          data?: Json
          id?: never
          mode?: string | null
          role: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          data?: Json
          id?: never
          mode?: string | null
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      order_events: {
        Row: {
          actor: string | null
          created_at: string
          from_status: Database["public"]["Enums"]["order_status"] | null
          id: number
          note: string
          order_id: string
          to_status: Database["public"]["Enums"]["order_status"]
        }
        Insert: {
          actor?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["order_status"] | null
          id?: never
          note?: string
          order_id: string
          to_status: Database["public"]["Enums"]["order_status"]
        }
        Update: {
          actor?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["order_status"] | null
          id?: never
          note?: string
          order_id?: string
          to_status?: Database["public"]["Enums"]["order_status"]
        }
        Relationships: [
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_item_costs: {
        Row: {
          order_item_id: string
          unit_cost: number
        }
        Insert: {
          order_item_id: string
          unit_cost: number
        }
        Update: {
          order_item_id?: string
          unit_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_item_costs_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: true
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          discount_share: number
          id: string
          image: string | null
          line_total: number | null
          name_ar: string
          name_en: string
          order_id: string
          product_id: string | null
          quantity: number
          sku: string
          unit_price: number
          variant_ar: string
          variant_en: string
          variant_id: string | null
        }
        Insert: {
          discount_share?: number
          id?: string
          image?: string | null
          line_total?: number | null
          name_ar: string
          name_en: string
          order_id: string
          product_id?: string | null
          quantity: number
          sku: string
          unit_price: number
          variant_ar?: string
          variant_en?: string
          variant_id?: string | null
        }
        Update: {
          discount_share?: number
          id?: string
          image?: string | null
          line_total?: number | null
          name_ar?: string
          name_en?: string
          order_id?: string
          product_id?: string | null
          quantity?: number
          sku?: string
          unit_price?: number
          variant_ar?: string
          variant_en?: string
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          access_token: string
          address_notes: string
          cancelled_at: string | null
          city: string
          confirmed_at: string | null
          contact_name: string
          coupon_code: string | null
          coupon_id: string | null
          delivered_at: string | null
          delivery_fee: number
          delivery_method: Database["public"]["Enums"]["delivery_method"]
          discount: number
          email: string | null
          governorate: string
          id: string
          idempotency_key: string | null
          is_demo: boolean
          locale: string
          number: string
          payment_method: string
          phone: string
          placed_at: string
          refunded_at: string | null
          shipped_at: string | null
          status: Database["public"]["Enums"]["order_status"]
          street: string
          subtotal: number
          total: number
          updated_at: string
          user_id: string | null
        }
        Insert: {
          access_token?: string
          address_notes?: string
          cancelled_at?: string | null
          city: string
          confirmed_at?: string | null
          contact_name: string
          coupon_code?: string | null
          coupon_id?: string | null
          delivered_at?: string | null
          delivery_fee?: number
          delivery_method?: Database["public"]["Enums"]["delivery_method"]
          discount?: number
          email?: string | null
          governorate: string
          id?: string
          idempotency_key?: string | null
          is_demo?: boolean
          locale?: string
          number?: string
          payment_method?: string
          phone: string
          placed_at?: string
          refunded_at?: string | null
          shipped_at?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          street: string
          subtotal: number
          total: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          access_token?: string
          address_notes?: string
          cancelled_at?: string | null
          city?: string
          confirmed_at?: string | null
          contact_name?: string
          coupon_code?: string | null
          coupon_id?: string | null
          delivered_at?: string | null
          delivery_fee?: number
          delivery_method?: Database["public"]["Enums"]["delivery_method"]
          discount?: number
          email?: string | null
          governorate?: string
          id?: string
          idempotency_key?: string | null
          is_demo?: boolean
          locale?: string
          number?: string
          payment_method?: string
          phone?: string
          placed_at?: string
          refunded_at?: string | null
          shipped_at?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          street?: string
          subtotal?: number
          total?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          collected_at: string | null
          created_at: string
          id: string
          order_id: string
          provider: string
          provider_reference: string | null
          status: Database["public"]["Enums"]["payment_status"]
          updated_at: string
        }
        Insert: {
          amount: number
          collected_at?: string | null
          created_at?: string
          id?: string
          order_id: string
          provider?: string
          provider_reference?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
        }
        Update: {
          amount?: number
          collected_at?: string | null
          created_at?: string
          id?: string
          order_id?: string
          provider?: string
          provider_reference?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      product_cost_history: {
        Row: {
          created_at: string
          effective_from: string
          id: string
          unit_cost: number
          variant_id: string
        }
        Insert: {
          created_at?: string
          effective_from?: string
          id?: string
          unit_cost: number
          variant_id: string
        }
        Update: {
          created_at?: string
          effective_from?: string
          id?: string
          unit_cost?: number
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_cost_history_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      product_images: {
        Row: {
          alt_ar: string
          alt_en: string
          created_at: string
          id: string
          path: string
          product_id: string
          sort: number
        }
        Insert: {
          alt_ar?: string
          alt_en?: string
          created_at?: string
          id?: string
          path: string
          product_id: string
          sort?: number
        }
        Update: {
          alt_ar?: string
          alt_en?: string
          created_at?: string
          id?: string
          path?: string
          product_id?: string
          sort?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variants: {
        Row: {
          compare_at_price: number | null
          created_at: string
          id: string
          is_active: boolean
          name_ar: string
          name_en: string
          price: number
          product_id: string
          sku: string
          sort: number
          updated_at: string
        }
        Insert: {
          compare_at_price?: number | null
          created_at?: string
          id?: string
          is_active?: boolean
          name_ar: string
          name_en: string
          price: number
          product_id: string
          sku: string
          sort?: number
          updated_at?: string
        }
        Update: {
          compare_at_price?: number | null
          created_at?: string
          id?: string
          is_active?: boolean
          name_ar?: string
          name_en?: string
          price?: number
          product_id?: string
          sku?: string
          sort?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          attributes: Json
          category_id: string
          created_at: string
          description_ar: string
          description_en: string
          id: string
          is_active: boolean
          is_featured: boolean
          name_ar: string
          name_en: string
          search_text: string
          slug: string
          sold_count: number
          specs: Json
          tagline_ar: string
          tagline_en: string
          updated_at: string
        }
        Insert: {
          attributes?: Json
          category_id: string
          created_at?: string
          description_ar?: string
          description_en?: string
          id?: string
          is_active?: boolean
          is_featured?: boolean
          name_ar: string
          name_en: string
          search_text?: string
          slug: string
          sold_count?: number
          specs?: Json
          tagline_ar?: string
          tagline_en?: string
          updated_at?: string
        }
        Update: {
          attributes?: Json
          category_id?: string
          created_at?: string
          description_ar?: string
          description_en?: string
          id?: string
          is_active?: boolean
          is_featured?: boolean
          name_ar?: string
          name_en?: string
          search_text?: string
          slug?: string
          sold_count?: number
          specs?: Json
          tagline_ar?: string
          tagline_en?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string | null
          id: string
          is_demo: boolean
          locale: string
          phone: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          full_name?: string | null
          id: string
          is_demo?: boolean
          locale?: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          full_name?: string | null
          id?: string
          is_demo?: boolean
          locale?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      refunds: {
        Row: {
          amount: number
          created_at: string
          id: string
          order_id: string
          reason: string
          restocked: boolean
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          order_id: string
          reason?: string
          restocked?: boolean
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          order_id?: string
          reason?: string
          restocked?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "refunds_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          body: string
          created_at: string
          id: string
          is_approved: boolean
          product_id: string
          rating: number
          user_id: string
        }
        Insert: {
          body?: string
          created_at?: string
          id?: string
          is_approved?: boolean
          product_id: string
          rating: number
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          is_approved?: boolean
          product_id?: string
          rating?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      store_settings: {
        Row: {
          is_public: boolean
          key: string
          updated_at: string
          value: Json
        }
        Insert: {
          is_public?: boolean
          key: string
          updated_at?: string
          value: Json
        }
        Update: {
          is_public?: boolean
          key?: string
          updated_at?: string
          value?: Json
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wishlist_items: {
        Row: {
          created_at: string
          product_id: string
          wishlist_id: string
        }
        Insert: {
          created_at?: string
          product_id: string
          wishlist_id: string
        }
        Update: {
          created_at?: string
          product_id?: string
          wishlist_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wishlist_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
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
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      variant_availability: {
        Row: {
          in_stock: boolean | null
          is_low: boolean | null
          max_quantity: number | null
          variant_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inventory_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: true
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      admin_adjust_stock: {
        Args: {
          p_delta: number
          p_note?: string
          p_reason: Database["public"]["Enums"]["stock_reason"]
          p_variant: string
        }
        Returns: Json
      }
      admin_set_order_status: {
        Args: {
          p_note?: string
          p_order: string
          p_restock?: boolean
          p_to: Database["public"]["Enums"]["order_status"]
        }
        Returns: Json
      }
      allowed_next_status: {
        Args: { p: Database["public"]["Enums"]["order_status"] }
        Returns: Database["public"]["Enums"]["order_status"][]
      }
      analytics_breakdown: {
        Args: {
          p_by: string
          p_from: string
          p_limit?: number
          p_scope?: string
          p_to: string
        }
        Returns: {
          gross_profit: number
          key: string
          label_ar: string
          label_en: string
          orders: number
          previous_value: number
          units: number
          value: number
        }[]
      }
      analytics_customers: { Args: { p_scope?: string }; Returns: Json }
      analytics_daily: {
        Args: { p_from: string; p_scope?: string; p_to: string }
        Returns: {
          day: string
          net_revenue: number
          orders: number
          placed_value: number
        }[]
      }
      analytics_inventory: {
        Args: { p_scope?: string }
        Returns: {
          daily_rate: number
          days_left: number
          last_sold_at: string
          low_stock_threshold: number
          name_ar: string
          name_en: string
          product_id: string
          quantity: number
          sku: string
          slug: string
          state: string
          stock_cost: number
          units_30d: number
          variant_ar: string
          variant_en: string
          variant_id: string
        }[]
      }
      analytics_overview: {
        Args: { p_from: string; p_scope?: string; p_to: string }
        Returns: Json
      }
      cancel_my_order: { Args: { p_order: string }; Returns: Json }
      cart_claim: { Args: { p_token: string; p_user: string }; Returns: string }
      cart_set_coupon: {
        Args: { p_code: string; p_token: string }
        Returns: Json
      }
      cart_set_item: {
        Args: {
          p_add?: boolean
          p_quantity: number
          p_token: string
          p_variant: string
        }
        Returns: Json
      }
      cart_summary: {
        Args: {
          p_method?: Database["public"]["Enums"]["delivery_method"]
          p_token: string
        }
        Returns: Json
      }
      catalog: {
        Args: {
          p_category?: string
          p_in_stock?: boolean
          p_limit?: number
          p_max?: number
          p_min?: number
          p_offset?: number
          p_on_sale?: boolean
          p_query?: string
          p_sort?: string
        }
        Returns: {
          attributes: Json
          category: string
          category_ar: string
          category_en: string
          compare_at_price: number
          created_at: string
          id: string
          image: string
          image_2: string
          in_stock: boolean
          is_featured: boolean
          is_low: boolean
          name_ar: string
          name_en: string
          price: number
          slug: string
          specs: Json
          tagline_ar: string
          tagline_en: string
          total_count: number
          variant_count: number
          variant_id: string
        }[]
      }
      hit_rate_limit: {
        Args: { p_key: string; p_limit: number; p_window_seconds: number }
        Returns: boolean
      }
      normalize_text: { Args: { p: string }; Returns: string }
      place_order: {
        Args: {
          p_contact: Json
          p_expected_total: number
          p_idempotency: string
          p_locale: string
          p_method: Database["public"]["Enums"]["delivery_method"]
          p_payment: string
          p_token: string
          p_user: string
        }
        Returns: Json
      }
      set_default_address: { Args: { p_address: string }; Returns: undefined }
    }
    Enums: {
      app_role: "customer" | "admin" | "demo_admin"
      coupon_type: "percent" | "fixed"
      delivery_method: "standard" | "express"
      order_status:
        | "pending"
        | "confirmed"
        | "processing"
        | "shipped"
        | "delivered"
        | "cancelled"
        | "refunded"
      payment_status: "pending" | "collected" | "refunded" | "void"
      stock_reason:
        | "order"
        | "cancel"
        | "refund"
        | "restock"
        | "correction"
        | "damage"
        | "initial"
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
      app_role: ["customer", "admin", "demo_admin"],
      coupon_type: ["percent", "fixed"],
      delivery_method: ["standard", "express"],
      order_status: [
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
        "refunded",
      ],
      payment_status: ["pending", "collected", "refunded", "void"],
      stock_reason: [
        "order",
        "cancel",
        "refund",
        "restock",
        "correction",
        "damage",
        "initial",
      ],
    },
  },
} as const

