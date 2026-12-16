
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "admin_assignments": {
                  Row: {
                    "assigned_by": string | null,"assigned_reason": string | null,"created_at": string,"extra_permissions": (string)[],"revoked_permissions": (string)[],"role_key": string,"status": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_by"?: string | null,"assigned_reason"?: string | null,"created_at"?: string,"extra_permissions"?: (string)[],"revoked_permissions"?: (string)[],"role_key": string,"status"?: string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "assigned_by"?: string | null,"assigned_reason"?: string | null,"created_at"?: string,"extra_permissions"?: (string)[],"revoked_permissions"?: (string)[],"role_key"?: string,"status"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "admin_assignments_role_key_fkey"
      columns: ["role_key"]
isOneToOne: false
      referencedRelation: "admin_roles"
      referencedColumns: ["role_key"]
    }
                  ]
                },"admin_audit_logs": {
                  Row: {
                    "action": string,"actor_admin_id": string | null,"after_state": Json | null,"before_state": Json | null,"created_at": string,"id": string,"metadata": NonNullable<Json>,"reason": string,"target_id": string | null,"target_type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_admin_id"?: string | null,"after_state"?: Json | null,"before_state"?: Json | null,"created_at"?: string,"id"?: string,"metadata"?: NonNullable<Json>,"reason": string,"target_id"?: string | null,"target_type": string
                  }
                  Update: {
                    "action"?: string,"actor_admin_id"?: string | null,"after_state"?: Json | null,"before_state"?: Json | null,"created_at"?: string,"id"?: string,"metadata"?: NonNullable<Json>,"reason"?: string,"target_id"?: string | null,"target_type"?: string
                  }
                  Relationships: [
                    
                  ]
                },"admin_invitations": {
                  Row: {
                    "accepted_at": string | null,"accepted_by": string | null,"created_at": string,"email": string,"expires_at": string,"extra_permissions": (string)[],"id": string,"invite_reason": string,"invited_by": string | null,"role_key": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"accepted_by"?: string | null,"created_at"?: string,"email": string,"expires_at"?: string,"extra_permissions"?: (string)[],"id"?: string,"invite_reason": string,"invited_by"?: string | null,"role_key": string,"status"?: string
                  }
                  Update: {
                    "accepted_at"?: string | null,"accepted_by"?: string | null,"created_at"?: string,"email"?: string,"expires_at"?: string,"extra_permissions"?: (string)[],"id"?: string,"invite_reason"?: string,"invited_by"?: string | null,"role_key"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "admin_invitations_role_key_fkey"
      columns: ["role_key"]
isOneToOne: false
      referencedRelation: "admin_roles"
      referencedColumns: ["role_key"]
    }
                  ]
                },"admin_role_permission_matrix": {
                  Row: {
                    "permission_key": string,"role_key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "permission_key": string,"role_key": string
                  }
                  Update: {
                    "permission_key"?: string,"role_key"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "admin_role_permission_matrix_permission_key_fkey"
      columns: ["permission_key"]
isOneToOne: false
      referencedRelation: "role_permissions"
      referencedColumns: ["permission_key"]
    },{
      foreignKeyName: "admin_role_permission_matrix_role_key_fkey"
      columns: ["role_key"]
isOneToOne: false
      referencedRelation: "admin_roles"
      referencedColumns: ["role_key"]
    }
                  ]
                },"admin_roles": {
                  Row: {
                    "created_at": string,"description": string,"display_name": string,"hierarchy_rank": number,"is_system": boolean,"role_key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description": string,"display_name": string,"hierarchy_rank": number,"is_system"?: boolean,"role_key": string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string,"display_name"?: string,"hierarchy_rank"?: number,"is_system"?: boolean,"role_key"?: string
                  }
                  Relationships: [
                    
                  ]
                },"admin_user_notes": {
                  Row: {
                    "author_admin_id": string,"created_at": string,"id": string,"note": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_admin_id": string,"created_at"?: string,"id"?: string,"note": string,"user_id": string
                  }
                  Update: {
                    "author_admin_id"?: string,"created_at"?: string,"id"?: string,"note"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "admin_user_notes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"application_error_events": {
                  Row: {
                    "context": NonNullable<Json>,"created_at": string,"error_code": string | null,"id": string,"message": string,"resolved_at": string | null,"resolved_by": string | null,"severity": string,"source": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "context"?: NonNullable<Json>,"created_at"?: string,"error_code"?: string | null,"id"?: string,"message": string,"resolved_at"?: string | null,"resolved_by"?: string | null,"severity"?: string,"source": string,"status"?: string
                  }
                  Update: {
                    "context"?: NonNullable<Json>,"created_at"?: string,"error_code"?: string | null,"id"?: string,"message"?: string,"resolved_at"?: string | null,"resolved_by"?: string | null,"severity"?: string,"source"?: string,"status"?: string
                  }
                  Relationships: [
                    
                  ]
                },"blind_match_sessions": {
                  Row: {
                    "created_at": string,"id": string,"match_id": string | null,"prompt_question": string,"revealed_at": string | null,"status": string,"updated_at": string,"user_one_answer": string | null,"user_one_id": string,"user_one_reveal_consent": boolean,"user_two_answer": string | null,"user_two_id": string,"user_two_reveal_consent": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"match_id"?: string | null,"prompt_question": string,"revealed_at"?: string | null,"status"?: string,"updated_at"?: string,"user_one_answer"?: string | null,"user_one_id": string,"user_one_reveal_consent"?: boolean,"user_two_answer"?: string | null,"user_two_id": string,"user_two_reveal_consent"?: boolean
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"match_id"?: string | null,"prompt_question"?: string,"revealed_at"?: string | null,"status"?: string,"updated_at"?: string,"user_one_answer"?: string | null,"user_one_id"?: string,"user_one_reveal_consent"?: boolean,"user_two_answer"?: string | null,"user_two_id"?: string,"user_two_reveal_consent"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "blind_match_sessions_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "blind_match_sessions_user_one_id_fkey"
      columns: ["user_one_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "blind_match_sessions_user_two_id_fkey"
      columns: ["user_two_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"circle_comments": {
                  Row: {
                    "circle_post_id": string,"content": string,"created_at": string,"deleted_at": string | null,"id": string,"moderation_status": Database["public"]['Enums']["moderation_status_type"],"parent_comment_id": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "circle_post_id": string,"content": string,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"moderation_status"?: Database["public"]['Enums']["moderation_status_type"],"parent_comment_id"?: string | null,"user_id": string
                  }
                  Update: {
                    "circle_post_id"?: string,"content"?: string,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"moderation_status"?: Database["public"]['Enums']["moderation_status_type"],"parent_comment_id"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "circle_comments_circle_post_id_fkey"
      columns: ["circle_post_id"]
isOneToOne: false
      referencedRelation: "circle_posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "circle_comments_parent_comment_id_fkey"
      columns: ["parent_comment_id"]
isOneToOne: false
      referencedRelation: "circle_comments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "circle_comments_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"circle_members": {
                  Row: {
                    "circle_id": string,"joined_at": string,"role": string,"status": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "circle_id": string,"joined_at"?: string,"role"?: string,"status"?: string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "circle_id"?: string,"joined_at"?: string,"role"?: string,"status"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "circle_members_circle_id_fkey"
      columns: ["circle_id"]
isOneToOne: false
      referencedRelation: "circles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "circle_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"circle_post_reactions": {
                  Row: {
                    "circle_post_id": string,"created_at": string,"id": string,"reaction_type": Database["public"]['Enums']["reaction_kind"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "circle_post_id": string,"created_at"?: string,"id"?: string,"reaction_type"?: Database["public"]['Enums']["reaction_kind"],"user_id": string
                  }
                  Update: {
                    "circle_post_id"?: string,"created_at"?: string,"id"?: string,"reaction_type"?: Database["public"]['Enums']["reaction_kind"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "circle_post_reactions_circle_post_id_fkey"
      columns: ["circle_post_id"]
isOneToOne: false
      referencedRelation: "circle_posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "circle_post_reactions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"circle_posts": {
                  Row: {
                    "circle_id": string,"content": string,"created_at": string,"deleted_at": string | null,"id": string,"moderation_status": Database["public"]['Enums']["moderation_status_type"],"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "circle_id": string,"content": string,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"moderation_status"?: Database["public"]['Enums']["moderation_status_type"],"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "circle_id"?: string,"content"?: string,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"moderation_status"?: Database["public"]['Enums']["moderation_status_type"],"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "circle_posts_circle_id_fkey"
      columns: ["circle_id"]
isOneToOne: false
      referencedRelation: "circles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "circle_posts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"circles": {
                  Row: {
                    "category": string,"created_at": string,"created_by": string,"description": string,"id": string,"members_count": number,"name": string,"posts_count": number,"rules": string | null,"slug": string,"theme_style": string,"updated_at": string,"visibility": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category": string,"created_at"?: string,"created_by": string,"description": string,"id"?: string,"members_count"?: number,"name": string,"posts_count"?: number,"rules"?: string | null,"slug": string,"theme_style"?: string,"updated_at"?: string,"visibility"?: string
                  }
                  Update: {
                    "category"?: string,"created_at"?: string,"created_by"?: string,"description"?: string,"id"?: string,"members_count"?: number,"name"?: string,"posts_count"?: number,"rules"?: string | null,"slug"?: string,"theme_style"?: string,"updated_at"?: string,"visibility"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "circles_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"close_friends": {
                  Row: {
                    "created_at": string,"friend_id": string,"owner_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"friend_id": string,"owner_id": string
                  }
                  Update: {
                    "created_at"?: string,"friend_id"?: string,"owner_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "close_friends_friend_id_fkey"
      columns: ["friend_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "close_friends_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"compliments": {
                  Row: {
                    "context_source": string,"created_at": string,"id": string,"message": string,"receiver_id": string,"responded_at": string | null,"sender_id": string,"status": Database["public"]['Enums']["compliment_status_type"]
                  }
                  ComputedFields: never
                  Insert: {
                    "context_source"?: string,"created_at"?: string,"id"?: string,"message": string,"receiver_id": string,"responded_at"?: string | null,"sender_id": string,"status"?: Database["public"]['Enums']["compliment_status_type"]
                  }
                  Update: {
                    "context_source"?: string,"created_at"?: string,"id"?: string,"message"?: string,"receiver_id"?: string,"responded_at"?: string | null,"sender_id"?: string,"status"?: Database["public"]['Enums']["compliment_status_type"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "compliments_receiver_id_fkey"
      columns: ["receiver_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "compliments_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"confession_authorship": {
                  Row: {
                    "author_user_id": string,"confession_id": string,"created_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_user_id": string,"confession_id": string,"created_at"?: string
                  }
                  Update: {
                    "author_user_id"?: string,"confession_id"?: string,"created_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "confession_authorship_confession_id_fkey"
      columns: ["confession_id"]
isOneToOne: true
      referencedRelation: "confessions"
      referencedColumns: ["id"]
    }
                  ]
                },"confession_bookmarks": {
                  Row: {
                    "confession_id": string,"created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "confession_id": string,"created_at"?: string,"user_id": string
                  }
                  Update: {
                    "confession_id"?: string,"created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "confession_bookmarks_confession_id_fkey"
      columns: ["confession_id"]
isOneToOne: false
      referencedRelation: "confessions"
      referencedColumns: ["id"]
    }
                  ]
                },"confession_comment_authorship": {
                  Row: {
                    "author_user_id": string,"comment_id": string,"created_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_user_id": string,"comment_id": string,"created_at"?: string
                  }
                  Update: {
                    "author_user_id"?: string,"comment_id"?: string,"created_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "confession_comment_authorship_comment_id_fkey"
      columns: ["comment_id"]
isOneToOne: true
      referencedRelation: "confession_comments"
      referencedColumns: ["id"]
    }
                  ]
                },"confession_comments": {
                  Row: {
                    "anonymous_display_name": string,"confession_id": string,"content": string,"created_at": string,"id": string,"moderation_status": Database["public"]['Enums']["moderation_status_type"],"parent_comment_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "anonymous_display_name": string,"confession_id": string,"content": string,"created_at"?: string,"id"?: string,"moderation_status"?: Database["public"]['Enums']["moderation_status_type"],"parent_comment_id"?: string | null
                  }
                  Update: {
                    "anonymous_display_name"?: string,"confession_id"?: string,"content"?: string,"created_at"?: string,"id"?: string,"moderation_status"?: Database["public"]['Enums']["moderation_status_type"],"parent_comment_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "confession_comments_confession_id_fkey"
      columns: ["confession_id"]
isOneToOne: false
      referencedRelation: "confessions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "confession_comments_parent_comment_id_fkey"
      columns: ["parent_comment_id"]
isOneToOne: false
      referencedRelation: "confession_comments"
      referencedColumns: ["id"]
    }
                  ]
                },"confession_investigation_access_logs": {
                  Row: {
                    "admin_id": string,"case_id": string,"comment_id": string | null,"confession_id": string | null,"created_at": string,"id": string,"reason": string
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_id": string,"case_id": string,"comment_id"?: string | null,"confession_id"?: string | null,"created_at"?: string,"id"?: string,"reason": string
                  }
                  Update: {
                    "admin_id"?: string,"case_id"?: string,"comment_id"?: string | null,"confession_id"?: string | null,"created_at"?: string,"id"?: string,"reason"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "confession_investigation_access_logs_comment_id_fkey"
      columns: ["comment_id"]
isOneToOne: false
      referencedRelation: "confession_comments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "confession_investigation_access_logs_confession_id_fkey"
      columns: ["confession_id"]
isOneToOne: false
      referencedRelation: "confessions"
      referencedColumns: ["id"]
    }
                  ]
                },"confession_reactions": {
                  Row: {
                    "confession_id": string,"created_at": string,"id": string,"reaction_type": Database["public"]['Enums']["reaction_kind"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "confession_id": string,"created_at"?: string,"id"?: string,"reaction_type"?: Database["public"]['Enums']["reaction_kind"],"user_id": string
                  }
                  Update: {
                    "confession_id"?: string,"created_at"?: string,"id"?: string,"reaction_type"?: Database["public"]['Enums']["reaction_kind"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "confession_reactions_confession_id_fkey"
      columns: ["confession_id"]
isOneToOne: false
      referencedRelation: "confessions"
      referencedColumns: ["id"]
    }
                  ]
                },"confessions": {
                  Row: {
                    "anonymous_display_name": string,"campus_zone": string | null,"category": string,"content": string,"created_at": string,"id": string,"media_path": string | null,"moderation_status": Database["public"]['Enums']["moderation_status_type"],"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "anonymous_display_name": string,"campus_zone"?: string | null,"category": string,"content": string,"created_at"?: string,"id"?: string,"media_path"?: string | null,"moderation_status"?: Database["public"]['Enums']["moderation_status_type"],"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "anonymous_display_name"?: string,"campus_zone"?: string | null,"category"?: string,"content"?: string,"created_at"?: string,"id"?: string,"media_path"?: string | null,"moderation_status"?: Database["public"]['Enums']["moderation_status_type"],"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"content_moderation_status": {
                  Row: {
                    "id": string,"notes": string | null,"reviewed_by": string | null,"status": Database["public"]['Enums']["moderation_status_type"],"target_id": string,"target_type": Database["public"]['Enums']["report_target_type"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"notes"?: string | null,"reviewed_by"?: string | null,"status"?: Database["public"]['Enums']["moderation_status_type"],"target_id": string,"target_type": Database["public"]['Enums']["report_target_type"],"updated_at"?: string
                  }
                  Update: {
                    "id"?: string,"notes"?: string | null,"reviewed_by"?: string | null,"status"?: Database["public"]['Enums']["moderation_status_type"],"target_id"?: string,"target_type"?: Database["public"]['Enums']["report_target_type"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"conversation_members": {
                  Row: {
                    "conversation_id": string,"deleted_at": string | null,"id": string,"is_archived": boolean,"is_muted": boolean,"joined_at": string,"last_read_at": string | null,"last_read_message_id": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "conversation_id": string,"deleted_at"?: string | null,"id"?: string,"is_archived"?: boolean,"is_muted"?: boolean,"joined_at"?: string,"last_read_at"?: string | null,"last_read_message_id"?: string | null,"user_id": string
                  }
                  Update: {
                    "conversation_id"?: string,"deleted_at"?: string | null,"id"?: string,"is_archived"?: boolean,"is_muted"?: boolean,"joined_at"?: string,"last_read_at"?: string | null,"last_read_message_id"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "conversation_members_conversation_id_fkey"
      columns: ["conversation_id"]
isOneToOne: false
      referencedRelation: "conversations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conversation_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fk_conv_members_last_read_msg"
      columns: ["last_read_message_id"]
isOneToOne: false
      referencedRelation: "messages"
      referencedColumns: ["id"]
    }
                  ]
                },"conversation_requests": {
                  Row: {
                    "conversation_id": string | null,"created_at": string,"id": string,"initial_message": string,"receiver_id": string,"responded_at": string | null,"sender_id": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "conversation_id"?: string | null,"created_at"?: string,"id"?: string,"initial_message": string,"receiver_id": string,"responded_at"?: string | null,"sender_id": string,"status"?: string
                  }
                  Update: {
                    "conversation_id"?: string | null,"created_at"?: string,"id"?: string,"initial_message"?: string,"receiver_id"?: string,"responded_at"?: string | null,"sender_id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "conversation_requests_conversation_id_fkey"
      columns: ["conversation_id"]
isOneToOne: false
      referencedRelation: "conversations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conversation_requests_receiver_id_fkey"
      columns: ["receiver_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conversation_requests_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"conversations": {
                  Row: {
                    "conversation_type": string,"created_at": string,"created_by": string,"id": string,"last_message_at": string | null,"last_message_preview": string | null,"match_id": string | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "conversation_type": string,"created_at"?: string,"created_by": string,"id"?: string,"last_message_at"?: string | null,"last_message_preview"?: string | null,"match_id"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "conversation_type"?: string,"created_at"?: string,"created_by"?: string,"id"?: string,"last_message_at"?: string | null,"last_message_preview"?: string | null,"match_id"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "conversations_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conversations_match_id_fkey"
      columns: ["match_id"]
isOneToOne: true
      referencedRelation: "matches"
      referencedColumns: ["id"]
    }
                  ]
                },"dating_preferences": {
                  Row: {
                    "dating_enabled": boolean,"discovery_mode": Database["public"]['Enums']["discovery_mode_type"],"double_date_ready": boolean,"friendship_enabled": boolean,"is_paused": boolean,"maximum_age": number,"minimum_age": number,"preferred_colleges": (string)[],"preferred_graduation_years": (string)[],"preferred_interests": (string)[],"preferred_languages": (string)[],"prioritize_shared_interests": boolean,"relationship_intentions": (string)[],"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "dating_enabled"?: boolean,"discovery_mode"?: Database["public"]['Enums']["discovery_mode_type"],"double_date_ready"?: boolean,"friendship_enabled"?: boolean,"is_paused"?: boolean,"maximum_age"?: number,"minimum_age"?: number,"preferred_colleges"?: (string)[],"preferred_graduation_years"?: (string)[],"preferred_interests"?: (string)[],"preferred_languages"?: (string)[],"prioritize_shared_interests"?: boolean,"relationship_intentions"?: (string)[],"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "dating_enabled"?: boolean,"discovery_mode"?: Database["public"]['Enums']["discovery_mode_type"],"double_date_ready"?: boolean,"friendship_enabled"?: boolean,"is_paused"?: boolean,"maximum_age"?: number,"minimum_age"?: number,"preferred_colleges"?: (string)[],"preferred_graduation_years"?: (string)[],"preferred_interests"?: (string)[],"preferred_languages"?: (string)[],"prioritize_shared_interests"?: boolean,"relationship_intentions"?: (string)[],"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"dating_swipes": {
                  Row: {
                    "action_type": Database["public"]['Enums']["swipe_action_type"],"actor_id": string,"created_at": string,"id": string,"is_undone": boolean,"target_id": string,"undo_count": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action_type": Database["public"]['Enums']["swipe_action_type"],"actor_id": string,"created_at"?: string,"id"?: string,"is_undone"?: boolean,"target_id": string,"undo_count"?: number,"updated_at"?: string
                  }
                  Update: {
                    "action_type"?: Database["public"]['Enums']["swipe_action_type"],"actor_id"?: string,"created_at"?: string,"id"?: string,"is_undone"?: boolean,"target_id"?: string,"undo_count"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "dating_swipes_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "dating_swipes_target_id_fkey"
      columns: ["target_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"discovery_streaks": {
                  Row: {
                    "current_streak": number,"last_active_date": string | null,"longest_streak": number,"updated_at": string,"user_id": string,"weekly_checkins": number
                  }
                  ComputedFields: never
                  Insert: {
                    "current_streak"?: number,"last_active_date"?: string | null,"longest_streak"?: number,"updated_at"?: string,"user_id": string,"weekly_checkins"?: number
                  }
                  Update: {
                    "current_streak"?: number,"last_active_date"?: string | null,"longest_streak"?: number,"updated_at"?: string,"user_id"?: string,"weekly_checkins"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "discovery_streaks_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"event_rsvps": {
                  Row: {
                    "created_at": string,"event_id": string,"status": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"event_id": string,"status"?: string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"event_id"?: string,"status"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_rsvps_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_rsvps_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"events": {
                  Row: {
                    "category": string,"circle_id": string | null,"created_at": string,"description": string,"end_time": string | null,"event_date": string,"general_venue": string,"id": string,"organizer_id": string,"participant_limit": number | null,"rsvp_count": number,"start_time": string,"status": string,"title": string,"updated_at": string,"visibility": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category": string,"circle_id"?: string | null,"created_at"?: string,"description": string,"end_time"?: string | null,"event_date": string,"general_venue": string,"id"?: string,"organizer_id": string,"participant_limit"?: number | null,"rsvp_count"?: number,"start_time": string,"status"?: string,"title": string,"updated_at"?: string,"visibility"?: string
                  }
                  Update: {
                    "category"?: string,"circle_id"?: string | null,"created_at"?: string,"description"?: string,"end_time"?: string | null,"event_date"?: string,"general_venue"?: string,"id"?: string,"organizer_id"?: string,"participant_limit"?: number | null,"rsvp_count"?: number,"start_time"?: string,"status"?: string,"title"?: string,"updated_at"?: string,"visibility"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "events_circle_id_fkey"
      columns: ["circle_id"]
isOneToOne: false
      referencedRelation: "circles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "events_organizer_id_fkey"
      columns: ["organizer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"feature_flags": {
                  Row: {
                    "description": string,"flag_key": string,"is_enabled": boolean,"label": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "description": string,"flag_key": string,"is_enabled"?: boolean,"label": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "description"?: string,"flag_key"?: string,"is_enabled"?: boolean,"label"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"follow_requests": {
                  Row: {
                    "created_at": string,"id": string,"requester_id": string,"responded_at": string | null,"status": string,"target_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"requester_id": string,"responded_at"?: string | null,"status"?: string,"target_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"requester_id"?: string,"responded_at"?: string | null,"status"?: string,"target_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "follow_requests_requester_id_fkey"
      columns: ["requester_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "follow_requests_target_id_fkey"
      columns: ["target_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"follows": {
                  Row: {
                    "created_at": string,"follower_id": string,"following_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"follower_id": string,"following_id": string
                  }
                  Update: {
                    "created_at"?: string,"follower_id"?: string,"following_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "follows_follower_id_fkey"
      columns: ["follower_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "follows_following_id_fkey"
      columns: ["following_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"hashtags": {
                  Row: {
                    "created_at": string,"id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"interests": {
                  Row: {
                    "category": string,"created_at": string,"id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category": string,"created_at"?: string,"id"?: string,"name": string
                  }
                  Update: {
                    "category"?: string,"created_at"?: string,"id"?: string,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"match_activity": {
                  Row: {
                    "actor_id": string | null,"created_at": string,"event_type": string,"id": string,"match_id": string,"metadata": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"created_at"?: string,"event_type": string,"id"?: string,"match_id": string,"metadata"?: NonNullable<Json>
                  }
                  Update: {
                    "actor_id"?: string | null,"created_at"?: string,"event_type"?: string,"id"?: string,"match_id"?: string,"metadata"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_activity_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_activity_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    }
                  ]
                },"matches": {
                  Row: {
                    "id": string,"matched_at": string,"source": Database["public"]['Enums']["match_source_type"],"status": Database["public"]['Enums']["match_status_type"],"unmatched_at": string | null,"unmatched_by": string | null,"updated_at": string,"user_one_id": string,"user_two_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"matched_at"?: string,"source"?: Database["public"]['Enums']["match_source_type"],"status"?: Database["public"]['Enums']["match_status_type"],"unmatched_at"?: string | null,"unmatched_by"?: string | null,"updated_at"?: string,"user_one_id": string,"user_two_id": string
                  }
                  Update: {
                    "id"?: string,"matched_at"?: string,"source"?: Database["public"]['Enums']["match_source_type"],"status"?: Database["public"]['Enums']["match_status_type"],"unmatched_at"?: string | null,"unmatched_by"?: string | null,"updated_at"?: string,"user_one_id"?: string,"user_two_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "matches_unmatched_by_fkey"
      columns: ["unmatched_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_user_one_id_fkey"
      columns: ["user_one_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_user_two_id_fkey"
      columns: ["user_two_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"message_evidence_access_logs": {
                  Row: {
                    "access_scope": string,"admin_id": string,"created_at": string,"id": string,"message_report_id": string,"reason": string
                  }
                  ComputedFields: never
                  Insert: {
                    "access_scope": string,"admin_id": string,"created_at"?: string,"id"?: string,"message_report_id": string,"reason": string
                  }
                  Update: {
                    "access_scope"?: string,"admin_id"?: string,"created_at"?: string,"id"?: string,"message_report_id"?: string,"reason"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "message_evidence_access_logs_message_report_id_fkey"
      columns: ["message_report_id"]
isOneToOne: false
      referencedRelation: "message_reports"
      referencedColumns: ["id"]
    }
                  ]
                },"message_reactions": {
                  Row: {
                    "created_at": string,"id": string,"message_id": string,"reaction": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"message_id": string,"reaction": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"message_id"?: string,"reaction"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "message_reactions_message_id_fkey"
      columns: ["message_id"]
isOneToOne: false
      referencedRelation: "messages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "message_reactions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"message_reports": {
                  Row: {
                    "assigned_to": string | null,"case_status": string,"created_at": string,"description": string,"evidence_snapshot": NonNullable<Json>,"id": string,"message_id": string,"priority": string,"reason": Database["public"]['Enums']["report_reason_type"],"reporter_id": string,"resolution_reason": string | null,"resolved_at": string | null,"resolved_by": string | null,"status": Database["public"]['Enums']["moderation_status_type"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_to"?: string | null,"case_status"?: string,"created_at"?: string,"description"?: string,"evidence_snapshot"?: NonNullable<Json>,"id"?: string,"message_id": string,"priority"?: string,"reason": Database["public"]['Enums']["report_reason_type"],"reporter_id": string,"resolution_reason"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: Database["public"]['Enums']["moderation_status_type"],"updated_at"?: string
                  }
                  Update: {
                    "assigned_to"?: string | null,"case_status"?: string,"created_at"?: string,"description"?: string,"evidence_snapshot"?: NonNullable<Json>,"id"?: string,"message_id"?: string,"priority"?: string,"reason"?: Database["public"]['Enums']["report_reason_type"],"reporter_id"?: string,"resolution_reason"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: Database["public"]['Enums']["moderation_status_type"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "message_reports_message_id_fkey"
      columns: ["message_id"]
isOneToOne: false
      referencedRelation: "messages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "message_reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"messages": {
                  Row: {
                    "client_nonce": string | null,"content": string,"conversation_id": string,"created_at": string,"deleted_at": string | null,"edited_at": string | null,"id": string,"message_type": string,"reply_to_message_id": string | null,"sender_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "client_nonce"?: string | null,"content": string,"conversation_id": string,"created_at"?: string,"deleted_at"?: string | null,"edited_at"?: string | null,"id"?: string,"message_type"?: string,"reply_to_message_id"?: string | null,"sender_id"?: string | null
                  }
                  Update: {
                    "client_nonce"?: string | null,"content"?: string,"conversation_id"?: string,"created_at"?: string,"deleted_at"?: string | null,"edited_at"?: string | null,"id"?: string,"message_type"?: string,"reply_to_message_id"?: string | null,"sender_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "messages_conversation_id_fkey"
      columns: ["conversation_id"]
isOneToOne: false
      referencedRelation: "conversations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_reply_to_message_id_fkey"
      columns: ["reply_to_message_id"]
isOneToOne: false
      referencedRelation: "messages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"moderation_actions": {
                  Row: {
                    "action_taken": string,"actor_admin_id": string,"created_at": string,"id": string,"message_report_id": string | null,"metadata": NonNullable<Json>,"reason": string,"report_id": string | null,"target_id": string,"target_type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action_taken": string,"actor_admin_id": string,"created_at"?: string,"id"?: string,"message_report_id"?: string | null,"metadata"?: NonNullable<Json>,"reason": string,"report_id"?: string | null,"target_id": string,"target_type": string
                  }
                  Update: {
                    "action_taken"?: string,"actor_admin_id"?: string,"created_at"?: string,"id"?: string,"message_report_id"?: string | null,"metadata"?: NonNullable<Json>,"reason"?: string,"report_id"?: string | null,"target_id"?: string,"target_type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "moderation_actions_message_report_id_fkey"
      columns: ["message_report_id"]
isOneToOne: false
      referencedRelation: "message_reports"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "moderation_actions_report_id_fkey"
      columns: ["report_id"]
isOneToOne: false
      referencedRelation: "reports"
      referencedColumns: ["id"]
    }
                  ]
                },"moderation_appeals": {
                  Row: {
                    "created_at": string,"decision_reason": string | null,"id": string,"original_actor_id": string | null,"original_decision": string,"original_reason": string | null,"report_id": string | null,"restriction_id": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"status": string,"updated_at": string,"user_id": string,"user_justification": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"decision_reason"?: string | null,"id"?: string,"original_actor_id"?: string | null,"original_decision": string,"original_reason"?: string | null,"report_id"?: string | null,"restriction_id"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: string,"updated_at"?: string,"user_id": string,"user_justification": string
                  }
                  Update: {
                    "created_at"?: string,"decision_reason"?: string | null,"id"?: string,"original_actor_id"?: string | null,"original_decision"?: string,"original_reason"?: string | null,"report_id"?: string | null,"restriction_id"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: string,"updated_at"?: string,"user_id"?: string,"user_justification"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "moderation_appeals_report_id_fkey"
      columns: ["report_id"]
isOneToOne: false
      referencedRelation: "reports"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "moderation_appeals_restriction_id_fkey"
      columns: ["restriction_id"]
isOneToOne: false
      referencedRelation: "user_restrictions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "moderation_appeals_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"moderator_notes": {
                  Row: {
                    "appeal_id": string | null,"author_admin_id": string,"created_at": string,"id": string,"message_report_id": string | null,"note": string,"report_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "appeal_id"?: string | null,"author_admin_id": string,"created_at"?: string,"id"?: string,"message_report_id"?: string | null,"note": string,"report_id"?: string | null
                  }
                  Update: {
                    "appeal_id"?: string | null,"author_admin_id"?: string,"created_at"?: string,"id"?: string,"message_report_id"?: string | null,"note"?: string,"report_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "moderator_notes_message_report_id_fkey"
      columns: ["message_report_id"]
isOneToOne: false
      referencedRelation: "message_reports"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "moderator_notes_report_id_fkey"
      columns: ["report_id"]
isOneToOne: false
      referencedRelation: "reports"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "category": string,"created_at": string,"deleted_at": string | null,"description": string,"group_key": string | null,"href": string,"id": string,"is_read": boolean,"related_match_id": string | null,"related_user_id": string | null,"title": string,"type": Database["public"]['Enums']["vybe_notification_type"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: string,"created_at"?: string,"deleted_at"?: string | null,"description": string,"group_key"?: string | null,"href"?: string,"id"?: string,"is_read"?: boolean,"related_match_id"?: string | null,"related_user_id"?: string | null,"title": string,"type": Database["public"]['Enums']["vybe_notification_type"],"user_id": string
                  }
                  Update: {
                    "category"?: string,"created_at"?: string,"deleted_at"?: string | null,"description"?: string,"group_key"?: string | null,"href"?: string,"id"?: string,"is_read"?: boolean,"related_match_id"?: string | null,"related_user_id"?: string | null,"title"?: string,"type"?: Database["public"]['Enums']["vybe_notification_type"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_related_match_id_fkey"
      columns: ["related_match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_related_user_id_fkey"
      columns: ["related_user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"platform_announcements": {
                  Row: {
                    "body": string,"category": string,"created_at": string,"created_by": string,"id": string,"published_at": string | null,"scheduled_for": string | null,"status": string,"target_audience": string,"title": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"category": string,"created_at"?: string,"created_by": string,"id"?: string,"published_at"?: string | null,"scheduled_for"?: string | null,"status"?: string,"target_audience"?: string,"title": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "body"?: string,"category"?: string,"created_at"?: string,"created_by"?: string,"id"?: string,"published_at"?: string | null,"scheduled_for"?: string | null,"status"?: string,"target_audience"?: string,"title"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"platform_settings": {
                  Row: {
                    "category": string,"description": string,"key": string,"updated_at": string,"updated_by": string | null,"value": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "category": string,"description": string,"key": string,"updated_at"?: string,"updated_by"?: string | null,"value": NonNullable<Json>
                  }
                  Update: {
                    "category"?: string,"description"?: string,"key"?: string,"updated_at"?: string,"updated_by"?: string | null,"value"?: NonNullable<Json>
                  }
                  Relationships: [
                    
                  ]
                },"poll_options": {
                  Row: {
                    "id": string,"label": string,"poll_id": string,"position": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"label": string,"poll_id": string,"position"?: number
                  }
                  Update: {
                    "id"?: string,"label"?: string,"poll_id"?: string,"position"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "poll_options_poll_id_fkey"
      columns: ["poll_id"]
isOneToOne: false
      referencedRelation: "polls"
      referencedColumns: ["id"]
    }
                  ]
                },"poll_votes": {
                  Row: {
                    "created_at": string,"id": string,"option_id": string,"poll_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"option_id": string,"poll_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"option_id"?: string,"poll_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "poll_votes_option_id_fkey"
      columns: ["option_id"]
isOneToOne: false
      referencedRelation: "poll_options"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "poll_votes_poll_id_fkey"
      columns: ["poll_id"]
isOneToOne: false
      referencedRelation: "polls"
      referencedColumns: ["id"]
    }
                  ]
                },"polls": {
                  Row: {
                    "allow_multiple": boolean,"circle_post_id": string | null,"closes_at": string | null,"confession_id": string | null,"created_at": string,"id": string,"post_id": string | null,"question": string
                  }
                  ComputedFields: never
                  Insert: {
                    "allow_multiple"?: boolean,"circle_post_id"?: string | null,"closes_at"?: string | null,"confession_id"?: string | null,"created_at"?: string,"id"?: string,"post_id"?: string | null,"question": string
                  }
                  Update: {
                    "allow_multiple"?: boolean,"circle_post_id"?: string | null,"closes_at"?: string | null,"confession_id"?: string | null,"created_at"?: string,"id"?: string,"post_id"?: string | null,"question"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "polls_circle_post_id_fkey"
      columns: ["circle_post_id"]
isOneToOne: true
      referencedRelation: "circle_posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "polls_confession_id_fkey"
      columns: ["confession_id"]
isOneToOne: true
      referencedRelation: "confessions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "polls_post_id_fkey"
      columns: ["post_id"]
isOneToOne: true
      referencedRelation: "posts"
      referencedColumns: ["id"]
    }
                  ]
                },"post_bookmarks": {
                  Row: {
                    "created_at": string,"post_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"post_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"post_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_bookmarks_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    }
                  ]
                },"post_comments": {
                  Row: {
                    "content": string,"created_at": string,"deleted_at": string | null,"id": string,"moderation_status": Database["public"]['Enums']["moderation_status_type"],"parent_comment_id": string | null,"post_id": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "content": string,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"moderation_status"?: Database["public"]['Enums']["moderation_status_type"],"parent_comment_id"?: string | null,"post_id": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "content"?: string,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"moderation_status"?: Database["public"]['Enums']["moderation_status_type"],"parent_comment_id"?: string | null,"post_id"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_comments_parent_comment_id_fkey"
      columns: ["parent_comment_id"]
isOneToOne: false
      referencedRelation: "post_comments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_comments_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_comments_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"post_hashtags": {
                  Row: {
                    "hashtag_id": string,"post_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "hashtag_id": string,"post_id": string
                  }
                  Update: {
                    "hashtag_id"?: string,"post_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_hashtags_hashtag_id_fkey"
      columns: ["hashtag_id"]
isOneToOne: false
      referencedRelation: "hashtags"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_hashtags_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    }
                  ]
                },"post_media": {
                  Row: {
                    "created_at": string,"id": string,"media_type": string,"mime_type": string,"position": number,"post_id": string,"size_bytes": number,"storage_path": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"media_type"?: string,"mime_type"?: string,"position"?: number,"post_id": string,"size_bytes"?: number,"storage_path": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"media_type"?: string,"mime_type"?: string,"position"?: number,"post_id"?: string,"size_bytes"?: number,"storage_path"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_media_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_media_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"post_reactions": {
                  Row: {
                    "created_at": string,"id": string,"post_id": string,"reaction_type": Database["public"]['Enums']["reaction_kind"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"post_id": string,"reaction_type"?: Database["public"]['Enums']["reaction_kind"],"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"post_id"?: string,"reaction_type"?: Database["public"]['Enums']["reaction_kind"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_reactions_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_reactions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"posts": {
                  Row: {
                    "content": string,"created_at": string,"deleted_at": string | null,"id": string,"location_tag": string | null,"moderation_status": Database["public"]['Enums']["moderation_status_type"],"mood": string,"updated_at": string,"user_id": string,"visibility": Database["public"]['Enums']["post_visibility"]
                  }
                  ComputedFields: never
                  Insert: {
                    "content": string,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"location_tag"?: string | null,"moderation_status"?: Database["public"]['Enums']["moderation_status_type"],"mood"?: string,"updated_at"?: string,"user_id": string,"visibility"?: Database["public"]['Enums']["post_visibility"]
                  }
                  Update: {
                    "content"?: string,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"location_tag"?: string | null,"moderation_status"?: Database["public"]['Enums']["moderation_status_type"],"mood"?: string,"updated_at"?: string,"user_id"?: string,"visibility"?: Database["public"]['Enums']["post_visibility"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "posts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"privacy_requests": {
                  Row: {
                    "assigned_to": string | null,"created_at": string,"details": string | null,"id": string,"request_type": string,"requester_id": string,"resolution_notes": string | null,"resolved_at": string | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_to"?: string | null,"created_at"?: string,"details"?: string | null,"id"?: string,"request_type": string,"requester_id": string,"resolution_notes"?: string | null,"resolved_at"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "assigned_to"?: string | null,"created_at"?: string,"details"?: string | null,"id"?: string,"request_type"?: string,"requester_id"?: string,"resolution_notes"?: string | null,"resolved_at"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "privacy_requests_requester_id_fkey"
      columns: ["requester_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"private_profiles": {
                  Row: {
                    "account_status": string,"age_confirmed_18_plus": boolean,"ban_reason": string | null,"banned_at": string | null,"commenting_restricted": boolean,"created_at": string,"date_of_birth": string | null,"dating_restricted": boolean,"force_reauth_after": string | null,"messaging_restricted": boolean,"posting_restricted": boolean,"preferences": NonNullable<Json>,"suspended_until": string | null,"suspension_reason": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "account_status"?: string,"age_confirmed_18_plus"?: boolean,"ban_reason"?: string | null,"banned_at"?: string | null,"commenting_restricted"?: boolean,"created_at"?: string,"date_of_birth"?: string | null,"dating_restricted"?: boolean,"force_reauth_after"?: string | null,"messaging_restricted"?: boolean,"posting_restricted"?: boolean,"preferences"?: NonNullable<Json>,"suspended_until"?: string | null,"suspension_reason"?: string | null,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "account_status"?: string,"age_confirmed_18_plus"?: boolean,"ban_reason"?: string | null,"banned_at"?: string | null,"commenting_restricted"?: boolean,"created_at"?: string,"date_of_birth"?: string | null,"dating_restricted"?: boolean,"force_reauth_after"?: string | null,"messaging_restricted"?: boolean,"posting_restricted"?: boolean,"preferences"?: NonNullable<Json>,"suspended_until"?: string | null,"suspension_reason"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profile_interests": {
                  Row: {
                    "created_at": string,"interest_id": string,"is_custom": boolean,"profile_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"interest_id": string,"is_custom"?: boolean,"profile_id": string
                  }
                  Update: {
                    "created_at"?: string,"interest_id"?: string,"is_custom"?: boolean,"profile_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_interests_interest_id_fkey"
      columns: ["interest_id"]
isOneToOne: false
      referencedRelation: "interests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profile_interests_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profile_media": {
                  Row: {
                    "created_at": string,"display_order": number,"id": string,"media_type": string,"mime_type": string,"object_position": string,"size_bytes": number,"storage_path": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"display_order"?: number,"id"?: string,"media_type": string,"mime_type"?: string,"object_position"?: string,"size_bytes"?: number,"storage_path": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"display_order"?: number,"id"?: string,"media_type"?: string,"mime_type"?: string,"object_position"?: string,"size_bytes"?: number,"storage_path"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_media_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profile_prompts": {
                  Row: {
                    "answer": string,"created_at": string,"display_order": number,"id": string,"prompt": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answer": string,"created_at"?: string,"display_order"?: number,"id"?: string,"prompt": string,"user_id": string
                  }
                  Update: {
                    "answer"?: string,"created_at"?: string,"display_order"?: number,"id"?: string,"prompt"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_prompts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "academic_year": string | null,"adult_eligibility_confirmed_at": string | null,"age": number | null,"avatar_object_position": string,"avatar_path": string | null,"bio": string,"college_name": string | null,"created_at": string,"degree": string | null,"department": string | null,"display_name": string,"favorite_food": string | null,"favorite_movies": string | null,"favorite_music": string | null,"followers_count": number,"following_count": number,"gender": string | null,"graduation_year": string | null,"id": string,"languages": (string)[],"last_active_at": string,"mood": string | null,"onboarding_completed": boolean,"onboarding_step": number,"personality": NonNullable<Json>,"pinned_song": string | null,"posts_count": number,"profile_theme": string,"pronouns": string | null,"relationship_status": string | null,"show_age": boolean,"social_intentions": (string)[],"social_links": NonNullable<Json>,"university_name": string | null,"updated_at": string,"username": string
                  }
                  ComputedFields: never
                  Insert: {
                    "academic_year"?: string | null,"adult_eligibility_confirmed_at"?: string | null,"age"?: number | null,"avatar_object_position"?: string,"avatar_path"?: string | null,"bio"?: string,"college_name"?: string | null,"created_at"?: string,"degree"?: string | null,"department"?: string | null,"display_name": string,"favorite_food"?: string | null,"favorite_movies"?: string | null,"favorite_music"?: string | null,"followers_count"?: number,"following_count"?: number,"gender"?: string | null,"graduation_year"?: string | null,"id": string,"languages"?: (string)[],"last_active_at"?: string,"mood"?: string | null,"onboarding_completed"?: boolean,"onboarding_step"?: number,"personality"?: NonNullable<Json>,"pinned_song"?: string | null,"posts_count"?: number,"profile_theme"?: string,"pronouns"?: string | null,"relationship_status"?: string | null,"show_age"?: boolean,"social_intentions"?: (string)[],"social_links"?: NonNullable<Json>,"university_name"?: string | null,"updated_at"?: string,"username": string
                  }
                  Update: {
                    "academic_year"?: string | null,"adult_eligibility_confirmed_at"?: string | null,"age"?: number | null,"avatar_object_position"?: string,"avatar_path"?: string | null,"bio"?: string,"college_name"?: string | null,"created_at"?: string,"degree"?: string | null,"department"?: string | null,"display_name"?: string,"favorite_food"?: string | null,"favorite_movies"?: string | null,"favorite_music"?: string | null,"followers_count"?: number,"following_count"?: number,"gender"?: string | null,"graduation_year"?: string | null,"id"?: string,"languages"?: (string)[],"last_active_at"?: string,"mood"?: string | null,"onboarding_completed"?: boolean,"onboarding_step"?: number,"personality"?: NonNullable<Json>,"pinned_song"?: string | null,"posts_count"?: number,"profile_theme"?: string,"pronouns"?: string | null,"relationship_status"?: string | null,"show_age"?: boolean,"social_intentions"?: (string)[],"social_links"?: NonNullable<Json>,"university_name"?: string | null,"updated_at"?: string,"username"?: string
                  }
                  Relationships: [
                    
                  ]
                },"reports": {
                  Row: {
                    "assigned_to": string | null,"case_status": string,"created_at": string,"details": string | null,"id": string,"moderation_status": Database["public"]['Enums']["moderation_status_type"],"priority": string,"reason": Database["public"]['Enums']["report_reason_type"],"reported_user_id": string | null,"reporter_user_id": string,"resolution_reason": string | null,"resolved_at": string | null,"resolved_by": string | null,"target_id": string,"target_type": Database["public"]['Enums']["report_target_type"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_to"?: string | null,"case_status"?: string,"created_at"?: string,"details"?: string | null,"id"?: string,"moderation_status"?: Database["public"]['Enums']["moderation_status_type"],"priority"?: string,"reason": Database["public"]['Enums']["report_reason_type"],"reported_user_id"?: string | null,"reporter_user_id": string,"resolution_reason"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"target_id": string,"target_type": Database["public"]['Enums']["report_target_type"],"updated_at"?: string
                  }
                  Update: {
                    "assigned_to"?: string | null,"case_status"?: string,"created_at"?: string,"details"?: string | null,"id"?: string,"moderation_status"?: Database["public"]['Enums']["moderation_status_type"],"priority"?: string,"reason"?: Database["public"]['Enums']["report_reason_type"],"reported_user_id"?: string | null,"reporter_user_id"?: string,"resolution_reason"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"target_id"?: string,"target_type"?: Database["public"]['Enums']["report_target_type"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reports_reported_user_id_fkey"
      columns: ["reported_user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"role_permissions": {
                  Row: {
                    "category": string,"created_at": string,"description": string,"permission_key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category": string,"created_at"?: string,"description": string,"permission_key": string
                  }
                  Update: {
                    "category"?: string,"created_at"?: string,"description"?: string,"permission_key"?: string
                  }
                  Relationships: [
                    
                  ]
                },"secret_likes": {
                  Row: {
                    "created_at": string,"id": string,"receiver_id": string,"revealed_at": string | null,"revealed_match_id": string | null,"sender_id": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"receiver_id": string,"revealed_at"?: string | null,"revealed_match_id"?: string | null,"sender_id": string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"receiver_id"?: string,"revealed_at"?: string | null,"revealed_match_id"?: string | null,"sender_id"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "secret_likes_receiver_id_fkey"
      columns: ["receiver_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "secret_likes_revealed_match_id_fkey"
      columns: ["revealed_match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "secret_likes_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"stories": {
                  Row: {
                    "bg_style": string,"created_at": string,"deleted_at": string | null,"emoji_accent": string | null,"expires_at": string,"font_style": string,"id": string,"story_kind": string,"text_align": string,"text_content": string,"user_id": string,"visibility": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bg_style"?: string,"created_at"?: string,"deleted_at"?: string | null,"emoji_accent"?: string | null,"expires_at"?: string,"font_style"?: string,"id"?: string,"story_kind"?: string,"text_align"?: string,"text_content": string,"user_id": string,"visibility"?: string
                  }
                  Update: {
                    "bg_style"?: string,"created_at"?: string,"deleted_at"?: string | null,"emoji_accent"?: string | null,"expires_at"?: string,"font_style"?: string,"id"?: string,"story_kind"?: string,"text_align"?: string,"text_content"?: string,"user_id"?: string,"visibility"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "stories_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"story_hidden_users": {
                  Row: {
                    "created_at": string,"hidden_user_id": string,"story_owner_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"hidden_user_id": string,"story_owner_id": string
                  }
                  Update: {
                    "created_at"?: string,"hidden_user_id"?: string,"story_owner_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "story_hidden_users_hidden_user_id_fkey"
      columns: ["hidden_user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "story_hidden_users_story_owner_id_fkey"
      columns: ["story_owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"story_reactions": {
                  Row: {
                    "created_at": string,"id": string,"reaction": string,"story_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"reaction": string,"story_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"reaction"?: string,"story_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "story_reactions_story_id_fkey"
      columns: ["story_id"]
isOneToOne: false
      referencedRelation: "stories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "story_reactions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"story_replies": {
                  Row: {
                    "content": string,"created_at": string,"id": string,"sender_id": string,"story_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "content": string,"created_at"?: string,"id"?: string,"sender_id": string,"story_id": string
                  }
                  Update: {
                    "content"?: string,"created_at"?: string,"id"?: string,"sender_id"?: string,"story_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "story_replies_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "story_replies_story_id_fkey"
      columns: ["story_id"]
isOneToOne: false
      referencedRelation: "stories"
      referencedColumns: ["id"]
    }
                  ]
                },"story_views": {
                  Row: {
                    "story_id": string,"viewed_at": string,"viewer_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "story_id": string,"viewed_at"?: string,"viewer_id": string
                  }
                  Update: {
                    "story_id"?: string,"viewed_at"?: string,"viewer_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "story_views_story_id_fkey"
      columns: ["story_id"]
isOneToOne: false
      referencedRelation: "stories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "story_views_viewer_id_fkey"
      columns: ["viewer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_blocks": {
                  Row: {
                    "blocked_id": string,"blocker_id": string,"created_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "blocked_id": string,"blocker_id": string,"created_at"?: string
                  }
                  Update: {
                    "blocked_id"?: string,"blocker_id"?: string,"created_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"user_consents": {
                  Row: {
                    "accepted_at": string,"consent_type": string,"id": string,"policy_version": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string,"consent_type": string,"id"?: string,"policy_version"?: string,"user_id": string
                  }
                  Update: {
                    "accepted_at"?: string,"consent_type"?: string,"id"?: string,"policy_version"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"user_messaging_settings": {
                  Row: {
                    "allow_message_requests": boolean,"read_receipts_enabled": boolean,"show_online_presence": boolean,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "allow_message_requests"?: boolean,"read_receipts_enabled"?: boolean,"show_online_presence"?: boolean,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "allow_message_requests"?: boolean,"read_receipts_enabled"?: boolean,"show_online_presence"?: boolean,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"user_notification_preferences": {
                  Row: {
                    "comments_enabled": boolean,"communities_enabled": boolean,"events_enabled": boolean,"followers_enabled": boolean,"likes_enabled": boolean,"matches_enabled": boolean,"messages_enabled": boolean,"stories_enabled": boolean,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "comments_enabled"?: boolean,"communities_enabled"?: boolean,"events_enabled"?: boolean,"followers_enabled"?: boolean,"likes_enabled"?: boolean,"matches_enabled"?: boolean,"messages_enabled"?: boolean,"stories_enabled"?: boolean,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "comments_enabled"?: boolean,"communities_enabled"?: boolean,"events_enabled"?: boolean,"followers_enabled"?: boolean,"likes_enabled"?: boolean,"matches_enabled"?: boolean,"messages_enabled"?: boolean,"stories_enabled"?: boolean,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_notification_preferences_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_privacy_settings": {
                  Row: {
                    "activity_visibility": boolean,"bio_visibility": Database["public"]['Enums']["visibility_level"],"college_visibility": Database["public"]['Enums']["visibility_level"],"dating_discovery_visible": boolean,"friendship_discovery_visible": boolean,"interests_visibility": Database["public"]['Enums']["visibility_level"],"online_visibility": boolean,"profile_visibility": Database["public"]['Enums']["visibility_level"],"updated_at": string,"user_id": string,"who_can_follow": string,"who_can_see_stories": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_visibility"?: boolean,"bio_visibility"?: Database["public"]['Enums']["visibility_level"],"college_visibility"?: Database["public"]['Enums']["visibility_level"],"dating_discovery_visible"?: boolean,"friendship_discovery_visible"?: boolean,"interests_visibility"?: Database["public"]['Enums']["visibility_level"],"online_visibility"?: boolean,"profile_visibility"?: Database["public"]['Enums']["visibility_level"],"updated_at"?: string,"user_id": string,"who_can_follow"?: string,"who_can_see_stories"?: string
                  }
                  Update: {
                    "activity_visibility"?: boolean,"bio_visibility"?: Database["public"]['Enums']["visibility_level"],"college_visibility"?: Database["public"]['Enums']["visibility_level"],"dating_discovery_visible"?: boolean,"friendship_discovery_visible"?: boolean,"interests_visibility"?: Database["public"]['Enums']["visibility_level"],"online_visibility"?: boolean,"profile_visibility"?: Database["public"]['Enums']["visibility_level"],"updated_at"?: string,"user_id"?: string,"who_can_follow"?: string,"who_can_see_stories"?: string
                  }
                  Relationships: [
                    
                  ]
                },"user_restrictions": {
                  Row: {
                    "action_type": string,"created_at": string,"expires_at": string | null,"id": string,"issued_by": string,"lift_reason": string | null,"lifted_at": string | null,"lifted_by": string | null,"reason": string,"restrictions_applied": NonNullable<Json>,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action_type": string,"created_at"?: string,"expires_at"?: string | null,"id"?: string,"issued_by": string,"lift_reason"?: string | null,"lifted_at"?: string | null,"lifted_by"?: string | null,"reason": string,"restrictions_applied"?: NonNullable<Json>,"user_id": string
                  }
                  Update: {
                    "action_type"?: string,"created_at"?: string,"expires_at"?: string | null,"id"?: string,"issued_by"?: string,"lift_reason"?: string | null,"lifted_at"?: string | null,"lifted_by"?: string | null,"reason"?: string,"restrictions_applied"?: NonNullable<Json>,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_restrictions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_roles": {
                  Row: {
                    "assigned_at": string,"role": Database["public"]['Enums']["user_role"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_at"?: string,"role"?: Database["public"]['Enums']["user_role"],"user_id": string
                  }
                  Update: {
                    "assigned_at"?: string,"role"?: Database["public"]['Enums']["user_role"],"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "add_circle_comment":
{ Args: { "p_circle_post_id": string,"p_content": string,"p_parent_comment_id"?: string }; Returns: Json
                           },
"admin_add_user_note":
{ Args: { "p_note": string,"p_target_id": string }; Returns: Json
                           },
"admin_assign_or_update_role":
{ Args: { "p_extra_permissions"?: (string)[],"p_reason": string,"p_revoked_permissions"?: (string)[],"p_role_key": string,"p_status": string,"p_target_user_id": string }; Returns: Json
                           },
"admin_content_action":
{ Args: { "p_action": string,"p_kind": string,"p_reason": string,"p_target_id": string }; Returns: Json
                           },
"admin_create_invitation":
{ Args: { "p_email": string,"p_reason": string,"p_role_key": string }; Returns: Json
                           },
"admin_get_advanced_analytics":
{ Args: { "p_days"?: number }; Returns: Json
                           },
"admin_get_command_centre":
{ Args: { "p_days"?: number }; Returns: Json
                           },
"admin_get_dating_overview":
{ Args: { "p_search"?: string }; Returns: Json
                           },
"admin_get_my_session":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_get_operations_status":
{ Args: { "p_severity"?: string,"p_status"?: string }; Returns: Json
                           },
"admin_get_user_detail":
{ Args: { "p_target_id": string }; Returns: Json
                           },
"admin_inspect_reported_message_context":
{ Args: { "p_message_report_id": string,"p_reason": string }; Returns: Json
                           },
"admin_investigate_confession_author":
{ Args: { "p_case_id": string,"p_reason": string,"p_target_id": string,"p_target_kind": string }; Returns: Json
                           },
"admin_list_announcements":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_list_appeals":
{ Args: { "p_status"?: string }; Returns: Json
                           },
"admin_list_audit_logs":
{ Args: { "p_action"?: string,"p_limit"?: number,"p_search"?: string }; Returns: Json
                           },
"admin_list_content":
{ Args: { "p_kind": string,"p_limit"?: number,"p_search"?: string }; Returns: Json
                           },
"admin_list_message_reports":
{ Args: { "p_status"?: string }; Returns: Json
                           },
"admin_list_privacy_requests":
{ Args: { "p_status"?: string }; Returns: Json
                           },
"admin_list_rbac_overview":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_list_reports_queue":
{ Args: { "p_limit"?: number,"p_priority"?: string,"p_status"?: string,"p_target_type"?: string }; Returns: Json
                           },
"admin_list_settings_and_flags":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_list_users":
{ Args: { "p_filter"?: string,"p_limit"?: number,"p_offset"?: number,"p_search"?: string }; Returns: Json
                           },
"admin_manage_circle":
{ Args: { "p_action": string,"p_circle_id": string,"p_reason": string }; Returns: Json
                           },
"admin_moderate_message_report":
{ Args: { "p_action": string,"p_reason": string,"p_report_id": string }; Returns: Json
                           },
"admin_moderate_report":
{ Args: { "p_action": string,"p_assign_to"?: string,"p_note"?: string,"p_priority"?: string,"p_reason": string,"p_report_id": string }; Returns: Json
                           },
"admin_resolve_appeal":
{ Args: { "p_appeal_id": string,"p_decision": string,"p_reason": string }; Returns: Json
                           },
"admin_resolve_error_event":
{ Args: { "p_error_id": string,"p_status": string }; Returns: Json
                           },
"admin_resolve_privacy_request":
{ Args: { "p_notes": string,"p_request_id": string,"p_status": string }; Returns: Json
                           },
"admin_run_expired_maintenance":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_save_or_publish_announcement":
{ Args: { "p_body"?: string,"p_category"?: string,"p_id"?: string,"p_status"?: string,"p_target_audience"?: string,"p_title"?: string }; Returns: Json
                           },
"admin_toggle_feature_flag":
{ Args: { "p_flag_key": string,"p_is_enabled": boolean,"p_reason": string }; Returns: Json
                           },
"admin_update_setting":
{ Args: { "p_key": string,"p_reason": string,"p_value": Json }; Returns: Json
                           },
"admin_user_action":
{ Args: { "p_action": string,"p_reason": string,"p_restrictions"?: Json,"p_suspend_days"?: number,"p_target_id": string }; Returns: Json
                           },
"can_access_realtime_topic":
{ Args: { "p_topic": string,"p_uid": string }; Returns: boolean
                           },
"can_read_storage_object":
{ Args: { "bucket": string,"obj_name": string,"viewer_uid": string }; Returns: boolean
                           },
"can_view_circle":
{ Args: { "p_circle_id": string,"p_user_id": string }; Returns: boolean
                           },
"can_view_event":
{ Args: { "p_event_id": string,"p_viewer_id": string }; Returns: boolean
                           },
"can_view_full_social_content":
{ Args: { "p_target_id": string,"p_viewer_id": string }; Returns: boolean
                           },
"can_view_profile":
{ Args: { "target_user_id": string,"viewer_user_id": string }; Returns: boolean
                           },
"can_view_story":
{ Args: { "p_story_id": string,"p_viewer_id": string }; Returns: boolean
                           },
"cancel_event":
{ Args: { "p_event_id": string }; Returns: Json
                           },
"cast_poll_vote":
{ Args: { "p_option_id": string,"p_poll_id": string }; Returns: {
              "label": string,"option_id": string,"viewer_voted": boolean,"vote_count": number
            }[]
                           },
"cleanup_expired_stories":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"create_anonymous_confession":
{ Args: { "p_campus_zone"?: string,"p_category": string,"p_content": string,"p_media_path"?: string,"p_poll_options"?: (string)[],"p_poll_question"?: string }; Returns: {
              "anonymous_display_name": string,"campus_zone": string,"category": string,"content": string,"created_at": string,"id": string,"media_path": string,"moderation_status": Database["public"]['Enums']["moderation_status_type"],"status": string
            }[]
                           },
"create_anonymous_confession_comment":
{ Args: { "p_confession_id": string,"p_content": string,"p_parent_comment_id"?: string }; Returns: {
              "anonymous_display_name": string,"confession_id": string,"content": string,"created_at": string,"id": string,"parent_comment_id": string
            }[]
                           },
"create_circle":
{ Args: { "p_category": string,"p_description": string,"p_name": string,"p_rules"?: string,"p_theme_style"?: string,"p_visibility"?: string }; Returns: Json
                           },
"create_circle_post":
{ Args: { "p_circle_id": string,"p_content": string,"p_poll_allow_multiple"?: boolean,"p_poll_options"?: (string)[],"p_poll_question"?: string }; Returns: Json
                           },
"create_event":
{ Args: { "p_category": string,"p_circle_id"?: string,"p_description": string,"p_end_time"?: string,"p_event_date": string,"p_general_venue": string,"p_participant_limit"?: number,"p_start_time": string,"p_title": string,"p_visibility"?: string }; Returns: Json
                           },
"create_or_get_match_conversation":
{ Args: { "p_match_id": string }; Returns: Json
                           },
"create_text_story":
{ Args: { "p_bg_style"?: string,"p_emoji_accent"?: string,"p_expires_hours"?: number,"p_font_style"?: string,"p_story_kind"?: string,"p_text_align"?: string,"p_text_content": string,"p_visibility"?: string }; Returns: Json
                           },
"delete_chat_message":
{ Args: { "p_message_id": string }; Returns: Json
                           },
"delete_circle_post":
{ Args: { "p_circle_post_id": string }; Returns: Json
                           },
"delete_notification":
{ Args: { "p_notification_id": string }; Returns: Json
                           },
"delete_story":
{ Args: { "p_story_id": string }; Returns: Json
                           },
"edit_chat_message":
{ Args: { "p_content": string,"p_message_id": string }; Returns: Json
                           },
"follow_user":
{ Args: { "p_target_id": string }; Returns: Json
                           },
"generate_anonymous_alias":
{ Args: { "seed_input"?: string }; Returns: string
                           },
"get_active_stories_tray":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"get_admin_permissions":
{ Args: { "p_uid": string }; Returns: (string)[]
                           },
"get_admin_role":
{ Args: { "p_uid": string }; Returns: string
                           },
"get_blind_match_overview":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"get_circle_detail":
{ Args: { "p_circle_id": string }; Returns: Json
                           },
"get_compliments_inbox":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"get_confession_feed":
{ Args: { "p_category"?: string,"p_cursor_created_at"?: string,"p_limit"?: number,"p_sort"?: string }; Returns: {
              "anonymous_display_name": string,"campus_zone": string,"category": string,"comments_count": number,"content": string,"created_at": string,"id": string,"media_path": string,"reactions_count": number,"viewer_bookmarked": boolean,"viewer_reaction": Database["public"]['Enums']["reaction_kind"]
            }[]
                           },
"get_conversation_thread":
{ Args: { "p_conversation_id": string,"p_cursor_created_at"?: string,"p_limit"?: number,"p_search"?: string }; Returns: Json
                           },
"get_daily_crush_batch":
{ Args: { "p_limit"?: number }; Returns: Json
                           },
"get_dating_discovery_feed":
{ Args: { "p_cursor_id"?: string,"p_cursor_score"?: number,"p_limit"?: number,"p_weights"?: Json }; Returns: Json
                           },
"get_dating_profile_by_username":
{ Args: { "p_username": string }; Returns: Json
                           },
"get_event_attendees":
{ Args: { "p_event_id": string }; Returns: Json
                           },
"get_follow_relationship":
{ Args: { "p_target_id": string }; Returns: Json
                           },
"get_follow_requests_overview":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"get_follow_suggestions":
{ Args: { "p_limit"?: number }; Returns: Json
                           },
"get_message_requests_overview":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"get_my_matches":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"get_my_sent_swipes":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"get_my_submitted_reports":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"get_notifications_centre":
{ Args: { "p_category"?: string,"p_limit"?: number,"p_unread_only"?: boolean }; Returns: Json
                           },
"get_personal_activity":
{ Args: { "p_filter"?: string,"p_limit"?: number }; Returns: Json
                           },
"get_polls_for_targets":
{ Args: { "p_confession_ids"?: (string)[],"p_post_ids"?: (string)[] }; Returns: {
              "confession_id": string,"label": string,"opt_position": number,"option_id": string,"poll_id": string,"post_id": string,"question": string,"viewer_voted": boolean,"vote_count": number
            }[]
                           },
"get_secret_admirer_summary":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"get_social_feed":
{ Args: { "p_cursor"?: string,"p_limit"?: number,"p_search"?: string,"p_tab"?: string }; Returns: Json
                           },
"get_story_viewers":
{ Args: { "p_story_id": string }; Returns: Json
                           },
"get_trending_post_ids":
{ Args: { "p_days"?: number,"p_limit"?: number }; Returns: {
              "engagement_score": number,"post_id": string
            }[]
                           },
"global_explore_search":
{ Args: { "p_category"?: string,"p_limit"?: number,"p_query"?: string }; Returns: Json
                           },
"has_admin_permission":
{ Args: { "p_permission": string,"p_uid": string }; Returns: boolean
                           },
"internal_append_audit_log":
{ Args: { "p_action": string,"p_actor_admin_id": string,"p_after_state"?: Json,"p_before_state"?: Json,"p_metadata"?: Json,"p_reason": string,"p_target_id": string,"p_target_type": string }; Returns: string
                           },
"internal_create_notification":
{ Args: { "p_category": string,"p_description": string,"p_group_key"?: string,"p_href": string,"p_recipient_id": string,"p_related_match_id"?: string,"p_related_user_id"?: string,"p_title": string,"p_type": Database["public"]['Enums']["vybe_notification_type"] }; Returns: string
                           },
"internal_project_dating_candidate":
{ Args: { "p_candidate_id": string,"p_is_connection"?: boolean,"p_viewer_id": string,"p_weights"?: Json }; Returns: Json
                           },
"internal_upsert_mutual_match":
{ Args: { "p_activity_type": string,"p_actor_id": string,"p_source": Database["public"]['Enums']["match_source_type"],"p_user_a": string,"p_user_b": string }; Returns: string
                           },
"is_adult_18_plus":
{ Args: { "uid": string }; Returns: boolean
                           },
"is_blocked_between":
{ Args: { "a": string,"b": string }; Returns: boolean
                           },
"is_circle_active_member":
{ Args: { "p_circle_id": string,"p_user_id": string }; Returns: boolean
                           },
"is_circle_moderator":
{ Args: { "p_circle_id": string,"p_user_id": string }; Returns: boolean
                           },
"is_close_friend":
{ Args: { "p_friend_id": string,"p_owner_id": string }; Returns: boolean
                           },
"is_conversation_participant":
{ Args: { "p_conversation_id": string,"p_user_id": string }; Returns: boolean
                           },
"is_dating_eligible":
{ Args: { "uid": string }; Returns: boolean
                           },
"is_following":
{ Args: { "p_follower_id": string,"p_following_id": string }; Returns: boolean
                           },
"is_matched_between":
{ Args: { "a": string,"b": string }; Returns: boolean
                           },
"is_moderator":
{ Args: { "uid": string }; Returns: boolean
                           },
"is_notification_type_enabled":
{ Args: { "p_type": Database["public"]['Enums']["vybe_notification_type"],"p_user_id": string }; Returns: boolean
                           },
"is_username_available":
{ Args: { "candidate_username": string }; Returns: boolean
                           },
"join_or_leave_circle":
{ Args: { "p_action": string,"p_circle_id": string }; Returns: Json
                           },
"list_circles":
{ Args: { "p_category"?: string,"p_search"?: string }; Returns: Json
                           },
"list_close_friends":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"list_events":
{ Args: { "p_category"?: string,"p_search"?: string,"p_upcoming_only"?: boolean }; Returns: Json
                           },
"list_follow_connections":
{ Args: { "p_kind"?: string,"p_limit"?: number,"p_search"?: string,"p_user_id": string }; Returns: Json
                           },
"list_my_conversations":
{ Args: { "p_filter"?: string,"p_search"?: string }; Returns: Json
                           },
"list_story_hidden_users":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"manage_circle_member":
{ Args: { "p_action": string,"p_circle_id": string,"p_member_id": string }; Returns: Json
                           },
"manage_close_friend":
{ Args: { "p_action": string,"p_friend_id": string }; Returns: Json
                           },
"manage_story_hidden_user":
{ Args: { "p_hide": boolean,"p_target_id": string }; Returns: Json
                           },
"mark_all_notifications_read":
{ Args: { "p_category"?: string }; Returns: Json
                           },
"mark_conversation_read":
{ Args: { "p_conversation_id": string,"p_message_id"?: string }; Returns: Json
                           },
"mark_notification_read":
{ Args: { "p_notification_id": string }; Returns: Json
                           },
"mark_story_viewed":
{ Args: { "p_story_id": string }; Returns: Json
                           },
"ping_online_presence":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"react_to_story":
{ Args: { "p_reaction": string,"p_story_id": string }; Returns: Json
                           },
"record_dating_swipe":
{ Args: { "p_action": Database["public"]['Enums']["swipe_action_type"],"p_target_id": string }; Returns: Json
                           },
"record_discovery_streak":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"remove_follower":
{ Args: { "p_follower_id": string }; Returns: Json
                           },
"remove_secret_like":
{ Args: { "p_target_id": string }; Returns: Json
                           },
"reply_to_story":
{ Args: { "p_content": string,"p_story_id": string }; Returns: Json
                           },
"report_chat_message":
{ Args: { "p_description"?: string,"p_message_id": string,"p_reason": Database["public"]['Enums']["report_reason_type"] }; Returns: Json
                           },
"require_admin_permission":
{ Args: { "p_permission": string }; Returns: string
                           },
"resolve_login_email":
{ Args: { "p_username": string }; Returns: string
                           },
"respond_blind_match_reveal":
{ Args: { "p_consent": boolean,"p_session_id": string }; Returns: Json
                           },
"respond_follow_request":
{ Args: { "p_decision": string,"p_request_id": string }; Returns: Json
                           },
"respond_to_compliment":
{ Args: { "p_compliment_id": string,"p_decision": string }; Returns: Json
                           },
"respond_to_message_request":
{ Args: { "p_decision": string,"p_request_id": string }; Returns: Json
                           },
"rsvp_event":
{ Args: { "p_event_id": string,"p_status": string }; Returns: Json
                           },
"satisfies_mutual_dating_preferences":
{ Args: { "candidate_id": string,"viewer_id": string }; Returns: boolean
                           },
"send_chat_message":
{ Args: { "p_client_nonce"?: string,"p_content": string,"p_conversation_id": string,"p_message_type"?: string,"p_reply_to_message_id"?: string }; Returns: Json
                           },
"send_first_move_compliment":
{ Args: { "p_context_source"?: string,"p_message": string,"p_receiver_id": string }; Returns: Json
                           },
"send_message_request":
{ Args: { "p_initial_message": string,"p_receiver_id": string }; Returns: Json
                           },
"send_secret_like":
{ Args: { "p_target_id": string }; Returns: Json
                           },
"start_or_answer_blind_match":
{ Args: { "p_answer"?: string,"p_prompt_question"?: string,"p_session_id"?: string }; Returns: Json
                           },
"submit_moderation_appeal":
{ Args: { "p_justification": string,"p_restriction_id": string }; Returns: Json
                           },
"submit_privacy_request":
{ Args: { "p_details": string,"p_request_type": string }; Returns: Json
                           },
"sync_dating_preferences":
{ Args: { "p_confirm_18_plus"?: boolean,"p_dating_enabled": boolean,"p_discovery_mode"?: Database["public"]['Enums']["discovery_mode_type"],"p_double_date_ready"?: boolean,"p_friendship_enabled"?: boolean,"p_is_paused"?: boolean,"p_maximum_age"?: number,"p_minimum_age"?: number,"p_preferred_colleges"?: (string)[],"p_preferred_graduation_years"?: (string)[],"p_preferred_interests"?: (string)[],"p_preferred_languages"?: (string)[],"p_prioritize_shared_interests"?: boolean,"p_relationship_intentions"?: (string)[] }; Returns: Json
                           },
"sync_messaging_settings":
{ Args: { "p_allow_message_requests": boolean,"p_read_receipts_enabled": boolean,"p_show_online_presence": boolean }; Returns: Json
                           },
"sync_notification_preferences":
{ Args: { "p_patch": Json }; Returns: Json
                           },
"toggle_circle_post_reaction":
{ Args: { "p_circle_post_id": string,"p_reaction"?: Database["public"]['Enums']["reaction_kind"] }; Returns: Json
                           },
"toggle_message_reaction":
{ Args: { "p_message_id": string,"p_reaction": string }; Returns: Json
                           },
"undo_last_dating_swipe":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"unfollow_user":
{ Args: { "p_target_id": string }; Returns: Json
                           },
"unmatch_user":
{ Args: { "p_match_id": string }; Returns: Json
                           },
"update_conversation_member_state":
{ Args: { "p_conversation_id": string,"p_is_archived"?: boolean,"p_is_muted"?: boolean,"p_soft_delete"?: boolean }; Returns: Json
                           },
"update_event":
{ Args: { "p_event_id": string,"p_patch": Json }; Returns: Json
                           }
          }
          Enums: {
            "compliment_status_type": "pending"|"accepted"|"dismissed","discovery_mode_type": "dating"|"friendship"|"both","match_source_type": "swipe"|"super_like"|"secret_crush"|"blind_match"|"compliment","match_status_type": "active"|"unmatched","moderation_status_type": "active"|"flagged"|"under_review"|"removed","post_visibility": "public"|"connections"|"private","reaction_kind": "like"|"love"|"spark"|"laugh"|"hug","report_reason_type": "harassment"|"bullying"|"spam"|"inappropriate"|"privacy_violation"|"threats"|"other"|"doxxing"|"fake_account"|"impersonation"|"non_consensual","report_target_type": "post"|"comment"|"confession"|"confession_comment"|"profile"|"story"|"circle"|"circle_post"|"circle_comment"|"event","swipe_action_type": "like"|"pass"|"super_like","user_role": "student"|"moderator","visibility_level": "everyone"|"connections"|"hidden","vybe_notification_type": "mutual_match"|"compliment_received"|"secret_reveal"|"match_unmatched"|"blind_reveal"|"like"|"confession"|"event"|"community"|"new_follower"|"follow_request"|"follow_accepted"|"post_comment"|"comment_reply"|"post_mention"|"story_reaction"|"story_reply"|"new_message"|"message_request"|"message_request_accepted"|"circle_invite"|"announcement"|"moderation_notice"|"appeal_update"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "compliment_status_type": ["pending", "accepted", "dismissed"],"discovery_mode_type": ["dating", "friendship", "both"],"match_source_type": ["swipe", "super_like", "secret_crush", "blind_match", "compliment"],"match_status_type": ["active", "unmatched"],"moderation_status_type": ["active", "flagged", "under_review", "removed"],"post_visibility": ["public", "connections", "private"],"reaction_kind": ["like", "love", "spark", "laugh", "hug"],"report_reason_type": ["harassment", "bullying", "spam", "inappropriate", "privacy_violation", "threats", "other", "doxxing", "fake_account", "impersonation", "non_consensual"],"report_target_type": ["post", "comment", "confession", "confession_comment", "profile", "story", "circle", "circle_post", "circle_comment", "event"],"swipe_action_type": ["like", "pass", "super_like"],"user_role": ["student", "moderator"],"visibility_level": ["everyone", "connections", "hidden"],"vybe_notification_type": ["mutual_match", "compliment_received", "secret_reveal", "match_unmatched", "blind_reveal", "like", "confession", "event", "community", "new_follower", "follow_request", "follow_accepted", "post_comment", "comment_reply", "post_mention", "story_reaction", "story_reply", "new_message", "message_request", "message_request_accepted", "circle_invite", "announcement", "moderation_notice", "appeal_update"]
          }
        }
} as const
