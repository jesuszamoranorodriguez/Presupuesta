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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      clientes: {
        Row: {
          actualizado_en: string
          ciudad: string | null
          cp: string | null
          creado_en: string
          direccion: string | null
          email: string | null
          id: string
          nif: string | null
          nombre: string
          propietario_id: string
          telefono: string | null
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          ciudad?: string | null
          cp?: string | null
          creado_en?: string
          direccion?: string | null
          email?: string | null
          id?: string
          nif?: string | null
          nombre: string
          propietario_id: string
          telefono?: string | null
        }
        Update: {
          actualizado_en?: string
          ciudad?: string | null
          cp?: string | null
          creado_en?: string
          direccion?: string | null
          email?: string | null
          id?: string
          nif?: string | null
          nombre?: string
          propietario_id?: string
          telefono?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clientes_propietario_id_fkey"
            columns: ["propietario_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      factura_lineas: {
        Row: {
          cantidad: number
          creado_en: string
          descripcion: string
          factura_id: string
          id: string
          importe: number
          orden: number
          precio_unitario: number
          tipo: Database["public"]["Enums"]["tipo_partida"]
          unidad: string
        }
        ComputedFields: never
        Insert: {
          cantidad?: number
          creado_en?: string
          descripcion: string
          factura_id: string
          id?: string
          importe: number
          orden?: number
          precio_unitario?: number
          tipo?: Database["public"]["Enums"]["tipo_partida"]
          unidad?: string
        }
        Update: {
          cantidad?: number
          creado_en?: string
          descripcion?: string
          factura_id?: string
          id?: string
          importe?: number
          orden?: number
          precio_unitario?: number
          tipo?: Database["public"]["Enums"]["tipo_partida"]
          unidad?: string
        }
        Relationships: [
          {
            foreignKeyName: "factura_lineas_factura_id_fkey"
            columns: ["factura_id"]
            isOneToOne: false
            referencedRelation: "facturas"
            referencedColumns: ["id"]
          },
        ]
      }
      facturas: {
        Row: {
          base_imponible: number
          cliente_ciudad: string | null
          cliente_cp: string | null
          cliente_direccion: string | null
          cliente_email: string | null
          cliente_nif: string | null
          cliente_nombre: string
          cliente_telefono: string | null
          creado_en: string
          cuota_iva: number
          emisor_ciudad: string | null
          emisor_cp: string | null
          emisor_direccion: string | null
          emisor_email: string | null
          emisor_iban: string | null
          emisor_nif: string
          emisor_nombre: string
          emisor_provincia: string | null
          emisor_telefono: string | null
          estado: Database["public"]["Enums"]["estado_factura"]
          fecha_emision: string
          hash: string
          hash_anterior: string
          id: string
          iva_porcentaje: number
          numero: number
          numero_completo: string
          presupuesto_id: string
          propietario_id: string
          qr_contenido: string
          serie: string
          serie_id: string
          total: number
        }
        ComputedFields: never
        Insert: {
          base_imponible: number
          cliente_ciudad?: string | null
          cliente_cp?: string | null
          cliente_direccion?: string | null
          cliente_email?: string | null
          cliente_nif?: string | null
          cliente_nombre: string
          cliente_telefono?: string | null
          creado_en?: string
          cuota_iva: number
          emisor_ciudad?: string | null
          emisor_cp?: string | null
          emisor_direccion?: string | null
          emisor_email?: string | null
          emisor_iban?: string | null
          emisor_nif: string
          emisor_nombre: string
          emisor_provincia?: string | null
          emisor_telefono?: string | null
          estado?: Database["public"]["Enums"]["estado_factura"]
          fecha_emision?: string
          hash: string
          hash_anterior?: string
          id?: string
          iva_porcentaje: number
          numero: number
          numero_completo: string
          presupuesto_id: string
          propietario_id: string
          qr_contenido: string
          serie: string
          serie_id: string
          total: number
        }
        Update: {
          base_imponible?: number
          cliente_ciudad?: string | null
          cliente_cp?: string | null
          cliente_direccion?: string | null
          cliente_email?: string | null
          cliente_nif?: string | null
          cliente_nombre?: string
          cliente_telefono?: string | null
          creado_en?: string
          cuota_iva?: number
          emisor_ciudad?: string | null
          emisor_cp?: string | null
          emisor_direccion?: string | null
          emisor_email?: string | null
          emisor_iban?: string | null
          emisor_nif?: string
          emisor_nombre?: string
          emisor_provincia?: string | null
          emisor_telefono?: string | null
          estado?: Database["public"]["Enums"]["estado_factura"]
          fecha_emision?: string
          hash?: string
          hash_anterior?: string
          id?: string
          iva_porcentaje?: number
          numero?: number
          numero_completo?: string
          presupuesto_id?: string
          propietario_id?: string
          qr_contenido?: string
          serie?: string
          serie_id?: string
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "facturas_presupuesto_id_fkey"
            columns: ["presupuesto_id"]
            isOneToOne: true
            referencedRelation: "presupuestos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "facturas_propietario_id_fkey"
            columns: ["propietario_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "facturas_serie_id_fkey"
            columns: ["serie_id"]
            isOneToOne: false
            referencedRelation: "series_factura"
            referencedColumns: ["id"]
          },
        ]
      }
      partidas: {
        Row: {
          cantidad: number
          confianza: Database["public"]["Enums"]["nivel_confianza"] | null
          creado_en: string
          descripcion: string
          id: string
          importe: number | null
          orden: number
          origen: Database["public"]["Enums"]["origen_partida"]
          precio_confirmado: boolean
          precio_unitario: number
          presupuesto_id: string
          tarifa_id: string | null
          tipo: Database["public"]["Enums"]["tipo_partida"]
          unidad: string
        }
        ComputedFields: never
        Insert: {
          cantidad?: number
          confianza?: Database["public"]["Enums"]["nivel_confianza"] | null
          creado_en?: string
          descripcion: string
          id?: string
          importe?: never
          orden?: number
          origen?: Database["public"]["Enums"]["origen_partida"]
          precio_confirmado?: boolean
          precio_unitario?: number
          presupuesto_id: string
          tarifa_id?: string | null
          tipo?: Database["public"]["Enums"]["tipo_partida"]
          unidad?: string
        }
        Update: {
          cantidad?: number
          confianza?: Database["public"]["Enums"]["nivel_confianza"] | null
          creado_en?: string
          descripcion?: string
          id?: string
          importe?: never
          orden?: number
          origen?: Database["public"]["Enums"]["origen_partida"]
          precio_confirmado?: boolean
          precio_unitario?: number
          presupuesto_id?: string
          tarifa_id?: string | null
          tipo?: Database["public"]["Enums"]["tipo_partida"]
          unidad?: string
        }
        Relationships: [
          {
            foreignKeyName: "partidas_presupuesto_id_fkey"
            columns: ["presupuesto_id"]
            isOneToOne: false
            referencedRelation: "presupuestos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partidas_tarifa_id_fkey"
            columns: ["tarifa_id"]
            isOneToOne: false
            referencedRelation: "tarifas"
            referencedColumns: ["id"]
          },
        ]
      }
      presupuesto_eventos: {
        Row: {
          actor: string
          actor_id: string | null
          creado_en: string
          datos: NonNullable<Json>
          id: string
          presupuesto_id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          actor: string
          actor_id?: string | null
          creado_en?: string
          datos?: NonNullable<Json>
          id?: string
          presupuesto_id: string
          tipo: string
        }
        Update: {
          actor?: string
          actor_id?: string | null
          creado_en?: string
          datos?: NonNullable<Json>
          id?: string
          presupuesto_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "presupuesto_eventos_presupuesto_id_fkey"
            columns: ["presupuesto_id"]
            isOneToOne: false
            referencedRelation: "presupuestos"
            referencedColumns: ["id"]
          },
        ]
      }
      presupuestos: {
        Row: {
          actualizado_en: string
          base_imponible: number
          cliente_id: string | null
          creado_en: string
          cuota_iva: number
          descripcion_averia: string | null
          enviado_en: string | null
          estado: Database["public"]["Enums"]["estado_presupuesto"]
          ia_generado_en: string | null
          ia_modelo: string | null
          id: string
          iva_porcentaje: number
          notas: string | null
          propietario_id: string
          requiere_visita: boolean
          respondido_en: string | null
          titulo: string
          token_publico: string
          total: number
          validado_en: string | null
          validez_dias: number
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          base_imponible?: number
          cliente_id?: string | null
          creado_en?: string
          cuota_iva?: number
          descripcion_averia?: string | null
          enviado_en?: string | null
          estado?: Database["public"]["Enums"]["estado_presupuesto"]
          ia_generado_en?: string | null
          ia_modelo?: string | null
          id?: string
          iva_porcentaje?: number
          notas?: string | null
          propietario_id: string
          requiere_visita?: boolean
          respondido_en?: string | null
          titulo: string
          token_publico?: string
          total?: number
          validado_en?: string | null
          validez_dias?: number
        }
        Update: {
          actualizado_en?: string
          base_imponible?: number
          cliente_id?: string | null
          creado_en?: string
          cuota_iva?: number
          descripcion_averia?: string | null
          enviado_en?: string | null
          estado?: Database["public"]["Enums"]["estado_presupuesto"]
          ia_generado_en?: string | null
          ia_modelo?: string | null
          id?: string
          iva_porcentaje?: number
          notas?: string | null
          propietario_id?: string
          requiere_visita?: boolean
          respondido_en?: string | null
          titulo?: string
          token_publico?: string
          total?: number
          validado_en?: string | null
          validez_dias?: number
        }
        Relationships: [
          {
            foreignKeyName: "presupuestos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presupuestos_propietario_id_fkey"
            columns: ["propietario_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          actualizado_en: string
          ciudad: string | null
          cp: string | null
          creado_en: string
          direccion: string | null
          email_contacto: string | null
          iban: string | null
          id: string
          iva_defecto: number
          nif: string | null
          nombre_comercial: string | null
          nombre_fiscal: string | null
          provincia: string | null
          serie_factura_defecto: string
          telefono: string | null
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          ciudad?: string | null
          cp?: string | null
          creado_en?: string
          direccion?: string | null
          email_contacto?: string | null
          iban?: string | null
          id: string
          iva_defecto?: number
          nif?: string | null
          nombre_comercial?: string | null
          nombre_fiscal?: string | null
          provincia?: string | null
          serie_factura_defecto?: string
          telefono?: string | null
        }
        Update: {
          actualizado_en?: string
          ciudad?: string | null
          cp?: string | null
          creado_en?: string
          direccion?: string | null
          email_contacto?: string | null
          iban?: string | null
          id?: string
          iva_defecto?: number
          nif?: string | null
          nombre_comercial?: string | null
          nombre_fiscal?: string | null
          provincia?: string | null
          serie_factura_defecto?: string
          telefono?: string | null
        }
        Relationships: []
      }
      series_factura: {
        Row: {
          actualizado_en: string
          creado_en: string
          id: string
          propietario_id: string
          serie: string
          ultimo_numero: number
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          creado_en?: string
          id?: string
          propietario_id: string
          serie: string
          ultimo_numero?: number
        }
        Update: {
          actualizado_en?: string
          creado_en?: string
          id?: string
          propietario_id?: string
          serie?: string
          ultimo_numero?: number
        }
        Relationships: [
          {
            foreignKeyName: "series_factura_propietario_id_fkey"
            columns: ["propietario_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tarifas: {
        Row: {
          activa: boolean
          actualizado_en: string
          creado_en: string
          id: string
          nombre: string
          precio_sin_iva: number
          propietario_id: string
          tipo: Database["public"]["Enums"]["tipo_partida"]
          unidad: string
        }
        ComputedFields: never
        Insert: {
          activa?: boolean
          actualizado_en?: string
          creado_en?: string
          id?: string
          nombre: string
          precio_sin_iva?: number
          propietario_id: string
          tipo?: Database["public"]["Enums"]["tipo_partida"]
          unidad?: string
        }
        Update: {
          activa?: boolean
          actualizado_en?: string
          creado_en?: string
          id?: string
          nombre?: string
          precio_sin_iva?: number
          propietario_id?: string
          tipo?: Database["public"]["Enums"]["tipo_partida"]
          unidad?: string
        }
        Relationships: [
          {
            foreignKeyName: "tarifas_propietario_id_fkey"
            columns: ["propietario_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      caducar_presupuestos_vencidos: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      emitir_factura: { Args: { p_presupuesto_id: string }; Returns: Json }
      obtener_presupuesto_publico: { Args: { p_token: string }; Returns: Json }
      recalcular_totales: {
        Args: { p_presupuesto_id: string }
        Returns: undefined
      }
      responder_presupuesto: {
        Args: { p_aceptado: boolean; p_token: string }
        Returns: Json
      }
    }
    Enums: {
      estado_factura: "emitida" | "pagada" | "anulada"
      estado_presupuesto:
        | "borrador"
        | "generando"
        | "revisado"
        | "enviado"
        | "aceptado"
        | "rechazado"
        | "caducado"
        | "facturado"
      nivel_confianza: "alto" | "medio" | "bajo"
      origen_partida: "ia" | "manual" | "catalogo"
      tipo_partida: "material" | "mano_obra" | "desplazamiento" | "otro"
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
      estado_factura: ["emitida", "pagada", "anulada"],
      estado_presupuesto: [
        "borrador",
        "generando",
        "revisado",
        "enviado",
        "aceptado",
        "rechazado",
        "caducado",
        "facturado",
      ],
      nivel_confianza: ["alto", "medio", "bajo"],
      origen_partida: ["ia", "manual", "catalogo"],
      tipo_partida: ["material", "mano_obra", "desplazamiento", "otro"],
    },
  },
} as const