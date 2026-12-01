import { notFound } from "next/navigation"
import { OnboardingForm } from "@/components/OnboardingForm"
import { isPlatformStorefront } from "@/lib/platform"

export default function SellPage() {
  if (!isPlatformStorefront) {
    notFound()
  }
  return <OnboardingForm />
}
