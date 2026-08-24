'use client'

import { Footer } from '../../components'
import { LyaFloatingBar } from '../../components/LyaFloatingBar/LyaFloatingBar'
import { Navbar } from '../../components/Navbar'
import { FeaturedCarousel } from './components/FeaturedCarousel/FeaturedCarousel'
import { HeroSection } from './components/HeroSection/HeroSection'
import { HomeBanner } from './components/HomeBanner/HomeBanner'
import { PopularLinks } from './components/PopularLinks/PopularLinks'
import { PopularSearches } from './components/PopularSearches/PopularSearches'
import { PropertyListingFeatured } from './components/PropertyListingFeatured/PropertyListingFeatured'
import { PropertyListingSection } from './components/PropertyListingSection/PropertyListingSection'
import { Testimonials } from './components/Testimonials/Testimonials'

export const HomePage = () => {
  return (
    <div className="min-h-screen bg-white">
      {/* Navbar with glass effect overlaying hero image */}
      <Navbar />
      <HeroSection />

      {/* Content sections */}
      <FeaturedCarousel />
      {/* Banner cadastrado no painel — logo depois dos destaques. Some sozinho
          quando não há nada cadastrado. */}
      <HomeBanner />
      <PropertyListingSection />
      <PropertyListingFeatured />
      <Testimonials />
      <PopularLinks />
      <PopularSearches />
      <Footer />

      {/* Lya floating bar */}
      <LyaFloatingBar />
    </div>
  )
}
