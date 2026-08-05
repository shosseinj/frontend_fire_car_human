import { redirect } from "next/navigation";

export default function SimpleVideoWallPage() {
  redirect("/?tab=video-wall&mode=normal");
}
