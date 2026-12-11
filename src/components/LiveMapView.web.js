// src/components/LiveMapView.web.js
// Web version — plain iframe, zero native dependencies.
// Metro automatically picks THIS file when bundling for web
// (the .native.js sibling is used for iOS/Android instead),
// so react-native-webview never even gets bundled into the web build.

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { buildMapHtml, buildRunnersMapHtml } from '../utils/mapHtml';

export default function LiveMapView({ runnerLat, runnerLng, youLat, youLng, runnerName, runners, centerLat, centerLng }) {
  // Multi-runner mode — home screen "runners near you" view
  if (runners) {
    const html = buildRunnersMapHtml({ runners, youLat, youLng, centerLat, centerLng });
    return (
      <View style={s.wrap}>
        <iframe title="live-map" srcDoc={html} style={s.iframe} />
      </View>
    );
  }

  if (runnerLat == null || runnerLng == null) return null;

  const html = buildMapHtml({ runnerLat, runnerLng, youLat, youLng, runnerName });

  return (
    <View style={s.wrap}>
      <iframe
        title="live-map"
        srcDoc={html}
        style={s.iframe}
        // Regenerating srcDoc on every coordinate update reloads the map —
        // simple and reliable, though it refreshes rather than glides smoothly.
      />
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, borderRadius: 16, overflow: 'hidden' },
  iframe: { width: '100%', height: '100%', border: 'none' },
});
