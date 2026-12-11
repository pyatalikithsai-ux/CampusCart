// src/screens/LiveMapScreen.js
// Full-screen live tracking — runner's scooter position updates in
// real time from Firestore, orderer's own location shown as "You"

import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, ActivityIndicator } from 'react-native';
import * as Location from 'expo-location';
import { listenToRunnerStatus } from '../firebase/db';
import { getDistanceMetres } from '../utils/gps';
import { BackIcon } from '../components/Icons';
import LiveMapView from '../components/LiveMapView';

const ORANGE = '#FF5200';

export default function LiveMapScreen({ navigation, route }) {
  const { runnerUid, runnerName } = route.params || {};
  const [runnerStatus, setRunnerStatus] = useState(null);
  const [myLocation, setMyLocation] = useState(null);
  const [loading, setLoading] = useState(true);

  // Listen to runner's live position
  useEffect(() => {
    if (!runnerUid) return;
    const unsub = listenToRunnerStatus(runnerUid, (data) => {
      setRunnerStatus(data);
      setLoading(false);
    });
    return () => unsub();
  }, [runnerUid]);

  // Get orderer's own location once (and refresh periodically)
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

  const eta = distance != null ? Math.max(1, Math.round(distance / 70)) : null; // rough walking-pace estimate

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <BackIcon size={20} color="#1C1C1C" />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Live location</Text>
        <View style={{ width: 20 }} />
      </View>

      {loading ? (
        <View style={s.centerBox}>
          <ActivityIndicator color={ORANGE} size="large" />
          <Text style={s.loadingTxt}>Loading map...</Text>
        </View>
      ) : !runnerStatus || !runnerStatus.isLive ? (
        <View style={s.centerBox}>
          <Text style={s.noKeyTitle}>Runner is offline</Text>
          <Text style={s.noKeySub}>Live location isn't available right now.</Text>
        </View>
      ) : (
        <>
          <View style={s.mapWrap}>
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
        </>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  backBtn: { padding: 2 },
  headerTitle: { fontSize: 16, fontWeight: '800', color: '#1C1C1C' },
  mapWrap: { flex: 1, margin: 12, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: '#f0f0f0' },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 32 },
  loadingTxt: { fontSize: 13, color: '#888', fontWeight: '500' },
  noKeyTitle: { fontSize: 15, fontWeight: '800', color: '#1C1C1C', textAlign: 'center' },
  noKeySub: { fontSize: 12, color: '#888', textAlign: 'center', lineHeight: 18 },
  infoBar: { flexDirection: 'row', margin: 12, marginTop: 0, backgroundColor: '#fafafa', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#f0f0f0' },
  infoItem: { flex: 1, alignItems: 'center' },
  infoVal: { fontSize: 18, fontWeight: '900', color: '#1C1C1C' },
  infoLbl: { fontSize: 10, color: '#888', fontWeight: '700', marginTop: 2 },
  infoDivider: { width: 1, backgroundColor: '#e8e8e8' },
});
