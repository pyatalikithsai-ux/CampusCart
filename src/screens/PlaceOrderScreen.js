// src/screens/PlaceOrderScreen.js
// Orderer places a request to a specific runner

import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, SafeAreaView, ScrollView,
  KeyboardAvoidingView, Platform, ActivityIndicator
} from 'react-native';
import * as Location from 'expo-location';
import { createOrder } from '../firebase/db';
import { showAlert } from '../utils/alert';
import { colors, fonts, radius, shadow } from '../utils/theme';
import { XIconOutline } from '../components/Icons';

const TIP_OPTIONS = [10, 15, 20, 30];

// Quantity is always at least 1 (blank or 0 becomes 1)
const qtyOf = (it) => Math.max(1, parseInt(it.qty, 10) || 1);

function makeItemId() {
  return `${Date.now()}-${Math.floor(Math.random() * 100000)}`;
}

export default function PlaceOrderScreen({ navigation, route }) {
  const { runner, user, prefillItems } = route.params;
  const [items, setItems] = useState(() => {
    // Back-compat: older flows (e.g. "order again") may still pass a comma-separated string
    if (prefillItems && typeof prefillItems === 'string') {
      return prefillItems.split(',').map((t) => t.trim()).filter(Boolean).map((name) => ({
        id: makeItemId(), name, qty: '1',
      }));
    }
    return [{ id: makeItemId(), name: '', qty: '1' }];
  });
  const [dropLocation, setDropLocation] = useState('');
  const [dropCoords, setDropCoords] = useState(null); // { lat, lng } | null — precise pin for the runner's directions
  const [tip, setTip] = useState(15);
  const [paymentMode, setPaymentMode] = useState('cash');
  const [loading, setLoading] = useState(false);

  // Quietly grab the orderer's current GPS position so the runner gets a
  // precise "navigate here" pin, not just the free-text description.
  // Never blocks the form — if permission is denied or it fails, the
  // runner just falls back to a text-search of dropLocation.
  useEffect(() => {
    (async () => {
      try {
        // Ask here (not just check) — otherwise first-time orderers never get
        // prompted, and the runner only gets the typed address, not a map pin.
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') return;
        const loc = await Location.getCurrentPositionAsync({});
        setDropCoords({ lat: loc.coords.latitude, lng: loc.coords.longitude });
      } catch (e) {
        // silent — dropLocation text still works as a fallback
      }
    })();
  }, []);

  function addItemRow() {
    setItems((prev) => [...prev, { id: makeItemId(), name: '', qty: '1' }]);
  }

  function removeItemRow(id) {
    setItems((prev) => (prev.length === 1 ? prev : prev.filter((it) => it.id !== id)));
  }

  function updateItem(id, field, value) {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, [field]: value } : it)));
  }

  const validItems = items.filter((it) => it.name.trim());
  const itemsText = validItems.map((it) => `${qtyOf(it)}x ${it.name.trim()}`).join(', ');

  async function handlePlaceOrder() {
    if (validItems.length === 0) {
      showAlert('What do you want?', 'Add at least one item you need.');
      return;
    }
    if (!dropLocation.trim()) {
      showAlert('Drop location?', 'Tell the runner where to deliver.');
      return;
    }
    setLoading(true);
    try {
      const orderId = await createOrder(user.uid, runner.uid, {
        items: validItems.map((it) => ({ id: it.id, name: it.name.trim(), qty: String(qtyOf(it)) })),
        itemsText,
        ordererName: user.name,
        dropLocation,
        dropLat: dropCoords?.lat ?? null,
        dropLng: dropCoords?.lng ?? null,
        tipAmount: tip,
        paymentMode,
      });
      navigation.replace('TrackOrder', { orderId, runner, user });
    } catch (err) {
      showAlert('Failed', 'Could not place order. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={s.flex}
      >
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* HEADER */}
          <View style={s.header}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
              <Text style={s.backText}>← Back</Text>
            </TouchableOpacity>
            <Text style={s.title}>Place Order</Text>
            <Text style={s.sub}>Runner: {runner.name} · {runner.zoneName}</Text>
          </View>

          <View style={s.body}>
            {/* RUNNER CARD */}
            <View style={s.runnerCard}>
              <View style={s.avatar}>
                <Text style={s.avatarText}>{runner.name?.[0]?.toUpperCase()}</Text>
              </View>
              <View style={s.runnerInfo}>
                <Text style={s.runnerName}>{runner.name}</Text>
                <Text style={s.runnerDetail}>
                  ⭐ {runner.rating || 'New'} · {runner.zoneName} · Leaves in ~20 min
                </Text>
              </View>
              <View style={s.selectedBadge}>
                <Text style={s.selectedText}>Selected</Text>
              </View>
            </View>

            {/* ITEMS */}
            <View style={s.fieldGroup}>
              <Text style={s.fieldLabel}>What do you want?</Text>
              {items.map((item, idx) => (
                <View key={item.id} style={s.itemRow}>
                  <TextInput
                    style={[s.input, s.itemNameInput]}
                    value={item.name}
                    onChangeText={(v) => updateItem(item.id, 'name', v)}
                    placeholder={`Item ${idx + 1}, e.g. Samosa`}
                    placeholderTextColor={colors.textLight}
                  />
                  <TextInput
                    style={[s.input, s.itemQtyInput]}
                    value={item.qty}
                    onChangeText={(v) => updateItem(item.id, 'qty', v.replace(/[^0-9]/g, ''))}
                    placeholder="1"
                    placeholderTextColor={colors.textLight}
                    keyboardType="number-pad"
                  />
                  {items.length > 1 && (
                    <TouchableOpacity onPress={() => removeItemRow(item.id)} style={s.itemRemoveBtn}>
                      <XIconOutline size={16} color={colors.textLight} />
                    </TouchableOpacity>
                  )}
                </View>
              ))}
              <TouchableOpacity onPress={addItemRow} style={s.addItemBtn}>
                <Text style={s.addItemBtnTxt}>+ Add another item</Text>
              </TouchableOpacity>
              <Text style={s.tipNote}>
                Listing items separately lets your runner mark exactly what's in stock.
              </Text>
            </View>

            {/* DROP LOCATION */}
            <View style={s.fieldGroup}>
              <Text style={s.fieldLabel}>Drop location</Text>
              <TextInput
                style={s.input}
                value={dropLocation}
                onChangeText={setDropLocation}
                placeholder="e.g. AB2 Block, Room 301, 3rd Floor"
                placeholderTextColor={colors.textLight}
              />
            </View>

            {/* TIP */}
            <View style={s.fieldGroup}>
              <Text style={s.fieldLabel}>Delivery tip</Text>
              <View style={s.tipRow}>
                {TIP_OPTIONS.map((t) => (
                  <TouchableOpacity
                    key={t}
                    style={[s.tipChip, tip === t && s.tipChipActive]}
                    onPress={() => setTip(t)}
                  >
                    <Text style={[s.tipText, tip === t && s.tipTextActive]}>₹{t}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={s.tipNote}>
                A fair tip motivates runners to accept your order faster 💪
              </Text>
            </View>

            {/* PAYMENT */}
            <View style={s.fieldGroup}>
              <Text style={s.fieldLabel}>Payment method</Text>
              <View style={s.payRow}>
                {[
                  { key: 'cash', label: '💵 Cash' },
                  { key: 'upi', label: '📱 UPI' },
                ].map((p) => (
                  <TouchableOpacity
                    key={p.key}
                    style={[s.payChip, paymentMode === p.key && s.payChipActive]}
                    onPress={() => setPaymentMode(p.key)}
                  >
                    <Text style={[s.payText, paymentMode === p.key && s.payTextActive]}>
                      {p.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* SUMMARY */}
            <View style={s.summaryCard}>
              <Text style={s.summaryTitle}>Order summary</Text>
              <View style={s.summaryRow}>
                <Text style={s.summaryLabel}>Items</Text>
                <Text style={s.summaryValue} numberOfLines={1}>
                  {itemsText || '—'}
                </Text>
              </View>
              <View style={s.summaryRow}>
                <Text style={s.summaryLabel}>Tip to runner</Text>
                <Text style={s.summaryValue}>₹{tip}</Text>
              </View>
              <View style={s.summaryRow}>
                <Text style={s.summaryLabel}>Payment</Text>
                <Text style={s.summaryValue}>{paymentMode === 'cash' ? 'Cash on delivery' : 'UPI'}</Text>
              </View>
            </View>

            {/* SUBMIT */}
            <TouchableOpacity
              style={s.submitBtn}
              onPress={handlePlaceOrder}
              disabled={loading}
            >
              {loading
                ? <ActivityIndicator color="#fff" />
                : <Text style={s.submitText}>Send order request 🛵</Text>
              }
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: { backgroundColor: colors.orderer, padding: 16, paddingTop: 8 },
  backBtn: { marginBottom: 8 },
  backText: { color: 'rgba(255,255,255,0.75)', fontSize: 13 },
  title: { fontSize: 18, ...fonts.bold, color: '#fff' },
  sub: { fontSize: 11, color: 'rgba(255,255,255,0.65)', marginTop: 2 },
  body: { padding: 16, gap: 14 },
  runnerCard: { backgroundColor: '#fff', borderRadius: radius.lg, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1.5, borderColor: colors.orderer, ...shadow.card },
  avatar: { width: 36, height: 36, backgroundColor: colors.ordererBg, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 15, ...fonts.bold, color: colors.orderer },
  runnerInfo: { flex: 1 },
  runnerName: { fontSize: 13, ...fonts.semibold, color: colors.textPrimary },
  runnerDetail: { fontSize: 11, color: colors.textSecondary, marginTop: 1 },
  selectedBadge: { backgroundColor: colors.ordererBg, borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 3 },
  selectedText: { fontSize: 10, color: colors.orderer, ...fonts.bold },
  fieldGroup: { gap: 5 },
  fieldLabel: { fontSize: 11, color: colors.orderer, ...fonts.bold, textTransform: 'uppercase', letterSpacing: 0.5 },
  input: { backgroundColor: '#fff', borderWidth: 1.5, borderColor: colors.cardBorder, borderRadius: radius.md, padding: 11, fontSize: 13, color: colors.textPrimary },
  inputMulti: { height: 72, textAlignVertical: 'top' },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  itemNameInput: { flex: 1 },
  itemQtyInput: { width: 56, textAlign: 'center' },
  itemRemoveBtn: { width: 32, height: 32, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  addItemBtn: { alignSelf: 'flex-start', paddingVertical: 6, paddingHorizontal: 2 },
  addItemBtnTxt: { fontSize: 12, color: colors.orderer, ...fonts.bold },
  tipRow: { flexDirection: 'row', gap: 8 },
  tipChip: { flex: 1, paddingVertical: 10, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.cardBorder, backgroundColor: '#fff', alignItems: 'center' },
  tipChipActive: { backgroundColor: colors.orderer, borderColor: colors.orderer },
  tipText: { fontSize: 13, color: colors.orderer, ...fonts.bold },
  tipTextActive: { color: '#fff' },
  tipNote: { fontSize: 11, color: colors.textSecondary, marginTop: 4 },
  payRow: { flexDirection: 'row', gap: 8 },
  payChip: { flex: 1, paddingVertical: 10, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.cardBorder, backgroundColor: '#fff', alignItems: 'center' },
  payChipActive: { backgroundColor: colors.ordererBg, borderColor: colors.orderer },
  payText: { fontSize: 13, color: colors.textSecondary, ...fonts.medium },
  payTextActive: { color: colors.orderer, ...fonts.bold },
  summaryCard: { backgroundColor: '#fff', borderRadius: radius.lg, padding: 14, borderWidth: 1, borderColor: colors.cardBorder, gap: 8 },
  summaryTitle: { fontSize: 12, ...fonts.bold, color: colors.textPrimary, marginBottom: 2 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryLabel: { fontSize: 12, color: colors.textSecondary },
  summaryValue: { fontSize: 12, ...fonts.semibold, color: colors.textPrimary, maxWidth: '60%', textAlign: 'right' },
  submitBtn: { backgroundColor: colors.orderer, borderRadius: radius.lg, padding: 15, alignItems: 'center' },
  submitText: { color: '#fff', fontSize: 15, ...fonts.bold },
});
