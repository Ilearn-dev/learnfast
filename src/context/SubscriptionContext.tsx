import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { GatedFeatureKey } from '../types/learnfast';

/**
 * Global config flag: keep LearnFast free & unlocked for everyone during testing and demos.
 * Flip to `false` (or toggle in the in-app Demo Controls) to enforce the 15 GEL/month paywall.
 */
export const FREE_ACCESS_MODE = true;
export const PRO_PRICE_GEL = 15;

const SUBSCRIPTION_STORAGE_KEY = 'learnfast_subscription_v1';

interface PersistedSubscriptionState {
  isSubscribed: boolean;
  freeAccessMode: boolean;
}

function loadInitialSubscriptionState(): PersistedSubscriptionState {
  try {
    const raw = localStorage.getItem(SUBSCRIPTION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedSubscriptionState>;
      return {
        isSubscribed: Boolean(parsed.isSubscribed),
        freeAccessMode:
          typeof parsed.freeAccessMode === 'boolean'
            ? parsed.freeAccessMode
            : FREE_ACCESS_MODE,
      };
    }
  } catch {
    // ignore storage errors
  }

  return {
    isSubscribed: false,
    freeAccessMode: FREE_ACCESS_MODE,
  };
}

interface SubscriptionContextValue {
  isSubscribed: boolean;
  freeAccessMode: boolean;
  hasProAccess: boolean;
  isGated: boolean;
  isPaywallOpen: boolean;
  paywallFeature: GatedFeatureKey | null;
  paywallAnchorRect: DOMRect | null;
  paywallAnchorEl: HTMLElement | null;
  setIsSubscribed: (value: boolean) => void;
  setFreeAccessMode: (value: boolean) => void;
  unlockDemoSubscription: () => void;
  resetDemoSubscription: () => void;
  openPaywall: (
    feature?: GatedFeatureKey | null,
    anchorEl?: HTMLElement | null,
    anchorRect?: DOMRect | null
  ) => void;
  closePaywall: () => void;
}

const SubscriptionContext = createContext<SubscriptionContextValue | null>(null);

export const SubscriptionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useMemo(() => loadInitialSubscriptionState(), []);

  const [isSubscribed, setIsSubscribed] = useState<boolean>(initial.isSubscribed);
  const [freeAccessMode, setFreeAccessMode] = useState<boolean>(initial.freeAccessMode);
  const [isPaywallOpen, setIsPaywallOpen] = useState<boolean>(false);
  const [paywallFeature, setPaywallFeature] = useState<GatedFeatureKey | null>(null);
  const [paywallAnchorRect, setPaywallAnchorRect] = useState<DOMRect | null>(null);
  const [paywallAnchorEl, setPaywallAnchorEl] = useState<HTMLElement | null>(null);

  useEffect(() => {
    try {
      const payload: PersistedSubscriptionState = {
        isSubscribed,
        freeAccessMode,
      };
      localStorage.setItem(SUBSCRIPTION_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [isSubscribed, freeAccessMode]);

  const hasProAccess = freeAccessMode || isSubscribed;
  const isGated = !hasProAccess;

  const unlockDemoSubscription = useCallback(() => {
    setIsSubscribed(true);
  }, []);

  const resetDemoSubscription = useCallback(() => {
    setIsSubscribed(false);
  }, []);

  const openPaywall = useCallback(
    (
      feature: GatedFeatureKey | null = 'plan',
      anchorEl: HTMLElement | null = null,
      anchorRect: DOMRect | null = null
    ) => {
      setPaywallFeature(feature);
      setPaywallAnchorEl(anchorEl);
      setPaywallAnchorRect(anchorRect ?? anchorEl?.getBoundingClientRect() ?? null);
      setIsPaywallOpen(true);
    },
    []
  );

  const closePaywall = useCallback(() => {
    setIsPaywallOpen(false);
  }, []);

  const value = useMemo<SubscriptionContextValue>(
    () => ({
      isSubscribed,
      freeAccessMode,
      hasProAccess,
      isGated,
      isPaywallOpen,
      paywallFeature,
      paywallAnchorRect,
      paywallAnchorEl,
      setIsSubscribed,
      setFreeAccessMode,
      unlockDemoSubscription,
      resetDemoSubscription,
      openPaywall,
      closePaywall,
    }),
    [
      isSubscribed,
      freeAccessMode,
      hasProAccess,
      isGated,
      isPaywallOpen,
      paywallFeature,
      paywallAnchorRect,
      paywallAnchorEl,
      unlockDemoSubscription,
      resetDemoSubscription,
      openPaywall,
      closePaywall,
    ]
  );

  return (
    <SubscriptionContext.Provider value={value}>{children}</SubscriptionContext.Provider>
  );
};

export function useSubscription(): SubscriptionContextValue {
  const ctx = useContext(SubscriptionContext);
  if (!ctx) {
    throw new Error('useSubscription must be used inside a SubscriptionProvider');
  }
  return ctx;
}
