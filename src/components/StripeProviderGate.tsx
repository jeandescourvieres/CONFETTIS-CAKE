// Wrapper natif — Stripe React Native n'est disponible que sur iOS/Android,
// et uniquement dans un dev build (module natif absent d'Expo Go).
// Voir StripeProviderGate.web.tsx pour la variante web (passthrough).
import React from 'react';
import Constants from 'expo-constants';
import { StripeProvider } from '@stripe/stripe-react-native';
import { Config } from '../constants/config';

export function StripeProviderGate({ children }: { children: React.ReactNode }) {
  if (Constants.appOwnership === 'expo') {
    return children as React.ReactElement;
  }
  return (
    <StripeProvider publishableKey={Config.stripePublishableKey}>
      {children as React.ReactElement}
    </StripeProvider>
  );
}
