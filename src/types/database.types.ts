export type Json =
    | string
    | number
    | boolean
    | null
    | { [key: string]: Json | undefined }
    | Json[]

export type GlobalRole = 'global_admin' | 'privileged_user' | 'basic_member'
export type TaskStatus = 'todo' | 'in_progress' | 'pending_review' | 'done'
export type TaskPriority = 'low' | 'medium' | 'high'
export type BudgetStatus = 'pending' | 'approved' | 'rejected'

export interface Database {
    public: {
        Tables: {
            profiles: {
                Row: {
                    id: string
                    username: string
                    avatar_url: string | null
                    global_role: GlobalRole
                    last_active_at: string
                    created_at: string
                }
                Insert: {
                    id: string
                    username: string
                    avatar_url?: string | null
                    global_role?: GlobalRole
                    last_active_at?: string
                    created_at?: string
                }
                Update: {
                    id?: string
                    username?: string
                    avatar_url?: string | null
                    global_role?: GlobalRole
                    last_active_at?: string
                    created_at?: string
                }
                Relationships: []
            }
            groups: {
                Row: {
                    id: string
                    name: string
                    description: string | null
                    created_by: string
                    created_at: string
                }
                Insert: {
                    id?: string
                    name: string
                    description?: string | null
                    created_by: string
                    created_at?: string
                }
                Update: {
                    id?: string
                    name?: string
                    description?: string | null
                    created_by?: string
                    created_at?: string
                }
                Relationships: [
                    {
                        foreignKeyName: "groups_created_by_fkey"
                        columns: ["created_by"]
                        isOneToOne: false
                        referencedRelation: "profiles"
                        referencedColumns: ["id"]
                    }
                ]
            }
            group_members: {
                Row: {
                    id: string
                    user_id: string
                    group_id: string
                    custom_assignment: string | null
                    joined_at: string
                }
                Insert: {
                    id?: string
                    user_id: string
                    group_id: string
                    custom_assignment?: string | null
                    joined_at?: string
                }
                Update: {
                    id?: string
                    user_id?: string
                    group_id?: string
                    custom_assignment?: string | null
                    joined_at?: string
                }
                Relationships: [
                    {
                        foreignKeyName: "group_members_user_id_fkey"
                        columns: ["user_id"]
                        isOneToOne: false
                        referencedRelation: "profiles"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "group_members_group_id_fkey"
                        columns: ["group_id"]
                        isOneToOne: false
                        referencedRelation: "groups"
                        referencedColumns: ["id"]
                    }
                ]
            }
            messages: {
                Row: {
                    id: string
                    group_id: string
                    user_id: string
                    content: string
                    is_pinned: boolean
                    created_at: string
                }
                Insert: {
                    id?: string
                    group_id: string
                    user_id: string
                    content: string
                    is_pinned?: boolean
                    created_at?: string
                }
                Update: {
                    id?: string
                    group_id?: string
                    user_id?: string
                    content?: string
                    is_pinned?: boolean
                    created_at?: string
                }
                Relationships: [
                    {
                        foreignKeyName: "messages_group_id_fkey"
                        columns: ["group_id"]
                        isOneToOne: false
                        referencedRelation: "groups"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "messages_user_id_fkey"
                        columns: ["user_id"]
                        isOneToOne: false
                        referencedRelation: "profiles"
                        referencedColumns: ["id"]
                    }
                ]
            }
            tasks: {
                Row: {
                    id: string
                    group_id: string
                    title: string
                    description: string | null
                    assigned_to: string | null
                    status: TaskStatus
                    priority: TaskPriority
                    due_date: string | null
                    created_by: string
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    id?: string
                    group_id: string
                    title: string
                    description?: string | null
                    assigned_to?: string | null
                    status?: TaskStatus
                    priority?: TaskPriority
                    due_date?: string | null
                    created_by: string
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    id?: string
                    group_id?: string
                    title?: string
                    description?: string | null
                    assigned_to?: string | null
                    status?: TaskStatus
                    priority?: TaskPriority
                    due_date?: string | null
                    created_by?: string
                    created_at?: string
                    updated_at?: string
                }
                Relationships: [
                    {
                        foreignKeyName: "tasks_group_id_fkey"
                        columns: ["group_id"]
                        isOneToOne: false
                        referencedRelation: "groups"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "tasks_assigned_to_fkey"
                        columns: ["assigned_to"]
                        isOneToOne: false
                        referencedRelation: "profiles"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "tasks_created_by_fkey"
                        columns: ["created_by"]
                        isOneToOne: false
                        referencedRelation: "profiles"
                        referencedColumns: ["id"]
                    }
                ]
            }
            budgets: {
                Row: {
                    id: string
                    group_id: string
                    item_name: string
                    description: string | null
                    price: number
                    status: BudgetStatus
                    external_link: string | null
                    created_by: string
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    id?: string
                    group_id: string
                    item_name: string
                    description?: string | null
                    price: number
                    status?: BudgetStatus
                    external_link?: string | null
                    created_by: string
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    id?: string
                    group_id?: string
                    item_name?: string
                    description?: string | null
                    price?: number
                    status?: BudgetStatus
                    external_link?: string | null
                    created_by?: string
                    created_at?: string
                    updated_at?: string
                }
                Relationships: [
                    {
                        foreignKeyName: "budgets_group_id_fkey"
                        columns: ["group_id"]
                        isOneToOne: false
                        referencedRelation: "groups"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "budgets_created_by_fkey"
                        columns: ["created_by"]
                        isOneToOne: false
                        referencedRelation: "profiles"
                        referencedColumns: ["id"]
                    }
                ]
            }
            code_snippets: {
                Row: {
                    id: string
                    group_id: string
                    title: string
                    language: string
                    code_content: string
                    created_by: string
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    id?: string
                    group_id: string
                    title: string
                    language: string
                    code_content: string
                    created_by: string
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    id?: string
                    group_id?: string
                    title?: string
                    language?: string
                    code_content?: string
                    created_by?: string
                    created_at?: string
                    updated_at?: string
                }
                Relationships: [
                    {
                        foreignKeyName: "code_snippets_group_id_fkey"
                        columns: ["group_id"]
                        isOneToOne: false
                        referencedRelation: "groups"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "code_snippets_created_by_fkey"
                        columns: ["created_by"]
                        isOneToOne: false
                        referencedRelation: "profiles"
                        referencedColumns: ["id"]
                    }
                ]
            }
            notifications: {
                Row: {
                    id: string
                    user_id: string
                    content: string
                    link: string | null
                    is_read: boolean
                    created_at: string
                }
                Insert: {
                    id?: string
                    user_id: string
                    content: string
                    link?: string | null
                    is_read?: boolean
                    created_at?: string
                }
                Update: {
                    id?: string
                    user_id?: string
                    content?: string
                    link?: string | null
                    is_read?: boolean
                    created_at?: string
                }
                Relationships: [
                    {
                        foreignKeyName: "notifications_user_id_fkey"
                        columns: ["user_id"]
                        isOneToOne: false
                        referencedRelation: "profiles"
                        referencedColumns: ["id"]
                    }
                ]
            }
            system_settings: {
                Row: {
                    id: number
                    signup_enabled: boolean
                    maintenance_mode: boolean
                    updated_at: string
                    updated_by: string | null
                }
                Insert: {
                    id?: number
                    signup_enabled?: boolean
                    maintenance_mode?: boolean
                    updated_at?: string
                    updated_by?: string | null
                }
                Update: {
                    id?: number
                    signup_enabled?: boolean
                    maintenance_mode?: boolean
                    updated_at?: string
                    updated_by?: string | null
                }
                Relationships: [
                    {
                        foreignKeyName: "system_settings_updated_by_fkey"
                        columns: ["updated_by"]
                        isOneToOne: false
                        referencedRelation: "profiles"
                        referencedColumns: ["id"]
                    }
                ]
            }
        }
        Views: {
            [_ in never]: never
        }
        Functions: {
            [_ in never]: never
        }
        Enums: {
            global_role: GlobalRole
            task_status: TaskStatus
            task_priority: TaskPriority
            budget_status: BudgetStatus
        }
        CompositeTypes: {
            [_ in never]: never
        }
    }
}
