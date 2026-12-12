import raw from "@/config/invitation.json";
import type { Config } from "./types";

/** Seluruh isi undangan. Edit lewat /admin, atau langsung di src/config/invitation.json. */
export const config = raw as Config;
