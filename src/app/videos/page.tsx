import { redirect } from "next/navigation";

export default function VideosPage() {
  redirect("/?tab=video-wall&mode=ai");
}
