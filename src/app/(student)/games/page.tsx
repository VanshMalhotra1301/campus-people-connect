import { redirect } from "next/navigation";
import { SITE_CONFIG } from "@/config/site";

export default function GamesRedirectPage() {
  redirect(SITE_CONFIG.routes.explore);
}
