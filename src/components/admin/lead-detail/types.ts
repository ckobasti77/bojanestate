import type { FunctionReturnType } from "convex/server";
import type { api } from "@convex/_generated/api";

export type AdminOption = FunctionReturnType<typeof api.admins.listActive>[number];
export type NoteRow = FunctionReturnType<typeof api.notes.forLead>[number];
export type ActivityRow = FunctionReturnType<typeof api.activities.forLead>[number];
