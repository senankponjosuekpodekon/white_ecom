import { notFound } from "next/navigation"
import { OnboardingForm } from "@/components/OnboardingForm"
import { isPlatformStorefront } from "@/lib/platform"

export default async function SellPage() {
  if (!(await isPlatformStorefront())) {
    notFound()
  }
  return <OnboardingForm />
}
