import {z} from "zod";
import {safeUrl,validateSlug} from "@/lib/utilities/logic";
const url=z.string().max(500).refine(safeUrl,"Enter a valid http(s) URL");
export const authSchema=z.object({email:z.string().email("Enter a valid email"),password:z.string().min(8,"Password must be at least 8 characters")});
export const profileSchema=z.object({name:z.string().min(2,"Name is too short").max(80),title:z.string().max(100),intro:z.string().max(240),about:z.string().max(3000),email:z.string().email().or(z.literal("")),location:z.string().max(80)});
export const projectSchema=z.object({title:z.string().min(2,"Project title is too short").max(100),description:z.string().max(1000),url,repo:url});
export const slugSchema=z.string().refine(s=>validateSlug(s).ok,s=>({message:validateSlug(s).error||"Invalid slug"}));
export const upgradeSchema=z.object({note:z.string().max(500).optional(),method:z.enum(["bank","easypaisa","jazzcash","other"])});
