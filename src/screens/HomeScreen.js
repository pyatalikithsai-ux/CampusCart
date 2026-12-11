// src/screens/HomeScreen.js
// ONE screen, real toggle between "Order food" and "Go live & earn" modes
// Swiggy-style clean white theme

import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, SafeAreaView, TextInput,
  ActivityIndicator, Animated, Linking, Platform
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { auth } from '../firebase/config';
import {
  listenToLiveRunners, goLive, goOffline,
  listenToIncomingOrders, acceptOrder, declineOrder, markPickedUp, markDelivered,
  updateRunnerLocation, setItemAvailability,
  getRunnerStatus, getActiveOrderForOrderer, getActiveOrderForRunner, getUserProfile
} from '../firebase/db';
import { getZoneForLocation, CAMPUS_ZONES } from '../utils/gps';
import { showAlert, chooseAlert } from '../utils/alert';
import { LocationIcon, StarIcon, CheckIcon, XIcon, TruckIcon, CartIcon, ChatIcon, WalletIcon } from '../components/Icons';
import LiveMapView from '../components/LiveMapView';

// ── THEME ─────────────────────────────────────
const C = {
  bg: '#fff',
  surface: '#fafafa',
  border: '#f0f0f0',
  textPrimary: '#1C1C1C',
  textSecondary: '#888',
  textMuted: '#bbb',
  orderer: '#FF5200',
  ordererLight: '#FF7A45',
  runner: '#1A7A4C',
  runnerLight: '#28A06A',
  green: '#2e7d32',
  card: '#FFFFFF',
  cardBorder: '#f0f0f0',
};

export default function HomeScreen({ navigation, route }) {
  const user = route?.params?.user || {};
  const uid = auth.currentUser?.uid;

  const [mode, setMode] = useState('order');
  const [runners, setRunners] = useState([]);
  const [search, setSearch] = useState('');
  const [isLive, setIsLive] = useState(false);
  const [currentZone, setCurrentZone] = useState(null);
  const [incomingOrders, setIncomingOrders] = useState([]);
  const [activeOrder, setActiveOrder] = useState(null);
  const [goingLive, setGoingLive] = useState(false);
  const [liveDuration, setLiveDuration] = useState(30);
  const [liveExpiresAt, setLiveExpiresAt] = useState(null);
  const [myLocation, setMyLocation] = useState(null);
  const [earningsPopup, setEarningsPopup] = useState(null); // { amount } | null
  const deliveringRef = useRef(false);

  // Quietly grab the student's own location once, purely so the
  // always-visible home map can drop a "You" pin — never blocks the UI.
  useEffect(() => {
    (async () => {
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status !== 'granted') return;
      try {
        const loc = await Location.getCurrentPositionAsync({});
        setMyLocation(loc.coords);
      } catch (e) {
        // silent — map just falls back to centering on the canteen
      }
    })();
  }, []);

  // Resume in-progress state after a refresh. Route params and local
  // component state don't survive a full page reload — but Firestore
  // still has the order/live-status, so pull it back in on mount instead
  // of leaving the person stranded on a blank Home screen.
  useEffect(() => {
    if (!uid) return;
    (async () => {
      try {
        // Orderer side: jump straight back into tracking an active order.
        const myOrder = await getActiveOrderForOrderer(uid);
        if (myOrder) {
          const runnerProfile = await getUserProfile(myOrder.runnerUid);
          navigation.navigate('TrackOrder', {
            orderId: myOrder.id,
            runner: { uid: myOrder.runnerUid, name: runnerProfile?.name },
            user,
          });
          return;
        }

        // Runner side: restore "live" status and any order in progress.
        const status = await getRunnerStatus(uid);
        const expiresAtMs = status?.expiresAt
          ? (status.expiresAt.toDate ? status.expiresAt.toDate().getTime() : new Date(status.expiresAt).getTime())
          : null;
        if (status?.isLive && (!expiresAtMs || expiresAtMs > Date.now())) {
          setMode('earn');
          setIsLive(true);
          setCurrentZone({ id: status.zoneId, name: status.zoneName });
          setLiveExpiresAt(expiresAtMs);

          const runnerOrder = await getActiveOrderForRunner(uid);
          if (runnerOrder) setActiveOrder(runnerOrder);
        }
      } catch (e) {
        // Silent — worst case the person sees a fresh Home screen and
        // can navigate manually; this is a convenience, not critical.
        console.log('Resume state error:', e);
      }
    })();
  }, [uid]);

  // Animation values
  const sliderAnim = useRef(new Animated.Value(0)).current;
  const fadeOrder = useRef(new Animated.Value(1)).current;
  const fadeEarn = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const earnScale = useRef(new Animated.Value(0)).current;
  const earnOpacity = useRef(new Animated.Value(0)).current;
  const earnCoinFloat = useRef(new Animated.Value(0)).current;
  const earnCountAnim = useRef(new Animated.Value(0)).current;
  const [earnCountDisplay, setEarnCountDisplay] = useState(0);

  // Toggle animation
  function switchMode(newMode) {
    if (newMode === mode) return;
    setMode(newMode);
    Animated.spring(sliderAnim, {
      toValue: newMode === 'order' ? 0 : 1,
      useNativeDriver: false,
      tension: 120,
      friction: 8,
    }).start();
    // Crossfade content
    if (newMode === 'order') {
      Animated.parallel([
        Animated.timing(fadeOrder, { toValue: 1, duration: 250, useNativeDriver: true }),
        Animated.timing(fadeEarn, { toValue: 0, duration: 200, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(fadeOrder, { toValue: 0, duration: 200, useNativeDriver: true }),
        Animated.timing(fadeEarn, { toValue: 1, duration: 250, useNativeDriver: true }),
      ]).start();
    }
  }

  const sliderLeft = sliderAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['1%', '50%'],
  });
  const sliderBorderColor = sliderAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [C.orderer, C.runnerLight],
  });

  useEffect(() => {
    const unsub = listenToLiveRunners((data) => setRunners(data));
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!isLive || !uid) return;
    const unsub = listenToIncomingOrders(uid, (orders) => setIncomingOrders(orders));
    return () => unsub();
  }, [isLive, uid]);

  // Pulse the "NEW ORDER" tag while there's an order waiting to be accepted
  useEffect(() => {
    if (!isLive || activeOrder || incomingOrders.length === 0) {
      pulseAnim.stopAnimation();
      pulseAnim.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isLive, activeOrder, incomingOrders.length]);

  const pulseScale = pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] });
  const pulseOpacity = pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.7] });

  // While live, push real GPS position to Firestore every 8s so the
  // orderer's live map shows the runner actually moving, not stuck
  // at the canteen's fixed coordinates.
  useEffect(() => {
    if (!isLive || !uid) return;
    const interval = setInterval(async () => {
      try {
        const loc = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
          maximumAge: 0,
        });
        await updateRunnerLocation(uid, loc.coords.latitude, loc.coords.longitude);
      } catch (e) {
        console.log('Location update failed:', e);
      }
    }, 8000);
    return () => clearInterval(interval);
  }, [isLive, uid]);

  const now = Date.now();
  const filteredRunners = runners
    .filter((r) => r.uid !== uid) // you can't order from yourself
    .filter((r) => {
      // No expiresAt means this is stale/legacy data — don't show it as live.
      // (Previously this defaulted to `true`, which let old test records
      // stay visible forever once isLive got stuck at true.)
      if (!r.expiresAt) return false;
      const exp = r.expiresAt.toDate ? r.expiresAt.toDate().getTime() : new Date(r.expiresAt).getTime();
      return exp > now;
    });

  // Auto go-offline when the declared live window runs out
  // (Paused while a delivery is in progress — going offline mid-delivery would
  // stop location updates and show the orderer "Runner is offline". Once the
  // delivery is done this re-runs and goes offline if the window has passed.)
  useEffect(() => {
    if (!isLive || !liveExpiresAt || activeOrder) return;
    const msLeft = liveExpiresAt - Date.now();
    if (msLeft <= 0) {
      handleGoOffline();
      return;
    }
    const timer = setTimeout(() => {
      handleGoOffline();
      showAlert('You went offline', "Your live window ended. Go live again if you're still at the canteen.");
    }, msLeft);
    return () => clearTimeout(timer);
  }, [isLive, liveExpiresAt, activeOrder]);

  async function handleGoLive() {
    setGoingLive(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        showAlert('Location needed', 'Enable location to go live.');
        return;
      }
      // maximumAge: 0 forces a FRESH GPS read instead of a cached one —
      // without this, the browser can silently reuse a location from
      // before you set a Sensors override, ignoring your fake coordinates.
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
        maximumAge: 0,
      });
      const zone = getZoneForLocation(loc.coords.latitude, loc.coords.longitude);
      if (!zone) {
        // TEMP DEBUG: shows exactly what location the app received so we
        // can see if it matches your Chrome Sensors override or not.
        showAlert(
          'Not at canteen',
          `Walk closer and try again.\n\nDetected location:\nLat ${loc.coords.latitude}\nLng ${loc.coords.longitude}`
        );
        return;
      }
      // Use a fresh profile read so the rating/trips shown to orderers are current
      const fresh = await getUserProfile(uid).catch(() => null);
      await goLive(uid, zone, liveDuration, fresh || user);
      setIsLive(true);
      setCurrentZone(zone);
      setLiveExpiresAt(Date.now() + liveDuration * 60 * 1000);
    } catch (e) {
      console.log('Go live error:', e);
      showAlert('Error', e?.message || 'Could not go live. Try again.');
    } finally {
      setGoingLive(false);
    }
  }

  async function handleGoOffline() {
    try {
      await goOffline(uid);
    } catch (e) {
      console.log('Go offline error:', e);
    }
    setIsLive(false);
    setCurrentZone(null);
    setIncomingOrders([]);
    setLiveExpiresAt(null);
  }

  async function handleAccept(order) {
    try {
      const ok = await acceptOrder(order.id);
      if (!ok) {
        showAlert('Order unavailable', 'This order was cancelled or already handled.');
        setIncomingOrders((prev) => prev.filter((o) => o.id !== order.id));
        return;
      }
      setActiveOrder({ ...order, status: 'accepted' });
      setIncomingOrders([]);
    } catch (e) {
      console.log('Accept error:', e);
      showAlert('Could not accept', 'Something went wrong. Please try again.');
    }
  }

  async function handleDecline(order, reason = '') {
    try {
      await declineOrder(order.id, reason);
      setIncomingOrders((prev) => prev.filter((o) => o.id !== order.id));
    } catch (e) {
      console.log('Decline error:', e);
      showAlert('Could not decline', 'Something went wrong. Please try again.');
    }
  }

  // Runner taps Available / Not available for one item on the active order.
  // Writes straight to Firestore so the orderer sees it update live.
  async function handleToggleItemAvailability(item, available) {
    if (!activeOrder) return;
    const nextAvailable = activeOrder.items?.find((it) => it.id === item.id)?.available === available
      ? null // tapping the same state again clears it back to "checking"
      : available;
    try {
      const updatedItems = await setItemAvailability(activeOrder.id, activeOrder.items || [], item.id, nextAvailable);
      setActiveOrder((prev) => (prev ? { ...prev, items: updatedItems } : prev));
    } catch (e) {
      console.log('Item availability error:', e);
      showAlert('Could not update item', 'Please try again.');
    }
  }

  // Runner has bought the items and is heading to the drop location.
  // Moves the orderer's timeline to "On the way".
  async function handlePickedUp() {
    if (!activeOrder) return;
    try {
      await markPickedUp(activeOrder.id);
      setActiveOrder((prev) => (prev ? { ...prev, status: 'picked_up' } : prev));
    } catch (e) {
      console.log('Picked up error:', e);
      showAlert('Could not update', 'Please try again.');
    }
  }

  async function handleDelivered() {
    // Guard against double-taps counting the same trip twice
    if (!activeOrder || deliveringRef.current) return;
    deliveringRef.current = true;
    try {
      const amount = activeOrder.tipAmount || 0;
      const counted = await markDelivered(activeOrder.id, uid, amount);
      setActiveOrder(null);
      if (counted) setEarningsPopup({ amount });
    } catch (e) {
      console.log('Delivered error:', e);
      showAlert('Could not mark delivered', 'Please try again.');
    } finally {
      deliveringRef.current = false;
    }
  }

  // Open Google Maps with directions to the order's drop location.
  // Uses the precise GPS pin captured when the order was placed if we
  // have one; otherwise falls back to a text search of the address the
  // orderer typed in, so this still works for older orders too.
  function handleNavigateToDrop(order) {
    const hasCoords = order?.dropLat != null && order?.dropLng != null;
    const destination = hasCoords
      ? `${order.dropLat},${order.dropLng}`
      : encodeURIComponent(order?.dropLocation || '');
    if (!destination) return;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${destination}&travelmode=walking`;
    Linking.openURL(url).catch(() => {
      showAlert('Could not open Maps', 'Try again in a moment.');
    });
  }

  // Drive the earnings popup: pop in with a spring, count the rupee value
  // up from 0, gently float the coin, then fade the whole thing out on its own.
  useEffect(() => {
    if (!earningsPopup) return;
    earnScale.setValue(0);
    earnOpacity.setValue(0);
    earnCoinFloat.setValue(0);
    earnCountAnim.setValue(0);
    setEarnCountDisplay(0);

    const listenerId = earnCountAnim.addListener(({ value }) => {
      setEarnCountDisplay(Math.round(value * earningsPopup.amount));
    });

    Animated.parallel([
      Animated.timing(earnOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.spring(earnScale, { toValue: 1, tension: 140, friction: 7, useNativeDriver: true }),
      Animated.timing(earnCountAnim, { toValue: 1, duration: 700, useNativeDriver: false }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(earnCoinFloat, { toValue: 1, duration: 700, useNativeDriver: true }),
          Animated.timing(earnCoinFloat, { toValue: 0, duration: 700, useNativeDriver: true }),
        ])
      ),
    ]).start();

    const dismissTimer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(earnOpacity, { toValue: 0, duration: 250, useNativeDriver: true }),
        Animated.timing(earnScale, { toValue: 0.85, duration: 250, useNativeDriver: true }),
      ]).start(() => setEarningsPopup(null));
    }, 2200);

    return () => {
      clearTimeout(dismissTimer);
      earnCountAnim.removeListener(listenerId);
    };
  }, [earningsPopup]);

  function dismissEarningsPopup() {
    Animated.parallel([
      Animated.timing(earnOpacity, { toValue: 0, duration: 200, useNativeDriver: true }),
      Animated.timing(earnScale, { toValue: 0.85, duration: 200, useNativeDriver: true }),
    ]).start(() => setEarningsPopup(null));
  }

  const earnCoinTranslate = earnCoinFloat.interpolate({ inputRange: [0, 1], outputRange: [0, -8] });

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'GOOD MORNING' : hour < 17 ? 'GOOD AFTERNOON' : 'GOOD EVENING';
  const AVATAR_COLORS = [
    ['#FF7A45', '#FF5200'],
    ['#A855F7', '#7C3AED'],
    ['#3B82F6', '#1D4ED8'],
    ['#F59E0B', '#D97706'],
  ];

  return (
    <View style={s.root}>
      <SafeAreaView style={s.safe}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>

          {/* HEADER */}
          <View style={s.header}>
            <View style={s.topRow}>
              <View>
                <Text style={s.eyebrow}>{mode === 'earn' ? 'READY TO EARN?' : greeting}</Text>
                <Text style={s.username}>
                  {user.name?.split(' ')[0] || 'Student'}{' '}
                  <Text style={mode === 'earn' ? s.nameAccentGreen : s.nameAccentOrange}>
                    {user.name?.split(' ').slice(1).join(' ') || ''}
                  </Text>
                </Text>
              </View>
              <LinearGradient
                colors={mode === 'earn' ? [C.runnerLight, C.runner] : [C.ordererLight, C.orderer]}
                style={s.avatarBtn}
              >
                <Text style={s.avatarTxt}>{user.name?.[0] || 'S'}</Text>
              </LinearGradient>
            </View>

            {/* ── PILL TOGGLE ── */}
            <View style={s.toggleTrack}>
              <Animated.View style={[
                s.toggleSlider,
                { left: sliderLeft, borderColor: sliderBorderColor }
              ]} />
              <TouchableOpacity style={s.toggleHalf} onPress={() => switchMode('order')} activeOpacity={0.8}>
                <Text style={[s.toggleTxt, mode === 'order' ? s.toggleTxtActiveOrder : s.toggleTxtInactive]}>
                  Order food
                </Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.toggleHalf} onPress={() => switchMode('earn')} activeOpacity={0.8}>
                <Text style={[s.toggleTxt, mode === 'earn' ? s.toggleTxtActiveEarn : s.toggleTxtInactive]}>
                  Go live & earn
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* ═══════ ORDER MODE ═══════ */}
          <Animated.View style={{ opacity: fadeOrder, display: mode === 'order' ? 'flex' : 'none' }}>
            <View style={s.body}>
              {/* Request box — type what you want, no need to browse a menu */}
              <View style={s.requestBox}>
                <TextInput
                  style={s.requestInput}
                  placeholder="What do you need? e.g. 2 samosas, 1 chai..."
                  placeholderTextColor={C.textMuted}
                  value={search}
                  onChangeText={setSearch}
                  multiline
                />
                {search.trim().length > 0 && (
                  <View style={s.requestHint}>
                    <ChatIcon size={12} color={C.orderer} />
                    <Text style={s.requestHintTxt}>Tap a runner below to send this request</Text>
                  </View>
                )}
              </View>

              {/* Banner */}
              <LinearGradient colors={['#FF7A45', '#FF5200', '#CC3E00']} style={s.banner} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                <View style={s.bannerShine} />
                <View>
                  <Text style={s.bannerTitle}>{filteredRunners.length} {filteredRunners.length === 1 ? 'runner' : 'runners'} live near you</Text>
                  <Text style={s.bannerSub}>Avg delivery · 12 min</Text>
                </View>
              </LinearGradient>

              {/* Live map — always visible, no "view map" tap needed */}
              <View style={s.mapCard}>
                <LiveMapView
                  runners={filteredRunners}
                  youLat={myLocation?.latitude}
                  youLng={myLocation?.longitude}
                  centerLat={CAMPUS_ZONES[0].lat}
                  centerLng={CAMPUS_ZONES[0].lng}
                />
                {filteredRunners.length === 0 && (
                  <View style={s.mapEmptyOverlay} pointerEvents="none">
                    <Text style={s.mapEmptyTxt}>No runners live right now</Text>
                  </View>
                )}
              </View>

              <Text style={s.sectionLbl}>Live runners</Text>

              {filteredRunners.length === 0 ? (
                <View style={s.emptyCard}>
                  <CartIcon size={32} color="#ddd" />
                  <Text style={s.emptyTitle}>No runners live right now</Text>
                  <Text style={s.emptySub}>Check back when classmates head to the canteen</Text>
                </View>
              ) : (
                filteredRunners.map((runner, idx) => (
                  <TouchableOpacity
                    key={runner.uid}
                    style={s.runnerCard}
                    activeOpacity={0.75}
                    onPress={() => navigation.navigate('PlaceOrder', { runner, user, prefillItems: search.trim() })}
                  >
                    <LinearGradient
                      colors={AVATAR_COLORS[idx % AVATAR_COLORS.length]}
                      style={s.runnerAvatar}
                    >
                      <Text style={s.runnerAvatarTxt}>{runner.name?.[0]?.toUpperCase() || '?'}</Text>
                    </LinearGradient>
                    <View style={{ flex: 1 }}>
                      <Text style={s.runnerName}>{runner.name || 'Runner'}</Text>
                      <View style={s.runnerDetailRow}>
                        <View style={s.ratingChip}>
                          <StarIcon size={9} color={C.green} />
                          <Text style={s.ratingTxt}>{runner.rating || 'New'}</Text>
                        </View>
                        <Text style={s.runnerDetail}>
                          {runner.zoneName} · {runner.totalDeliveries || 0} trips
                        </Text>
                      </View>
                    </View>
                    <View style={s.liveChip}>
                      <View style={s.liveDot} />
                      <Text style={s.liveTxt}>LIVE</Text>
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </View>
          </Animated.View>

          {/* ═══════ EARN MODE ═══════ */}
          <Animated.View style={{ opacity: fadeEarn, display: mode === 'earn' ? 'flex' : 'none' }}>
            <View style={s.body}>
              {/* Stats */}
              <View style={s.statsRow}>
                {[
                  { val: `₹${user.tipsEarned || 0}`, lbl: 'THIS WEEK', green: true },
                  { val: user.totalDeliveries || 0, lbl: 'TRIPS', green: false },
                  { val: user.rating || '—', lbl: 'RATING', green: false },
                ].map((stat, i) => (
                  <View key={i} style={s.statCard}>
                    <Text style={[s.statVal, stat.green && s.statValGreen]}>{stat.val}</Text>
                    <Text style={s.statLbl}>{stat.lbl}</Text>
                  </View>
                ))}
              </View>

              {/* Earn banner */}
              <LinearGradient colors={['#28A06A', '#1A7A4C', '#0D5C38']} style={s.banner} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                <View style={s.bannerShine} />
                <Text style={s.bannerTitle}>
                  {isLive ? `Live at ${currentZone?.name}` : 'Top runner this week'}
                </Text>
                <Text style={s.bannerSub}>
                  {isLive ? 'Accepting orders now' : "You're in the top 10% on campus"}
                </Text>
              </LinearGradient>

              {/* Offline — go live */}
              {!isLive && (
                <View style={s.goLiveBox}>
                  <LocationIcon size={30} color={C.runner} />
                  <Text style={s.goLiveTitle}>You're offline</Text>
                  <Text style={s.goLiveSub}>
                    Head to the canteen or store, then go live to start receiving orders and earning tips
                  </Text>
                  <Text style={s.durationLbl}>How long will you be there?</Text>
                  <View style={s.durationRow}>
                    {[15, 30, 45, 60].map((mins) => (
                      <TouchableOpacity
                        key={mins}
                        style={[s.durationChip, liveDuration === mins && s.durationChipActive]}
                        onPress={() => setLiveDuration(mins)}
                      >
                        <Text style={[s.durationChipTxt, liveDuration === mins && s.durationChipTxtActive]}>
                          {mins} min
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <TouchableOpacity onPress={handleGoLive} disabled={goingLive} style={{ width: '100%' }}>
                    <LinearGradient colors={['#28A06A', '#1A7A4C', '#0D5C38']} style={s.goLiveBtn}>
                      {goingLive
                        ? <ActivityIndicator color="#fff" size="small" />
                        : <Text style={s.goLiveBtnTxt}>Go live at canteen</Text>
                      }
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              )}

              {/* Active delivery */}
              {isLive && activeOrder && (
                <View style={s.runnerCard}>
                  <View style={{ flex: 1, gap: 8 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={[s.liveTxt, { color: C.green, fontSize: 10 }]}>ACTIVE DELIVERY</Text>
                      <TouchableOpacity
                        style={s.chatIconBtn}
                        onPress={() => navigation.navigate('Chat', {
                          orderId: activeOrder.id, otherUid: activeOrder.ordererUid, itemsText: activeOrder.itemsText,
                        })}
                      >
                        <ChatIcon size={16} color={C.textPrimary} />
                      </TouchableOpacity>
                    </View>
                    <View style={{ gap: 6 }}>
                      <Text style={s.itemsSectionLbl}>MARK ITEMS AS YOU CHECK</Text>
                      {(activeOrder.items || []).map((item) => (
                        <View key={item.id} style={s.itemCheckRow}>
                          <Text style={s.itemCheckName} numberOfLines={1}>
                            {item.qty}x {item.name}
                          </Text>
                          <View style={{ flexDirection: 'row', gap: 6 }}>
                            <TouchableOpacity
                              onPress={() => handleToggleItemAvailability(item, true)}
                              style={[s.itemCheckBtn, item.available === true && s.itemCheckBtnYes]}
                            >
                              <CheckIcon size={12} color={item.available === true ? '#fff' : '#2e7d32'} />
                            </TouchableOpacity>
                            <TouchableOpacity
                              onPress={() => handleToggleItemAvailability(item, false)}
                              style={[s.itemCheckBtn, item.available === false && s.itemCheckBtnNo]}
                            >
                              <XIcon size={12} color={item.available === false ? '#fff' : '#c62828'} />
                            </TouchableOpacity>
                          </View>
                        </View>
                      ))}
                    </View>
                    <View style={s.dropCard}>
                      <View style={[s.iconBadge, { backgroundColor: '#E8F5E9' }]}>
                        <LocationIcon size={14} color={C.green} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={s.dropLbl}>DELIVER TO</Text>
                        <Text style={s.dropTxt}>{activeOrder.dropLocation}</Text>
                      </View>
                      <TouchableOpacity style={s.navigateBtn} onPress={() => handleNavigateToDrop(activeOrder)}>
                        <Text style={s.navigateBtnTxt}>Navigate</Text>
                      </TouchableOpacity>
                    </View>
                    {activeOrder.status !== 'picked_up' && (
                      <TouchableOpacity onPress={handlePickedUp}>
                        <LinearGradient colors={['#28A06A', '#1A7A4C']} style={s.goLiveBtn}>
                          <Text style={s.goLiveBtnTxt}>Picked up, on my way</Text>
                        </LinearGradient>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity onPress={handleDelivered}>
                      <LinearGradient colors={['#28A06A', '#1A7A4C']} style={s.goLiveBtn}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <CheckIcon size={14} color="#fff" />
                          <Text style={s.goLiveBtnTxt}>Mark as delivered</Text>
                        </View>
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* Incoming orders — deliberately no item list here: the runner
                  only needs to know who's ordering and where, to decide
                  whether to accept. Items are revealed after accepting. */}
              {isLive && !activeOrder && incomingOrders.map((order) => (
                <View key={order.id} style={[s.runnerCard, { flexDirection: 'column', gap: 10 }]}>
                  <Animated.View style={[s.newOrderTag, { transform: [{ scale: pulseScale }], opacity: pulseOpacity }]}>
                    <Text style={s.newOrderTxt}>NEW ORDER</Text>
                  </Animated.View>
                  <View style={s.itemsRow}>
                    <View style={[s.iconBadge, { backgroundColor: C.ordererBg || '#FFF3E0' }]}>
                      <Text style={s.ordererAvatarTxt}>{(order.ordererName || 'S')[0].toUpperCase()}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.ordererNameTxt} numberOfLines={1}>{order.ordererName || 'Student'}</Text>
                      <Text style={s.itemCountTxt}>{(order.items?.length || 0)} item{(order.items?.length || 0) === 1 ? '' : 's'}</Text>
                    </View>
                  </View>
                  <View style={s.dropCard}>
                    <View style={[s.iconBadge, { backgroundColor: '#E8F5E9' }]}>
                      <LocationIcon size={14} color={C.green} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.dropLbl}>DELIVER TO</Text>
                      <Text style={s.dropTxt}>{order.dropLocation}</Text>
                    </View>
                  </View>
                  <View style={s.tipRow}>
                    <Text style={s.runnerDetail}>Tip offered</Text>
                    <Text style={[s.statVal, s.statValGreen, { fontSize: 18 }]}>₹{order.tipAmount}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TouchableOpacity
                      onPress={() => {
                        chooseAlert(
                          'Decline this order?',
                          'Let the student know why, so they can ask someone else.',
                          [
                            { label: 'Item not available', onPress: () => handleDecline(order, 'Item not available at the canteen/store right now') },
                            { label: "I'm too busy", onPress: () => handleDecline(order, 'Runner is too busy right now') },
                          ]
                        );
                      }}
                      style={s.declineBtn}
                    >
                      <Text style={s.declineBtnTxt}>Decline</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleAccept(order)} style={{ flex: 1 }}>
                      <LinearGradient colors={['#28A06A', '#1A7A4C']} style={s.goLiveBtn}>
                        <Text style={s.goLiveBtnTxt}>Accept order</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}

              {/* Waiting */}
              {isLive && !activeOrder && incomingOrders.length === 0 && (
                <View style={s.goLiveBox}>
                  <TruckIcon size={28} color={C.textMuted} />
                  <Text style={s.goLiveTitle}>Waiting for orders...</Text>
                  <Text style={s.goLiveSub}>
                    You're visible at {currentZone?.name}
                    {liveExpiresAt ? ` · ${Math.max(0, Math.round((liveExpiresAt - Date.now()) / 60000))} min left` : ''}
                  </Text>
                  <TouchableOpacity onPress={handleGoOffline} style={s.offlineBtn}>
                    <Text style={s.offlineBtnTxt}>Go offline</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </Animated.View>

        </ScrollView>
      </SafeAreaView>

      {/* ═══════ EARNINGS POPUP (replaces the old native/browser alert) ═══════ */}
      {earningsPopup && (
        <View style={s.earnOverlay} pointerEvents="box-none">
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={dismissEarningsPopup}
          />
          <Animated.View
            style={[
              s.earnCard,
              { opacity: earnOpacity, transform: [{ scale: earnScale }] },
            ]}
          >
            <Animated.View
              style={[
                s.earnCoin,
                { transform: [{ translateY: earnCoinTranslate }] },
              ]}
            >
              <WalletIcon size={30} color="#fff" />
            </Animated.View>
            <Text style={s.earnTitle}>Delivered!</Text>
            <Text style={s.earnAmount}>+ ₹{earnCountDisplay}</Text>
            <Text style={s.earnSub}>added to your earnings</Text>
          </Animated.View>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  safe: { flex: 1 },

  header: { padding: 16, paddingTop: 8, zIndex: 1 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  eyebrow: { fontSize: 9, color: C.textSecondary, fontWeight: '700', letterSpacing: 0.8 },
  username: { fontSize: 22, fontWeight: '900', color: C.textPrimary, letterSpacing: -0.5, marginTop: 1 },
  nameAccentOrange: { color: C.orderer },
  nameAccentGreen: { color: C.green },
  avatarBtn: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  avatarTxt: { fontSize: 16, fontWeight: '900', color: '#fff' },

  // Pill toggle
  toggleTrack: {
    position: 'relative',
    height: 50,
    borderRadius: 25,
    backgroundColor: '#f5f5f5',
    flexDirection: 'row',
    padding: 5,
  },
  toggleSlider: {
    position: 'absolute',
    top: 5,
    bottom: 5,
    width: '49%',
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  toggleHalf: { flex: 1, alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  toggleTxt: { fontSize: 12, fontWeight: '800', letterSpacing: 0.2 },
  toggleTxtActiveOrder: { color: C.orderer },
  toggleTxtActiveEarn: { color: C.green },
  toggleTxtInactive: { color: C.textMuted },

  body: { paddingHorizontal: 16, gap: 10, zIndex: 1 },

  requestBox: { backgroundColor: C.surface, borderRadius: 14, padding: 12, paddingHorizontal: 14, borderWidth: 1, borderColor: C.cardBorder, gap: 6 },
  requestInput: { fontSize: 13, color: C.textPrimary, fontWeight: '500', minHeight: 20, maxHeight: 70 },
  requestHint: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingTop: 2 },
  requestHintTxt: { fontSize: 10, color: C.orderer, fontWeight: '700' },

  banner: { borderRadius: 18, padding: 14, paddingHorizontal: 16, overflow: 'hidden', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bannerShine: { position: 'absolute', top: -30, right: -20, width: 100, height: 100, borderRadius: 50, backgroundColor: 'rgba(255,255,255,0.15)' },
  bannerTitle: { fontSize: 13, fontWeight: '900', color: '#fff', letterSpacing: -0.2 },
  bannerSub: { fontSize: 10, color: 'rgba(255,255,255,0.8)', marginTop: 2, fontWeight: '600' },
  bannerPill: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  bannerPillTxt: { fontSize: 10, color: '#fff', fontWeight: '700' },

  sectionLbl: { fontSize: 10, fontWeight: '800', color: C.textSecondary, textTransform: 'uppercase', letterSpacing: 0.8, marginTop: 4 },

  mapCard: { height: 180, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: C.cardBorder },
  mapEmptyOverlay: { position: 'absolute', bottom: 10, left: 10, right: 10, backgroundColor: 'rgba(28,28,28,0.75)', borderRadius: 12, paddingVertical: 8, alignItems: 'center' },
  mapEmptyTxt: { color: '#fff', fontSize: 11, fontWeight: '700' },

  runnerCard: { backgroundColor: C.card, borderRadius: 18, padding: 12, borderWidth: 1, borderColor: C.cardBorder, flexDirection: 'row', alignItems: 'center', gap: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8 },
  runnerAvatar: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  runnerAvatarTxt: { fontSize: 14, fontWeight: '900', color: '#fff' },
  runnerName: { fontSize: 13, fontWeight: '800', color: C.textPrimary, letterSpacing: -0.1 },
  runnerDetailRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 },
  runnerDetail: { fontSize: 10, color: C.textSecondary, fontWeight: '600' },
  ratingChip: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#e8f5e9', borderWidth: 1, borderColor: '#c8e6c9', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  ratingTxt: { fontSize: 9, color: C.green, fontWeight: '800' },
  liveChip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#fff3ee', borderWidth: 1, borderColor: '#ffd0c0', borderRadius: 20, paddingHorizontal: 8, paddingVertical: 4 },
  liveDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: C.orderer },
  liveTxt: { fontSize: 8, fontWeight: '900', color: C.orderer, letterSpacing: 0.4 },

  emptyCard: { backgroundColor: C.surface, borderRadius: 18, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: C.cardBorder, gap: 6 },
  emptyTitle: { fontSize: 13, fontWeight: '800', color: C.textPrimary, marginTop: 2 },
  emptySub: { fontSize: 11, color: C.textSecondary, textAlign: 'center' },

  statsRow: { flexDirection: 'row', gap: 8 },
  statCard: { flex: 1, backgroundColor: C.card, borderRadius: 16, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: C.cardBorder },
  statVal: { fontSize: 18, fontWeight: '900', color: C.textPrimary, letterSpacing: -0.3 },
  statValGreen: { color: C.green },
  statLbl: { fontSize: 8, color: C.textSecondary, marginTop: 3, fontWeight: '700', letterSpacing: 0.4 },

  goLiveBox: { backgroundColor: C.card, borderRadius: 22, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: C.cardBorder, gap: 4 },
  goLiveTitle: { fontSize: 15, fontWeight: '900', color: C.textPrimary, marginTop: 6, marginBottom: 2 },
  goLiveSub: { fontSize: 11, color: C.textSecondary, textAlign: 'center', lineHeight: 17, marginBottom: 14, maxWidth: 240 },
  goLiveBtn: { borderRadius: 14, padding: 14, alignItems: 'center' },
  goLiveBtnTxt: { color: '#fff', fontSize: 13, fontWeight: '800', letterSpacing: 0.2 },
  offlineBtn: { borderWidth: 1, borderColor: C.cardBorder, borderRadius: 20, paddingHorizontal: 18, paddingVertical: 8, marginTop: 4 },

  durationLbl: { fontSize: 10, color: C.textSecondary, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4, marginTop: 4, marginBottom: 8 },
  durationRow: { flexDirection: 'row', gap: 6, marginBottom: 14 },
  durationChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: C.cardBorder, backgroundColor: '#fff' },
  durationChipActive: { backgroundColor: '#e8f5e9', borderColor: C.runnerLight },
  durationChipTxt: { fontSize: 11, color: C.textSecondary, fontWeight: '700' },
  durationChipTxtActive: { color: C.runner },

  declineBtn: { paddingHorizontal: 18, borderWidth: 1, borderColor: '#ffcdd2', borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fdecea' },
  declineBtnTxt: { fontSize: 12, color: '#c62828', fontWeight: '700' },

  chatIconBtn: { width: 28, height: 28, borderRadius: 9, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.border },
  offlineBtnTxt: { fontSize: 12, color: C.textSecondary, fontWeight: '600' },

  newOrderTag: { backgroundColor: '#fff8e1', borderWidth: 1, borderColor: '#ffe082', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start' },
  newOrderTxt: { fontSize: 9, color: '#f57f17', fontWeight: '900', letterSpacing: 0.5 },
  iconBadge: { width: 26, height: 26, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  itemsRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  itemsTxt: { flex: 1, fontSize: 16, fontWeight: '800', color: '#1C1C1C', letterSpacing: -0.2, lineHeight: 20 },
  dropCard: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#E8F5E9', borderRadius: 14, padding: 10, borderWidth: 1, borderColor: '#c8e6c9' },
  dropLbl: { fontSize: 9, fontWeight: '900', color: '#2e7d32', letterSpacing: 0.5, marginBottom: 1 },
  dropTxt: { fontSize: 13, fontWeight: '700', color: '#1C1C1C' },
  navigateBtn: { backgroundColor: '#1A7A4C', borderRadius: 10, paddingVertical: 8, paddingHorizontal: 12 },
  navigateBtnTxt: { fontSize: 11, fontWeight: '800', color: '#fff' },
  tipRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fafafa', borderRadius: 10, padding: 10 },

  // Orderer identity shown on the incoming-order card (items hidden until accepted)
  ordererAvatarTxt: { fontSize: 13, fontWeight: '900', color: '#FB8C00' },
  ordererNameTxt: { fontSize: 14, fontWeight: '800', color: '#1C1C1C' },
  itemCountTxt: { fontSize: 11, color: '#888', fontWeight: '600', marginTop: 1 },

  // Per-item availability checklist on the active-delivery card
  itemsSectionLbl: { fontSize: 9, fontWeight: '900', color: '#888', letterSpacing: 0.5 },
  itemCheckRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fafafa', borderRadius: 10, paddingVertical: 8, paddingHorizontal: 10, gap: 8 },
  itemCheckName: { flex: 1, fontSize: 13, fontWeight: '700', color: '#1C1C1C' },
  itemCheckBtn: { width: 26, height: 26, borderRadius: 8, borderWidth: 1.5, borderColor: '#e8e8e8', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  itemCheckBtnYes: { backgroundColor: '#2e7d32', borderColor: '#2e7d32' },
  itemCheckBtnNo: { backgroundColor: '#c62828', borderColor: '#c62828' },

  // Earnings popup — replaces the old Alert.alert / window.alert "Delivered!" popup
  earnOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  earnCard: {
    backgroundColor: '#fff',
    borderRadius: 24,
    paddingVertical: 28,
    paddingHorizontal: 36,
    alignItems: 'center',
    gap: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  earnCoin: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: C.runner,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 10,
    shadowColor: C.runner,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
  },
  earnTitle: { fontSize: 14, fontWeight: '800', color: C.textSecondary, letterSpacing: 0.3 },
  earnAmount: { fontSize: 32, fontWeight: '900', color: C.runner, letterSpacing: -0.5, marginTop: 2 },
  earnSub: { fontSize: 12, color: C.textSecondary, fontWeight: '600', marginTop: 4 },
});
