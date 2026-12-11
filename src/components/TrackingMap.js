// src/components/TrackingMap.js
// Inline live-tracking map: runner's position + your position + a
// dashed line joining them. Meant to be embedded directly in the
// order-tracking flow — no "view map" tap required, Rapido/Swiggy-style.

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import * as Location from 'expo-location';
import { listenToRunnerStatus } from '../firebase/db';
import { getDistanceMetres } from '../utils/gps';
import LiveMapView from './LiveMapView';

const ORANGE = '#FF5200';

export default function TrackingMap({ runnerUid, runnerName, height = 220 }) {
  const [runnerStatus, setRunnerStatus] = useState(null);
  const [myLocation, setMyLocation] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!runnerUid) return;
    const unsub = listenToRunnerStatus(runnerUid, (data) => {
      setRunnerStatus(data);
      setLoading(false);
    });
    return () => unsub();
  }, [runnerUid]);

  useEffect(() => {
    let interval;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const loc = await Location.getCurrentPositionAsync({});
      setMyLocation(loc.coords);
      interval = setInterval(async () => {
        const l = await Location.getCurrentPositionAsync({});
        setMyLocation(l.coords);
      }, 15000);
    })();
    return () => interval && clearInterval(interval);
  }, []);

  const distance = runnerStatus && myLocation
    ? Math.round(getDistanceMetres(runnerStatus.latitude, runnerStatus.longitude, myLocation.latitude, myLocation.longitude))
    : null;
  const eta = distance != null ? Math.max(1, Math.round(distance / 70)) : null;

  if (loading) {
    return (
      <View style={[s.centerBox, { height }]}>
        <ActivityIndicator color={ORANGE} size="small" />
        <Text style={s.loadingTxt}>Finding {runnerName || 'your runner'}...</Text>
      </View>
    );
  }

  if (!runnerStatus || !runnerStatus.isLive) {
    return (
      <View style={[s.centerBox, { height }]}>
        <Text style={s.noKeyTitle}>Runner is offline</Text>
        <Text style={s.noKeySub}>Live location isn't available right now.</Text>
      </View>
    );
  }

  return (
    <View>
      <View style={[s.mapWrap, { height }]}>
        <LiveMapView
          runnerLat={runnerStatus.latitude}
          runnerLng={runnerStatus.longitude}
          youLat={myLocation?.latitude}
          youLng={myLocation?.longitude}
          runnerName={runnerName}
        />
      </View>
      {distance != null && (
        <View style={s.infoBar}>
          <View style={s.infoItem}>
            <Text style={s.infoVal}>{distance}m</Text>
            <Text style={s.infoLbl}>Away</Text>
          </View>
          <View style={s.infoDivider} />
          <View style={s.infoItem}>
            <Text style={s.infoVal}>~{eta} min</Text>
            <Text style={s.infoLbl}>ETA</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  mapWrap: { borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: '#f0f0f0' },
  centerBox: { alignItems: 'center', justifyContent: 'center', gap: 8, padding: 20, backgroundColor: '#fafafa', borderRadius: 16, borderWidth: 1, borderColor: '#f0f0f0' },
  loadingTxt: { fontSize: 12, color: '#888', fontWeight: '500' },
  noKeyTitle: { fontSize: 13, fontWeight: '800', color: '#1C1C1C', textAlign: 'center' },
  noKeySub: { fontSize: 11, color: '#888', textAlign: 'center', lineHeight: 16 },
  infoBar: { flexDirection: 'row', marginTop: 10, backgroundColor: '#fafafa', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: '#f0f0f0' },
  infoItem: { flex: 1, alignItems: 'center' },
  infoVal: { fontSize: 16, fontWeight: '900', color: '#1C1C1C' },
  infoLbl: { fontSize: 10, color: '#888', fontWeight: '700', marginTop: 2 },
  infoDivider: { width: 1, backgroundColor: '#e8e8e8' },
});
