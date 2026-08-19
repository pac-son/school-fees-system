import { redirect } from "next/navigation";

export default function HomePage() {
  // Automatically redirect anyone who visits localhost:3000 straight to the dashboard
  redirect("/dashboard");
}