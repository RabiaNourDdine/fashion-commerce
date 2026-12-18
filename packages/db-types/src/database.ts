export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      app_versions: {
        Row: {
          latest_version_code: number;
          min_supported_version_code: number;
          platform: string;
          update_message: NonNullable<Json>;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          latest_version_code: number;
          min_supported_version_code: number;
          platform: string;
          update_message?: NonNullable<Json>;
          updated_at?: string;
        };
        Update: {
          latest_version_code?: number;
          min_supported_version_code?: number;
          platform?: string;
          update_message?: NonNullable<Json>;
          updated_at?: string;
        };
        Relationships: [];
      };
      audit_logs: {
        Row: {
          action: string;
          actor_id: string | null;
          actor_type: string;
          data: NonNullable<Json>;
          entity_id: string | null;
          entity_type: string;
          id: number;
          occurred_at: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          actor_type: string;
          data?: NonNullable<Json>;
          entity_id?: string | null;
          entity_type: string;
          id?: never;
          occurred_at?: string;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          actor_type?: string;
          data?: NonNullable<Json>;
          entity_id?: string | null;
          entity_type?: string;
          id?: never;
          occurred_at?: string;
        };
        Relationships: [];
      };
      brands: {
        Row: {
          created_at: string;
          id: string;
          is_active: boolean;
          is_own_brand: boolean;
          name: string;
          slug: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          is_own_brand?: boolean;
          name: string;
          slug: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          is_own_brand?: boolean;
          name?: string;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      carriers: {
        Row: {
          code: string;
          created_at: string;
          id: string;
          is_active: boolean;
          name: string;
          tracking_url_template: string | null;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name: string;
          tracking_url_template?: string | null;
        };
        Update: {
          code?: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          tracking_url_template?: string | null;
        };
        Relationships: [];
      };
      cart_items: {
        Row: {
          added_at: string;
          cart_id: string;
          quantity: number;
          variant_id: string;
        };
        ComputedFields: never;
        Insert: {
          added_at?: string;
          cart_id: string;
          quantity: number;
          variant_id: string;
        };
        Update: {
          added_at?: string;
          cart_id?: string;
          quantity?: number;
          variant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'cart_items_cart_id_fkey';
            columns: ['cart_id'];
            isOneToOne: false;
            referencedRelation: 'carts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'cart_items_variant_id_fkey';
            columns: ['variant_id'];
            isOneToOne: false;
            referencedRelation: 'product_variants';
            referencedColumns: ['id'];
          },
        ];
      };
      carts: {
        Row: {
          created_at: string;
          id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          created_at: string;
          id: string;
          is_active: boolean;
          parent_id: string | null;
          position: number;
          slug: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          parent_id?: string | null;
          position?: number;
          slug: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          parent_id?: string | null;
          position?: number;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'categories_parent_id_fkey';
            columns: ['parent_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
        ];
      };
      category_translations: {
        Row: {
          category_id: string;
          description: string | null;
          locale: string;
          name: string;
          seo_description: string | null;
          seo_title: string | null;
        };
        ComputedFields: never;
        Insert: {
          category_id: string;
          description?: string | null;
          locale: string;
          name: string;
          seo_description?: string | null;
          seo_title?: string | null;
        };
        Update: {
          category_id?: string;
          description?: string | null;
          locale?: string;
          name?: string;
          seo_description?: string | null;
          seo_title?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'category_translations_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'category_translations_locale_fkey';
            columns: ['locale'];
            isOneToOne: false;
            referencedRelation: 'locales';
            referencedColumns: ['code'];
          },
        ];
      };
      collection_products: {
        Row: {
          collection_id: string;
          position: number;
          product_id: string;
        };
        ComputedFields: never;
        Insert: {
          collection_id: string;
          position?: number;
          product_id: string;
        };
        Update: {
          collection_id?: string;
          position?: number;
          product_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'collection_products_collection_id_fkey';
            columns: ['collection_id'];
            isOneToOne: false;
            referencedRelation: 'collections';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'collection_products_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
        ];
      };
      collection_translations: {
        Row: {
          collection_id: string;
          description: string | null;
          locale: string;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          collection_id: string;
          description?: string | null;
          locale: string;
          name: string;
        };
        Update: {
          collection_id?: string;
          description?: string | null;
          locale?: string;
          name?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'collection_translations_collection_id_fkey';
            columns: ['collection_id'];
            isOneToOne: false;
            referencedRelation: 'collections';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'collection_translations_locale_fkey';
            columns: ['locale'];
            isOneToOne: false;
            referencedRelation: 'locales';
            referencedColumns: ['code'];
          },
        ];
      };
      collections: {
        Row: {
          created_at: string;
          ends_at: string | null;
          id: string;
          is_active: boolean;
          position: number;
          slug: string;
          starts_at: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          ends_at?: string | null;
          id?: string;
          is_active?: boolean;
          position?: number;
          slug: string;
          starts_at?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          ends_at?: string | null;
          id?: string;
          is_active?: boolean;
          position?: number;
          slug?: string;
          starts_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      countries: {
        Row: {
          code: string;
          currency: string;
          is_enabled: boolean;
          name_ar: string;
          name_en: string;
          name_fr: string;
          phone_prefix: string;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          currency: string;
          is_enabled?: boolean;
          name_ar: string;
          name_en: string;
          name_fr: string;
          phone_prefix: string;
        };
        Update: {
          code?: string;
          currency?: string;
          is_enabled?: boolean;
          name_ar?: string;
          name_en?: string;
          name_fr?: string;
          phone_prefix?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'countries_currency_fkey';
            columns: ['currency'];
            isOneToOne: false;
            referencedRelation: 'currencies';
            referencedColumns: ['code'];
          },
        ];
      };
      coupon_redemptions: {
        Row: {
          coupon_id: string;
          created_at: string;
          customer_id: string;
          discount_minor: number;
          id: string;
          order_id: string;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          coupon_id: string;
          created_at?: string;
          customer_id: string;
          discount_minor: number;
          id?: string;
          order_id: string;
          status?: string;
        };
        Update: {
          coupon_id?: string;
          created_at?: string;
          customer_id?: string;
          discount_minor?: number;
          id?: string;
          order_id?: string;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'coupon_redemptions_coupon_id_fkey';
            columns: ['coupon_id'];
            isOneToOne: false;
            referencedRelation: 'coupons';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'coupon_redemptions_customer_id_fkey';
            columns: ['customer_id'];
            isOneToOne: false;
            referencedRelation: 'customers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'coupon_redemptions_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: true;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
        ];
      };
      coupon_targets: {
        Row: {
          category_id: string | null;
          collection_id: string | null;
          coupon_id: string;
          product_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          category_id?: string | null;
          collection_id?: string | null;
          coupon_id: string;
          product_id?: string | null;
        };
        Update: {
          category_id?: string | null;
          collection_id?: string | null;
          coupon_id?: string;
          product_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'coupon_targets_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'coupon_targets_collection_id_fkey';
            columns: ['collection_id'];
            isOneToOne: false;
            referencedRelation: 'collections';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'coupon_targets_coupon_id_fkey';
            columns: ['coupon_id'];
            isOneToOne: false;
            referencedRelation: 'coupons';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'coupon_targets_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
        ];
      };
      coupons: {
        Row: {
          amount_minor: number | null;
          applies_to_sale_items: boolean;
          code: string;
          created_at: string;
          currency: string;
          ends_at: string | null;
          id: string;
          is_active: boolean;
          kind: string;
          max_discount_minor: number | null;
          min_order_minor: number;
          per_customer_limit: number | null;
          percent_bps: number | null;
          scope: string;
          starts_at: string | null;
          updated_at: string;
          usage_limit: number | null;
        };
        ComputedFields: never;
        Insert: {
          amount_minor?: number | null;
          applies_to_sale_items?: boolean;
          code: string;
          created_at?: string;
          currency?: string;
          ends_at?: string | null;
          id?: string;
          is_active?: boolean;
          kind: string;
          max_discount_minor?: number | null;
          min_order_minor?: number;
          per_customer_limit?: number | null;
          percent_bps?: number | null;
          scope?: string;
          starts_at?: string | null;
          updated_at?: string;
          usage_limit?: number | null;
        };
        Update: {
          amount_minor?: number | null;
          applies_to_sale_items?: boolean;
          code?: string;
          created_at?: string;
          currency?: string;
          ends_at?: string | null;
          id?: string;
          is_active?: boolean;
          kind?: string;
          max_discount_minor?: number | null;
          min_order_minor?: number;
          per_customer_limit?: number | null;
          percent_bps?: number | null;
          scope?: string;
          starts_at?: string | null;
          updated_at?: string;
          usage_limit?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'coupons_currency_fkey';
            columns: ['currency'];
            isOneToOne: false;
            referencedRelation: 'currencies';
            referencedColumns: ['code'];
          },
        ];
      };
      currencies: {
        Row: {
          code: string;
          is_enabled: boolean;
          minor_unit: number;
          rounding_minor: number;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          is_enabled?: boolean;
          minor_unit: number;
          rounding_minor?: number;
        };
        Update: {
          code?: string;
          is_enabled?: boolean;
          minor_unit?: number;
          rounding_minor?: number;
        };
        Relationships: [];
      };
      customer_addresses: {
        Row: {
          address_line: string;
          created_at: string;
          customer_id: string;
          id: string;
          is_default: boolean;
          label: string | null;
          landmark: string | null;
          municipality_id: number;
          phone: string;
          recipient_name: string;
          region_id: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          address_line: string;
          created_at?: string;
          customer_id: string;
          id?: string;
          is_default?: boolean;
          label?: string | null;
          landmark?: string | null;
          municipality_id: number;
          phone: string;
          recipient_name: string;
          region_id: number;
          updated_at?: string;
        };
        Update: {
          address_line?: string;
          created_at?: string;
          customer_id?: string;
          id?: string;
          is_default?: boolean;
          label?: string | null;
          landmark?: string | null;
          municipality_id?: number;
          phone?: string;
          recipient_name?: string;
          region_id?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'customer_addresses_customer_id_fkey';
            columns: ['customer_id'];
            isOneToOne: false;
            referencedRelation: 'customers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'customer_addresses_municipality_id_region_id_fkey';
            columns: ['municipality_id', 'region_id'];
            isOneToOne: false;
            referencedRelation: 'municipalities';
            referencedColumns: ['id', 'region_id'];
          },
        ];
      };
      customer_internal: {
        Row: {
          customer_id: string;
          failed_delivery_count: number;
          notes: string | null;
          risk_level: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          customer_id: string;
          failed_delivery_count?: number;
          notes?: string | null;
          risk_level?: string;
          updated_at?: string;
        };
        Update: {
          customer_id?: string;
          failed_delivery_count?: number;
          notes?: string | null;
          risk_level?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'customer_internal_customer_id_fkey';
            columns: ['customer_id'];
            isOneToOne: true;
            referencedRelation: 'customers';
            referencedColumns: ['id'];
          },
        ];
      };
      customers: {
        Row: {
          created_at: string;
          email: string | null;
          full_name: string;
          id: string;
          marketing_opt_in: boolean;
          phone: string;
          status: string;
          updated_at: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email?: string | null;
          full_name: string;
          id?: string;
          marketing_opt_in?: boolean;
          phone: string;
          status?: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          email?: string | null;
          full_name?: string;
          id?: string;
          marketing_opt_in?: boolean;
          phone?: string;
          status?: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [];
      };
      delivery_tracking_events: {
        Row: {
          created_by: string | null;
          id: number;
          note: string | null;
          occurred_at: string;
          shipment_id: string;
          source: string;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          created_by?: string | null;
          id?: never;
          note?: string | null;
          occurred_at?: string;
          shipment_id: string;
          source?: string;
          status: string;
        };
        Update: {
          created_by?: string | null;
          id?: never;
          note?: string | null;
          occurred_at?: string;
          shipment_id?: string;
          source?: string;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'delivery_tracking_events_shipment_id_fkey';
            columns: ['shipment_id'];
            isOneToOne: false;
            referencedRelation: 'shipments';
            referencedColumns: ['id'];
          },
        ];
      };
      inventory_levels: {
        Row: {
          available: number | null;
          damaged: number;
          location_id: string;
          low_stock_threshold: number;
          on_hand: number;
          quarantine: number;
          reserved: number;
          updated_at: string;
          variant_id: string;
        };
        ComputedFields: never;
        Insert: {
          available?: never;
          damaged?: number;
          location_id: string;
          low_stock_threshold?: number;
          on_hand?: number;
          quarantine?: number;
          reserved?: number;
          updated_at?: string;
          variant_id: string;
        };
        Update: {
          available?: never;
          damaged?: number;
          location_id?: string;
          low_stock_threshold?: number;
          on_hand?: number;
          quarantine?: number;
          reserved?: number;
          updated_at?: string;
          variant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'inventory_levels_location_id_fkey';
            columns: ['location_id'];
            isOneToOne: false;
            referencedRelation: 'stock_locations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'inventory_levels_variant_id_fkey';
            columns: ['variant_id'];
            isOneToOne: false;
            referencedRelation: 'product_variants';
            referencedColumns: ['id'];
          },
        ];
      };
      inventory_movements: {
        Row: {
          actor_id: string | null;
          damaged_delta: number;
          id: number;
          location_id: string;
          movement_type: Database['public']['Enums']['inventory_movement_type'];
          occurred_at: string;
          on_hand_delta: number;
          quarantine_delta: number;
          reason: string;
          reference_id: string | null;
          reference_type: string | null;
          reserved_delta: number;
          unit_cost_minor: number | null;
          variant_id: string;
        };
        ComputedFields: never;
        Insert: {
          actor_id?: string | null;
          damaged_delta?: number;
          id?: never;
          location_id: string;
          movement_type: Database['public']['Enums']['inventory_movement_type'];
          occurred_at?: string;
          on_hand_delta?: number;
          quarantine_delta?: number;
          reason: string;
          reference_id?: string | null;
          reference_type?: string | null;
          reserved_delta?: number;
          unit_cost_minor?: number | null;
          variant_id: string;
        };
        Update: {
          actor_id?: string | null;
          damaged_delta?: number;
          id?: never;
          location_id?: string;
          movement_type?: Database['public']['Enums']['inventory_movement_type'];
          occurred_at?: string;
          on_hand_delta?: number;
          quarantine_delta?: number;
          reason?: string;
          reference_id?: string | null;
          reference_type?: string | null;
          reserved_delta?: number;
          unit_cost_minor?: number | null;
          variant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'inventory_movements_location_id_fkey';
            columns: ['location_id'];
            isOneToOne: false;
            referencedRelation: 'stock_locations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'inventory_movements_variant_id_fkey';
            columns: ['variant_id'];
            isOneToOne: false;
            referencedRelation: 'product_variants';
            referencedColumns: ['id'];
          },
        ];
      };
      locales: {
        Row: {
          code: string;
          direction: string;
          is_default: boolean;
          is_enabled: boolean;
          name: string;
          position: number;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          direction: string;
          is_default?: boolean;
          is_enabled?: boolean;
          name: string;
          position?: number;
        };
        Update: {
          code?: string;
          direction?: string;
          is_default?: boolean;
          is_enabled?: boolean;
          name?: string;
          position?: number;
        };
        Relationships: [];
      };
      municipalities: {
        Row: {
          district_ar: string | null;
          district_latin: string | null;
          id: number;
          is_active: boolean;
          name_ar: string;
          name_latin: string;
          region_id: number;
        };
        ComputedFields: never;
        Insert: {
          district_ar?: string | null;
          district_latin?: string | null;
          id?: never;
          is_active?: boolean;
          name_ar: string;
          name_latin: string;
          region_id: number;
        };
        Update: {
          district_ar?: string | null;
          district_latin?: string | null;
          id?: never;
          is_active?: boolean;
          name_ar?: string;
          name_latin?: string;
          region_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'municipalities_region_id_fkey';
            columns: ['region_id'];
            isOneToOne: false;
            referencedRelation: 'regions';
            referencedColumns: ['id'];
          },
        ];
      };
      option_types: {
        Row: {
          id: string;
          key: string;
          labels: NonNullable<Json>;
          position: number;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          key: string;
          labels: NonNullable<Json>;
          position?: number;
        };
        Update: {
          id?: string;
          key?: string;
          labels?: NonNullable<Json>;
          position?: number;
        };
        Relationships: [];
      };
      option_values: {
        Row: {
          code: string;
          id: string;
          labels: NonNullable<Json>;
          option_type_id: string;
          position: number;
          size_system: string | null;
          swatch_hex: string | null;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          id?: string;
          labels: NonNullable<Json>;
          option_type_id: string;
          position?: number;
          size_system?: string | null;
          swatch_hex?: string | null;
        };
        Update: {
          code?: string;
          id?: string;
          labels?: NonNullable<Json>;
          option_type_id?: string;
          position?: number;
          size_system?: string | null;
          swatch_hex?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'option_values_option_type_id_fkey';
            columns: ['option_type_id'];
            isOneToOne: false;
            referencedRelation: 'option_types';
            referencedColumns: ['id'];
          },
        ];
      };
      order_adjustments: {
        Row: {
          amount_minor: number;
          code: string | null;
          created_at: string;
          description: string | null;
          id: string;
          kind: string;
          order_id: string;
          source_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          amount_minor: number;
          code?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          kind: string;
          order_id: string;
          source_id?: string | null;
        };
        Update: {
          amount_minor?: number;
          code?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          kind?: string;
          order_id?: string;
          source_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'order_adjustments_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
        ];
      };
      order_items: {
        Row: {
          compare_at_price_minor: number | null;
          discount_minor: number;
          id: string;
          image_path: string | null;
          line_no: number;
          line_subtotal_minor: number;
          line_total_minor: number;
          options: NonNullable<Json>;
          order_id: string;
          product_id: string | null;
          product_name: string;
          quantity: number;
          sku: string;
          unit_price_minor: number;
          variant_id: string | null;
          variant_label: string | null;
        };
        ComputedFields: never;
        Insert: {
          compare_at_price_minor?: number | null;
          discount_minor?: number;
          id?: string;
          image_path?: string | null;
          line_no: number;
          line_subtotal_minor: number;
          line_total_minor: number;
          options?: NonNullable<Json>;
          order_id: string;
          product_id?: string | null;
          product_name: string;
          quantity: number;
          sku: string;
          unit_price_minor: number;
          variant_id?: string | null;
          variant_label?: string | null;
        };
        Update: {
          compare_at_price_minor?: number | null;
          discount_minor?: number;
          id?: string;
          image_path?: string | null;
          line_no?: number;
          line_subtotal_minor?: number;
          line_total_minor?: number;
          options?: NonNullable<Json>;
          order_id?: string;
          product_id?: string | null;
          product_name?: string;
          quantity?: number;
          sku?: string;
          unit_price_minor?: number;
          variant_id?: string | null;
          variant_label?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'order_items_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'order_items_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'order_items_variant_id_fkey';
            columns: ['variant_id'];
            isOneToOne: false;
            referencedRelation: 'product_variants';
            referencedColumns: ['id'];
          },
        ];
      };
      order_notes: {
        Row: {
          author_id: string;
          body: string | null;
          call_outcome: string | null;
          created_at: string;
          id: string;
          kind: string;
          order_id: string;
        };
        ComputedFields: never;
        Insert: {
          author_id: string;
          body?: string | null;
          call_outcome?: string | null;
          created_at?: string;
          id?: string;
          kind: string;
          order_id: string;
        };
        Update: {
          author_id?: string;
          body?: string | null;
          call_outcome?: string | null;
          created_at?: string;
          id?: string;
          kind?: string;
          order_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'order_notes_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
        ];
      };
      order_status_history: {
        Row: {
          actor_id: string | null;
          actor_type: string;
          created_at: string;
          from_status: Database['public']['Enums']['order_status'] | null;
          id: number;
          order_id: string;
          reason: string | null;
          to_status: Database['public']['Enums']['order_status'];
        };
        ComputedFields: never;
        Insert: {
          actor_id?: string | null;
          actor_type: string;
          created_at?: string;
          from_status?: Database['public']['Enums']['order_status'] | null;
          id?: never;
          order_id: string;
          reason?: string | null;
          to_status: Database['public']['Enums']['order_status'];
        };
        Update: {
          actor_id?: string | null;
          actor_type?: string;
          created_at?: string;
          from_status?: Database['public']['Enums']['order_status'] | null;
          id?: never;
          order_id?: string;
          reason?: string | null;
          to_status?: Database['public']['Enums']['order_status'];
        };
        Relationships: [
          {
            foreignKeyName: 'order_status_history_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
        ];
      };
      order_status_transitions: {
        Row: {
          customer_allowed: boolean;
          from_status: Database['public']['Enums']['order_status'];
          inventory_effect: string;
          required_permission: string;
          to_status: Database['public']['Enums']['order_status'];
        };
        ComputedFields: never;
        Insert: {
          customer_allowed?: boolean;
          from_status: Database['public']['Enums']['order_status'];
          inventory_effect: string;
          required_permission: string;
          to_status: Database['public']['Enums']['order_status'];
        };
        Update: {
          customer_allowed?: boolean;
          from_status?: Database['public']['Enums']['order_status'];
          inventory_effect?: string;
          required_permission?: string;
          to_status?: Database['public']['Enums']['order_status'];
        };
        Relationships: [
          {
            foreignKeyName: 'order_status_transitions_required_permission_fkey';
            columns: ['required_permission'];
            isOneToOne: false;
            referencedRelation: 'permissions';
            referencedColumns: ['code'];
          },
        ];
      };
      orders: {
        Row: {
          address_line: string;
          cancel_reason: string | null;
          cancelled_at: string | null;
          channel: Database['public']['Enums']['sales_channel'];
          confirmed_at: string | null;
          coupon_code: string | null;
          currency: string;
          customer_id: string;
          customer_note: string | null;
          delivered_at: string | null;
          discount_minor: number;
          expires_at: string | null;
          id: string;
          idempotency_key: string;
          landmark: string | null;
          locale: string;
          municipality_id: number;
          municipality_name: string;
          order_number: string;
          payment_method: string;
          payment_status: Database['public']['Enums']['payment_status'];
          phone: string;
          pickup_point_id: string | null;
          placed_at: string;
          recipient_name: string;
          region_id: number;
          region_name: string;
          request_hash: string;
          shipped_at: string | null;
          shipping_method_code: string;
          shipping_method_id: string;
          shipping_minor: number;
          status: Database['public']['Enums']['order_status'];
          subtotal_minor: number;
          total_minor: number;
          updated_at: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          address_line: string;
          cancel_reason?: string | null;
          cancelled_at?: string | null;
          channel: Database['public']['Enums']['sales_channel'];
          confirmed_at?: string | null;
          coupon_code?: string | null;
          currency: string;
          customer_id: string;
          customer_note?: string | null;
          delivered_at?: string | null;
          discount_minor?: number;
          expires_at?: string | null;
          id?: string;
          idempotency_key: string;
          landmark?: string | null;
          locale: string;
          municipality_id: number;
          municipality_name: string;
          order_number: string;
          payment_method?: string;
          payment_status?: Database['public']['Enums']['payment_status'];
          phone: string;
          pickup_point_id?: string | null;
          placed_at?: string;
          recipient_name: string;
          region_id: number;
          region_name: string;
          request_hash: string;
          shipped_at?: string | null;
          shipping_method_code: string;
          shipping_method_id: string;
          shipping_minor?: number;
          status?: Database['public']['Enums']['order_status'];
          subtotal_minor: number;
          total_minor: number;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          address_line?: string;
          cancel_reason?: string | null;
          cancelled_at?: string | null;
          channel?: Database['public']['Enums']['sales_channel'];
          confirmed_at?: string | null;
          coupon_code?: string | null;
          currency?: string;
          customer_id?: string;
          customer_note?: string | null;
          delivered_at?: string | null;
          discount_minor?: number;
          expires_at?: string | null;
          id?: string;
          idempotency_key?: string;
          landmark?: string | null;
          locale?: string;
          municipality_id?: number;
          municipality_name?: string;
          order_number?: string;
          payment_method?: string;
          payment_status?: Database['public']['Enums']['payment_status'];
          phone?: string;
          pickup_point_id?: string | null;
          placed_at?: string;
          recipient_name?: string;
          region_id?: number;
          region_name?: string;
          request_hash?: string;
          shipped_at?: string | null;
          shipping_method_code?: string;
          shipping_method_id?: string;
          shipping_minor?: number;
          status?: Database['public']['Enums']['order_status'];
          subtotal_minor?: number;
          total_minor?: number;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'orders_currency_fkey';
            columns: ['currency'];
            isOneToOne: false;
            referencedRelation: 'currencies';
            referencedColumns: ['code'];
          },
          {
            foreignKeyName: 'orders_customer_id_fkey';
            columns: ['customer_id'];
            isOneToOne: false;
            referencedRelation: 'customers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'orders_locale_fkey';
            columns: ['locale'];
            isOneToOne: false;
            referencedRelation: 'locales';
            referencedColumns: ['code'];
          },
          {
            foreignKeyName: 'orders_municipality_id_fkey';
            columns: ['municipality_id'];
            isOneToOne: false;
            referencedRelation: 'municipalities';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'orders_pickup_point_id_fkey';
            columns: ['pickup_point_id'];
            isOneToOne: false;
            referencedRelation: 'pickup_points';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'orders_region_id_fkey';
            columns: ['region_id'];
            isOneToOne: false;
            referencedRelation: 'regions';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'orders_shipping_method_id_fkey';
            columns: ['shipping_method_id'];
            isOneToOne: false;
            referencedRelation: 'shipping_methods';
            referencedColumns: ['id'];
          },
        ];
      };
      payments: {
        Row: {
          amount_minor: number;
          confirmed_at: string | null;
          created_at: string;
          currency: string;
          id: string;
          method: string;
          order_id: string;
          provider_reference: string | null;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          amount_minor: number;
          confirmed_at?: string | null;
          created_at?: string;
          currency: string;
          id?: string;
          method: string;
          order_id: string;
          provider_reference?: string | null;
          status?: string;
        };
        Update: {
          amount_minor?: number;
          confirmed_at?: string | null;
          created_at?: string;
          currency?: string;
          id?: string;
          method?: string;
          order_id?: string;
          provider_reference?: string | null;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'payments_currency_fkey';
            columns: ['currency'];
            isOneToOne: false;
            referencedRelation: 'currencies';
            referencedColumns: ['code'];
          },
          {
            foreignKeyName: 'payments_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
        ];
      };
      permissions: {
        Row: {
          code: string;
          description: string;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          description: string;
        };
        Update: {
          code?: string;
          description?: string;
        };
        Relationships: [];
      };
      pickup_points: {
        Row: {
          address: string;
          carrier_id: string | null;
          id: string;
          is_active: boolean;
          municipality_id: number;
          name: string;
          region_id: number;
        };
        ComputedFields: never;
        Insert: {
          address: string;
          carrier_id?: string | null;
          id?: string;
          is_active?: boolean;
          municipality_id: number;
          name: string;
          region_id: number;
        };
        Update: {
          address?: string;
          carrier_id?: string | null;
          id?: string;
          is_active?: boolean;
          municipality_id?: number;
          name?: string;
          region_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'pickup_points_carrier_id_fkey';
            columns: ['carrier_id'];
            isOneToOne: false;
            referencedRelation: 'carriers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'pickup_points_municipality_id_region_id_fkey';
            columns: ['municipality_id', 'region_id'];
            isOneToOne: false;
            referencedRelation: 'municipalities';
            referencedColumns: ['id', 'region_id'];
          },
        ];
      };
      product_categories: {
        Row: {
          category_id: string;
          product_id: string;
        };
        ComputedFields: never;
        Insert: {
          category_id: string;
          product_id: string;
        };
        Update: {
          category_id?: string;
          product_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'product_categories_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'product_categories_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
        ];
      };
      product_media: {
        Row: {
          alt: NonNullable<Json>;
          created_at: string;
          height: number | null;
          id: string;
          option_value_id: string | null;
          position: number;
          product_id: string;
          renditions: NonNullable<Json>;
          storage_path: string;
          variant_id: string | null;
          width: number | null;
        };
        ComputedFields: never;
        Insert: {
          alt?: NonNullable<Json>;
          created_at?: string;
          height?: number | null;
          id?: string;
          option_value_id?: string | null;
          position?: number;
          product_id: string;
          renditions?: NonNullable<Json>;
          storage_path: string;
          variant_id?: string | null;
          width?: number | null;
        };
        Update: {
          alt?: NonNullable<Json>;
          created_at?: string;
          height?: number | null;
          id?: string;
          option_value_id?: string | null;
          position?: number;
          product_id?: string;
          renditions?: NonNullable<Json>;
          storage_path?: string;
          variant_id?: string | null;
          width?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'product_media_option_value_id_fkey';
            columns: ['option_value_id'];
            isOneToOne: false;
            referencedRelation: 'option_values';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'product_media_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'product_media_variant_id_fkey';
            columns: ['variant_id'];
            isOneToOne: false;
            referencedRelation: 'product_variants';
            referencedColumns: ['id'];
          },
        ];
      };
      product_options: {
        Row: {
          option_type_id: string;
          position: number;
          product_id: string;
        };
        ComputedFields: never;
        Insert: {
          option_type_id: string;
          position: number;
          product_id: string;
        };
        Update: {
          option_type_id?: string;
          position?: number;
          product_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'product_options_option_type_id_fkey';
            columns: ['option_type_id'];
            isOneToOne: false;
            referencedRelation: 'option_types';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'product_options_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
        ];
      };
      product_translations: {
        Row: {
          description: string | null;
          locale: string;
          name: string;
          product_id: string;
          search_vector: unknown;
          seo_description: string | null;
          seo_title: string | null;
          short_description: string | null;
        };
        ComputedFields: never;
        Insert: {
          description?: string | null;
          locale: string;
          name: string;
          product_id: string;
          search_vector?: never;
          seo_description?: string | null;
          seo_title?: string | null;
          short_description?: string | null;
        };
        Update: {
          description?: string | null;
          locale?: string;
          name?: string;
          product_id?: string;
          search_vector?: never;
          seo_description?: string | null;
          seo_title?: string | null;
          short_description?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'product_translations_locale_fkey';
            columns: ['locale'];
            isOneToOne: false;
            referencedRelation: 'locales';
            referencedColumns: ['code'];
          },
          {
            foreignKeyName: 'product_translations_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
        ];
      };
      product_variants: {
        Row: {
          barcode: string | null;
          created_at: string;
          id: string;
          position: number;
          price_override_minor: number | null;
          product_id: string;
          sku: string;
          status: Database['public']['Enums']['variant_status'];
          updated_at: string;
          weight_grams: number | null;
        };
        ComputedFields: never;
        Insert: {
          barcode?: string | null;
          created_at?: string;
          id?: string;
          position?: number;
          price_override_minor?: number | null;
          product_id: string;
          sku: string;
          status?: Database['public']['Enums']['variant_status'];
          updated_at?: string;
          weight_grams?: number | null;
        };
        Update: {
          barcode?: string | null;
          created_at?: string;
          id?: string;
          position?: number;
          price_override_minor?: number | null;
          product_id?: string;
          sku?: string;
          status?: Database['public']['Enums']['variant_status'];
          updated_at?: string;
          weight_grams?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'product_variants_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
        ];
      };
      products: {
        Row: {
          archived_at: string | null;
          base_price_minor: number;
          brand_id: string | null;
          compare_at_price_minor: number | null;
          created_at: string;
          created_by: string | null;
          currency: string;
          gender: Database['public']['Enums']['product_gender'];
          id: string;
          is_featured: boolean;
          is_new_arrival: boolean;
          ownership_type: Database['public']['Enums']['product_ownership'];
          primary_category_id: string | null;
          published_at: string | null;
          slug: string;
          status: Database['public']['Enums']['product_status'];
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          base_price_minor: number;
          brand_id?: string | null;
          compare_at_price_minor?: number | null;
          created_at?: string;
          created_by?: string | null;
          currency?: string;
          gender: Database['public']['Enums']['product_gender'];
          id?: string;
          is_featured?: boolean;
          is_new_arrival?: boolean;
          ownership_type?: Database['public']['Enums']['product_ownership'];
          primary_category_id?: string | null;
          published_at?: string | null;
          slug: string;
          status?: Database['public']['Enums']['product_status'];
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          base_price_minor?: number;
          brand_id?: string | null;
          compare_at_price_minor?: number | null;
          created_at?: string;
          created_by?: string | null;
          currency?: string;
          gender?: Database['public']['Enums']['product_gender'];
          id?: string;
          is_featured?: boolean;
          is_new_arrival?: boolean;
          ownership_type?: Database['public']['Enums']['product_ownership'];
          primary_category_id?: string | null;
          published_at?: string | null;
          slug?: string;
          status?: Database['public']['Enums']['product_status'];
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'products_brand_id_fkey';
            columns: ['brand_id'];
            isOneToOne: false;
            referencedRelation: 'brands';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'products_currency_fkey';
            columns: ['currency'];
            isOneToOne: false;
            referencedRelation: 'currencies';
            referencedColumns: ['code'];
          },
          {
            foreignKeyName: 'products_primary_category_id_fkey';
            columns: ['primary_category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          display_name: string | null;
          id: string;
          preferred_locale: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          display_name?: string | null;
          id: string;
          preferred_locale?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          display_name?: string | null;
          id?: string;
          preferred_locale?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'profiles_preferred_locale_fkey';
            columns: ['preferred_locale'];
            isOneToOne: false;
            referencedRelation: 'locales';
            referencedColumns: ['code'];
          },
        ];
      };
      refunds: {
        Row: {
          amount_minor: number;
          created_at: string;
          created_by: string | null;
          id: string;
          order_id: string;
          payment_id: string;
          reason: string;
        };
        ComputedFields: never;
        Insert: {
          amount_minor: number;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          order_id: string;
          payment_id: string;
          reason: string;
        };
        Update: {
          amount_minor?: number;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          order_id?: string;
          payment_id?: string;
          reason?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'refunds_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'refunds_payment_id_fkey';
            columns: ['payment_id'];
            isOneToOne: false;
            referencedRelation: 'payments';
            referencedColumns: ['id'];
          },
        ];
      };
      regions: {
        Row: {
          code: string;
          country_code: string;
          created_at: string;
          id: number;
          is_active: boolean;
          name_ar: string;
          name_latin: string;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          country_code: string;
          created_at?: string;
          id?: never;
          is_active?: boolean;
          name_ar: string;
          name_latin: string;
        };
        Update: {
          code?: string;
          country_code?: string;
          created_at?: string;
          id?: never;
          is_active?: boolean;
          name_ar?: string;
          name_latin?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'regions_country_code_fkey';
            columns: ['country_code'];
            isOneToOne: false;
            referencedRelation: 'countries';
            referencedColumns: ['code'];
          },
        ];
      };
      role_permissions: {
        Row: {
          permission_code: string;
          role_id: string;
        };
        ComputedFields: never;
        Insert: {
          permission_code: string;
          role_id: string;
        };
        Update: {
          permission_code?: string;
          role_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'role_permissions_permission_code_fkey';
            columns: ['permission_code'];
            isOneToOne: false;
            referencedRelation: 'permissions';
            referencedColumns: ['code'];
          },
          {
            foreignKeyName: 'role_permissions_role_id_fkey';
            columns: ['role_id'];
            isOneToOne: false;
            referencedRelation: 'roles';
            referencedColumns: ['id'];
          },
        ];
      };
      roles: {
        Row: {
          created_at: string;
          description: string | null;
          id: string;
          is_system: boolean;
          key: string;
          name: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: string;
          is_system?: boolean;
          key: string;
          name: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: string;
          is_system?: boolean;
          key?: string;
          name?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      shipments: {
        Row: {
          carrier_id: string | null;
          created_at: string;
          created_by: string | null;
          failure_reason: string | null;
          id: string;
          order_id: string;
          status: string;
          tracking_number: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          carrier_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          failure_reason?: string | null;
          id?: string;
          order_id: string;
          status?: string;
          tracking_number?: string | null;
          updated_at?: string;
        };
        Update: {
          carrier_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          failure_reason?: string | null;
          id?: string;
          order_id?: string;
          status?: string;
          tracking_number?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'shipments_carrier_id_fkey';
            columns: ['carrier_id'];
            isOneToOne: false;
            referencedRelation: 'carriers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'shipments_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
        ];
      };
      shipping_methods: {
        Row: {
          code: string;
          id: string;
          is_active: boolean;
          labels: NonNullable<Json>;
          position: number;
          requires_pickup_point: boolean;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          id?: string;
          is_active?: boolean;
          labels: NonNullable<Json>;
          position?: number;
          requires_pickup_point?: boolean;
        };
        Update: {
          code?: string;
          id?: string;
          is_active?: boolean;
          labels?: NonNullable<Json>;
          position?: number;
          requires_pickup_point?: boolean;
        };
        Relationships: [];
      };
      shipping_rates: {
        Row: {
          carrier_id: string | null;
          created_at: string;
          currency: string;
          est_days_max: number | null;
          est_days_min: number | null;
          free_over_minor: number | null;
          id: string;
          is_active: boolean;
          method_id: string;
          price_minor: number;
          valid_from: string;
          valid_to: string | null;
          zone_id: string;
        };
        ComputedFields: never;
        Insert: {
          carrier_id?: string | null;
          created_at?: string;
          currency?: string;
          est_days_max?: number | null;
          est_days_min?: number | null;
          free_over_minor?: number | null;
          id?: string;
          is_active?: boolean;
          method_id: string;
          price_minor: number;
          valid_from?: string;
          valid_to?: string | null;
          zone_id: string;
        };
        Update: {
          carrier_id?: string | null;
          created_at?: string;
          currency?: string;
          est_days_max?: number | null;
          est_days_min?: number | null;
          free_over_minor?: number | null;
          id?: string;
          is_active?: boolean;
          method_id?: string;
          price_minor?: number;
          valid_from?: string;
          valid_to?: string | null;
          zone_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'shipping_rates_carrier_id_fkey';
            columns: ['carrier_id'];
            isOneToOne: false;
            referencedRelation: 'carriers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'shipping_rates_currency_fkey';
            columns: ['currency'];
            isOneToOne: false;
            referencedRelation: 'currencies';
            referencedColumns: ['code'];
          },
          {
            foreignKeyName: 'shipping_rates_method_id_fkey';
            columns: ['method_id'];
            isOneToOne: false;
            referencedRelation: 'shipping_methods';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'shipping_rates_zone_id_fkey';
            columns: ['zone_id'];
            isOneToOne: false;
            referencedRelation: 'shipping_zones';
            referencedColumns: ['id'];
          },
        ];
      };
      shipping_zone_regions: {
        Row: {
          region_id: number;
          zone_id: string;
        };
        ComputedFields: never;
        Insert: {
          region_id: number;
          zone_id: string;
        };
        Update: {
          region_id?: number;
          zone_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'shipping_zone_regions_region_id_fkey';
            columns: ['region_id'];
            isOneToOne: true;
            referencedRelation: 'regions';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'shipping_zone_regions_zone_id_fkey';
            columns: ['zone_id'];
            isOneToOne: false;
            referencedRelation: 'shipping_zones';
            referencedColumns: ['id'];
          },
        ];
      };
      shipping_zones: {
        Row: {
          code: string;
          created_at: string;
          id: string;
          is_active: boolean;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name: string;
        };
        Update: {
          code?: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
        };
        Relationships: [];
      };
      staff_members: {
        Row: {
          created_at: string;
          created_by: string | null;
          full_name: string;
          status: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          full_name: string;
          status?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          full_name?: string;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      staff_roles: {
        Row: {
          granted_at: string;
          granted_by: string | null;
          role_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          granted_at?: string;
          granted_by?: string | null;
          role_id: string;
          user_id: string;
        };
        Update: {
          granted_at?: string;
          granted_by?: string | null;
          role_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'staff_roles_role_id_fkey';
            columns: ['role_id'];
            isOneToOne: false;
            referencedRelation: 'roles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'staff_roles_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'staff_members';
            referencedColumns: ['user_id'];
          },
        ];
      };
      stock_locations: {
        Row: {
          code: string;
          created_at: string;
          id: string;
          is_active: boolean;
          is_default: boolean;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          is_default?: boolean;
          name: string;
        };
        Update: {
          code?: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          is_default?: boolean;
          name?: string;
        };
        Relationships: [];
      };
      stock_reservations: {
        Row: {
          created_at: string;
          id: string;
          location_id: string;
          order_id: string;
          order_item_id: string;
          quantity: number;
          status: string;
          updated_at: string;
          variant_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          location_id: string;
          order_id: string;
          order_item_id: string;
          quantity: number;
          status?: string;
          updated_at?: string;
          variant_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          location_id?: string;
          order_id?: string;
          order_item_id?: string;
          quantity?: number;
          status?: string;
          updated_at?: string;
          variant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'stock_reservations_location_id_fkey';
            columns: ['location_id'];
            isOneToOne: false;
            referencedRelation: 'stock_locations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'stock_reservations_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'stock_reservations_order_item_id_fkey';
            columns: ['order_item_id'];
            isOneToOne: true;
            referencedRelation: 'order_items';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'stock_reservations_variant_id_fkey';
            columns: ['variant_id'];
            isOneToOne: false;
            referencedRelation: 'product_variants';
            referencedColumns: ['id'];
          },
        ];
      };
      store_settings: {
        Row: {
          description: string;
          is_public: boolean;
          key: string;
          updated_at: string;
          updated_by: string | null;
          value: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          description: string;
          is_public?: boolean;
          key: string;
          updated_at?: string;
          updated_by?: string | null;
          value: NonNullable<Json>;
        };
        Update: {
          description?: string;
          is_public?: boolean;
          key?: string;
          updated_at?: string;
          updated_by?: string | null;
          value?: NonNullable<Json>;
        };
        Relationships: [];
      };
      variant_option_values: {
        Row: {
          option_type_id: string;
          option_value_id: string;
          variant_id: string;
        };
        ComputedFields: never;
        Insert: {
          option_type_id: string;
          option_value_id: string;
          variant_id: string;
        };
        Update: {
          option_type_id?: string;
          option_value_id?: string;
          variant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'variant_option_values_option_type_id_fkey';
            columns: ['option_type_id'];
            isOneToOne: false;
            referencedRelation: 'option_types';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'variant_option_values_option_value_id_fkey';
            columns: ['option_value_id'];
            isOneToOne: false;
            referencedRelation: 'option_values';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'variant_option_values_variant_id_fkey';
            columns: ['variant_id'];
            isOneToOne: false;
            referencedRelation: 'product_variants';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      admin_dashboard: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_product_create: { Args: { p_input: Json }; Returns: string };
      catalog_v1_categories: { Args: { p_locale?: string }; Returns: Json };
      catalog_v1_product: { Args: { p_locale?: string; p_slug: string }; Returns: Json };
      catalog_v1_products: {
        Args: {
          p_category_slug?: string;
          p_gender?: string;
          p_limit?: number;
          p_locale?: string;
          p_offset?: number;
          p_query?: string;
          p_sort?: string;
        };
        Returns: Json;
      };
      catalog_v1_shipping_options: {
        Args: { p_locale?: string; p_region_id: number };
        Returns: Json;
      };
      checkout_place_order: { Args: { p_request: Json }; Returns: Json };
      checkout_quote: { Args: { p_request: Json }; Returns: Json };
      has_permission: { Args: { p_code: string }; Returns: boolean };
      inventory_adjust: {
        Args: {
          p_damaged_delta: number;
          p_location_id?: string;
          p_on_hand_delta: number;
          p_reason: string;
          p_variant_id: string;
        };
        Returns: undefined;
      };
      inventory_inspect_quarantine: {
        Args: {
          p_damaged: number;
          p_location_id?: string;
          p_reason: string;
          p_restock: number;
          p_variant_id: string;
        };
        Returns: undefined;
      };
      inventory_receive: {
        Args: {
          p_location_id?: string;
          p_quantity: number;
          p_reason: string;
          p_unit_cost_minor: number;
          p_variant_id: string;
        };
        Returns: undefined;
      };
      my_permissions: { Args: Record<PropertyKey, never>; Returns: string[] };
      order_add_note: {
        Args: { p_body: string; p_call_outcome?: string; p_kind: string; p_order_id: string };
        Returns: string;
      };
      order_track: { Args: { p_order_number: string; p_phone: string }; Returns: Json };
      order_transition: {
        Args: { p_order_id: string; p_reason?: string; p_to_status: string };
        Returns: Json;
      };
    };
    Enums: {
      inventory_movement_type:
        | 'receipt'
        | 'adjustment'
        | 'reserve'
        | 'release'
        | 'release_expired'
        | 'sale'
        | 'return_received'
        | 'restock'
        | 'write_off_damaged';
      order_status:
        | 'pending'
        | 'confirmed'
        | 'preparing'
        | 'shipped'
        | 'out_for_delivery'
        | 'delivered'
        | 'cancelled'
        | 'failed_delivery'
        | 'returned'
        | 'partially_returned';
      payment_status: 'unpaid' | 'paid' | 'failed' | 'partially_refunded' | 'refunded';
      product_gender: 'men' | 'women' | 'unisex';
      product_ownership: 'own_brand' | 'sourced_owned' | 'consignment' | 'dropship';
      product_status: 'draft' | 'published' | 'archived';
      sales_channel: 'web' | 'android' | 'admin';
      variant_status: 'active' | 'inactive' | 'archived';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      inventory_movement_type: [
        'receipt',
        'adjustment',
        'reserve',
        'release',
        'release_expired',
        'sale',
        'return_received',
        'restock',
        'write_off_damaged',
      ],
      order_status: [
        'pending',
        'confirmed',
        'preparing',
        'shipped',
        'out_for_delivery',
        'delivered',
        'cancelled',
        'failed_delivery',
        'returned',
        'partially_returned',
      ],
      payment_status: ['unpaid', 'paid', 'failed', 'partially_refunded', 'refunded'],
      product_gender: ['men', 'women', 'unisex'],
      product_ownership: ['own_brand', 'sourced_owned', 'consignment', 'dropship'],
      product_status: ['draft', 'published', 'archived'],
      sales_channel: ['web', 'android', 'admin'],
      variant_status: ['active', 'inactive', 'archived'],
    },
  },
} as const;
