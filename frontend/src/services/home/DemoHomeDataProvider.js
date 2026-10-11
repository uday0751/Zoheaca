/**
 * DemoHomeDataProvider.js
 *
 * Concrete implementation of the Home Data Provider contract that supplies
 * curated demo data for client demonstrations and offline UI evaluation.
 */

import {
  HERO_STATS,
  HERO_TRUST_METRICS,
  LOCATIONS,
  TAB_PLACEHOLDERS,
  TRENDING_SEARCH_CHIPS,
  SEARCH_SUGGESTIONS,
  SPECIALIST_DISCIPLINES,
  ABOUT_STATS,
  HOW_WORKS_STEPS,
  ECOSYSTEM_DOCTORS,
  TESTIMONIALS,
  FAQS,
  PARTNER_LOGOS,
} from '../../demo/homeDemoData';

export class DemoHomeDataProvider {
  constructor() {
    this.name = 'DemoHomeDataProvider';
    this.isDemo = true;
  }

  async fetchHeroStats() {
    return {
      stats: HERO_STATS,
      trustMetrics: HERO_TRUST_METRICS,
    };
  }

  async fetchSpecialistDisciplines() {
    return SPECIALIST_DISCIPLINES;
  }

  async fetchSearchSuggestions(tab = 'doctors', query = '') {
    const suggestionsForTab = SEARCH_SUGGESTIONS[tab] || SEARCH_SUGGESTIONS.doctors;
    if (!query || !query.trim()) {
      return suggestionsForTab;
    }
    const q = query.toLowerCase().trim();
    return suggestionsForTab.filter(
      (item) =>
        item.title?.toLowerCase().includes(q) ||
        item.subtitle?.toLowerCase().includes(q) ||
        item.specialty?.toLowerCase().includes(q) ||
        item.hospital?.toLowerCase().includes(q) ||
        item.tag?.toLowerCase().includes(q)
    );
  }

  async fetchTrendingSearches() {
    return TRENDING_SEARCH_CHIPS;
  }

  async fetchLocations() {
    return LOCATIONS;
  }

  async fetchTabPlaceholders() {
    return TAB_PLACEHOLDERS;
  }

  async fetchAboutStats() {
    return ABOUT_STATS;
  }

  async fetchWorksSteps() {
    return HOW_WORKS_STEPS;
  }

  async fetchEcosystemData() {
    return {
      doctors: ECOSYSTEM_DOCTORS,
      activeBeds: '1,500+ Beds Active',
      hospitalCount: '1,500+ Centers',
      ambulanceStatus: '24/7 SOS Live',
      labDeliveryTime: '6-hr verified digital reports',
    };
  }

  async fetchTestimonials() {
    return TESTIMONIALS;
  }

  async fetchFaqs() {
    return FAQS;
  }

  async fetchPartnerLogos() {
    return PARTNER_LOGOS;
  }

  async fetchAllHomeData() {
    return {
      heroStats: HERO_STATS,
      trustMetrics: HERO_TRUST_METRICS,
      locations: LOCATIONS,
      tabPlaceholders: TAB_PLACEHOLDERS,
      trendingChips: TRENDING_SEARCH_CHIPS,
      searchSuggestions: SEARCH_SUGGESTIONS,
      specialistDisciplines: SPECIALIST_DISCIPLINES,
      aboutStats: ABOUT_STATS,
      worksSteps: HOW_WORKS_STEPS,
      ecosystemDoctors: ECOSYSTEM_DOCTORS,
      testimonials: TESTIMONIALS,
      faqs: FAQS,
      partnerLogos: PARTNER_LOGOS,
    };
  }
}

export const demoHomeDataProvider = new DemoHomeDataProvider();
export default demoHomeDataProvider;
