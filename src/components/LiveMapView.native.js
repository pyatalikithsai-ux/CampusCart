// src/components/LiveMapView.native.js
// Native (iOS/Android) version — uses react-native-webview.
// This file is only bundled for native builds; the web build uses
// LiveMapView.web.js instead and never touches this import.

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';
import { buildMapHtml, buildRunnersMapHtml } from '../utils/mapHtml';

export default function LiveMapView({ runnerLat, runnerLng, youLat, youLng, runnerName, runners, centerLat, centerLng }) {
  // Multi-runner mode — home screen "runners near you" view
  if (runners) {
    const html = buildRunnersMapHtml({ runners, youLat, youLng, centerLat, centerLng });
    return (
      <View style={s.wrap}>
        <WebView originWhitelist={['*']} source={{ html }} style={s.webview} javaScriptEnabled domStorageEnabled />
      </View>
    );
  }

  if (runnerLat == null || runnerLng == null) return null;

  const html = buildMapHtml({ runnerLat, runnerLng, youLat, youLng, runnerName });

  return (
    <View style={s.wrap}>
      <WebView
        originWhitelist={['*']}
        source={{ html }}
        style={s.webview}
        javaScriptEnabled
        domStorageEnabled
      />
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, borderRadius: 16, overflow: 'hidden' },
  webview: { flex: 1 },
});
