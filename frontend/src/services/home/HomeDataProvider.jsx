/**
 * HomeDataProvider.js
 *
 * Central facade and React context/hook for Home Page data.
 * Toggles seamlessly between:
 * - DemoHomeDataProvider (when VITE_DEMO_MODE=true)
 * - RealApiHomeDataProvider (when VITE_DEMO_MODE=false or undefined)
 *
 * Guarantees zero pollution of other portals (Doctor, Hospital, Patient, Admin)
 * and zero PostgreSQL demo seeding.
 */

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import demoHomeDataProvider from './DemoHomeDataProvider';
import realApiHomeDataProvider from './RealApiHomeDataProvider';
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

// Determine demo mode strictly from Vite environment
export const isDemoMode =
  import.meta.env.VITE_DEMO_MODE === 'true' ||
  import.meta.env.VITE_DEMO_MODE === true;

/**
 * Returns the active Home Data Provider instance
 */
export function getActiveHomeDataProvider() {
  return isDemoMode ? demoHomeDataProvider : realApiHomeDataProvider;
}

// Initial hydration state matching demo schema in demo mode, or clean empty operational state in real mode
const INITIAL_HOME_STATE = isDemoMode
  ? {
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
      isLoading: false,
      isDemo: true,
      error: null,
    }
  : {
      heroStats: null,
      trustMetrics: null,
      locations: [],
      tabPlaceholders: TAB_PLACEHOLDERS,
      trendingChips: TRENDING_SEARCH_CHIPS,
      searchSuggestions: { doctors: [], hospitals: [], labs: [] },
      specialistDisciplines: [],
      aboutStats: [],
      worksSteps: HOW_WORKS_STEPS,
      ecosystemDoctors: [],
      testimonials: [],
      faqs: FAQS,
      partnerLogos: PARTNER_LOGOS,
      isLoading: true,
      isDemo: false,
      error: null,
    };

const HomeDataContext = createContext(INITIAL_HOME_STATE);

/**
 * React Context Provider for the Home Page
 */
export function HomeDataProvider({ children }) {
  const [data, setData] = useState(INITIAL_HOME_STATE);
  const [loading, setLoading] = useState(!isDemoMode);
  const [error, setError] = useState(null);

  const provider = useMemo(() => getActiveHomeDataProvider(), []);

  const refreshData = useCallback(async () => {
    if (isDemoMode) {
      // In demo mode, load synchronously/instantly
      const demoData = await demoHomeDataProvider.fetchAllHomeData();
      setData((prev) => ({
        ...prev,
        ...demoData,
        isDemo: true,
        isLoading: false,
        error: null,
      }));
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const realData = await provider.fetchAllHomeData();
      setData((prev) => ({
        ...prev,
        ...realData,
        isDemo: false,
        isLoading: false,
        error: null,
      }));
      setError(null);
    } catch (err) {
      console.warn('RealApiHomeDataProvider fetch error, falling back safely:', err);
      setError(err?.message || 'Unable to connect to live services');
      setData((prev) => ({
        ...prev,
        isLoading: false,
        error: err?.message || 'Offline mode active',
      }));
    } finally {
      setLoading(false);
    }
  }, [provider]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const value = useMemo(
    () => ({
      ...data,
      isLoading: loading,
      error,
      isDemo: isDemoMode,
      refreshData,
      provider,
    }),
    [data, loading, error, refreshData, provider]
  );

  return <HomeDataContext.Provider value={value}>{children}</HomeDataContext.Provider>;
}

/**
 * Custom hook to consume Home Page dynamic data
 */
export function useHomeData() {
  const context = useContext(HomeDataContext);
  if (!context) {
    // If used outside of provider, return safe default with active provider instance
    return {
      ...INITIAL_HOME_STATE,
      isDemo: isDemoMode,
      provider: getActiveHomeDataProvider(),
    };
  }
  return context;
}

export default {
  getActiveHomeDataProvider,
  useHomeData,
  HomeDataProvider,
  isDemoMode,
};
