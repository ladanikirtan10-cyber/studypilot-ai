import { lazy, Suspense, useEffect } from 'react'
import { useLocation } from 'react-router'
import { Faq, FinalCta, Footer, Pricing, Testimonials } from '@/components/landing/Closing'
import { Features } from '@/components/landing/Features'
import { GraphPreview } from '@/components/landing/GraphPreview'
import { Hero } from '@/components/landing/Hero'
import { HowItWorks } from '@/components/landing/HowItWorks'
import { LandingNav } from '@/components/landing/LandingNav'
import { NotesAndCards } from '@/components/landing/NotesAndCards'
import { TutorDemo } from '@/components/landing/TutorDemo'

// Charts are below the fold, so they load after the first paint.
const AnalyticsPreview = lazy(() => import('@/components/landing/AnalyticsPreview').then((m) => ({ default: m.AnalyticsPreview })))

export default function Landing() {
  const { hash } = useLocation()
  useEffect(() => {
    document.title = 'StudyPilot AI | Your personal 3D AI study copilot'
  }, [])
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [hash])
  return (
    <>
      <LandingNav />
      <main id="main" className="overflow-x-clip">
        <Hero />
        <Features />
        <HowItWorks />
        <GraphPreview />
        <TutorDemo />
        <NotesAndCards />
        <Suspense fallback={<div id="analytics" className="min-h-[820px]" />}>
          <AnalyticsPreview />
        </Suspense>
        <Testimonials />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </>
  )
}
