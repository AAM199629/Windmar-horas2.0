import { redirect } from "next/navigation";

// Root → redirect to dashboard (auth middleware will catch unauthenticated users)
export default function RootPage() {
  redirect("/dashboard");
}
