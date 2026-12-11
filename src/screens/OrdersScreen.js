// src/screens/OrdersScreen.js — Swiggy-style orders screen

import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, SafeAreaView, ActivityIndicator } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { auth } from '../firebase/config';
import { getOrderHistory } from '../firebase/db';
import { CheckIcon, ClockIcon, TruckIcon, CartIcon } from '../components/Icons';

const ORANGE = '#FF5200';

const STATUS_CONFIG = {
  delivered:  { label: 'Delivered',  color: '#2e7d32', bg: '#e8f5e9', border: '#c8e6c9', Icon: CheckIcon },
  pending:    { label: 'Pending',     color: '#e65100', bg: '#fff3ee', border: '#ffd0c0', Icon: ClockIcon },
  accepted:   { label: 'Accepted',   color: '#1565c0', bg: '#e3f2fd', border: '#bbdefb', Icon: TruckIcon },
  picked_up:  { label: 'On the way', color: '#6a1b9a', bg: '#f3e5f5', border: '#e1bee7', Icon: TruckIcon },
  cancelled:  { label: 'Cancelled',  color: '#c62828', bg: '#fce4e4', border: '#ffcdd2', Icon: ClockIcon },
  declined:   { label: 'Declined',   color: '#c62828', bg: '#fce4e4', border: '#ffcdd2', Icon: ClockIcon },
};

export default function OrdersScreen() {
  const uid = auth.currentUser?.uid;
  const [tab, setTab] = useState('orderer');
  const [orders, setOrders] = useState({ asOrderer: [], asRunner: [] });
  const [loading, setLoading] = useState(true);

  // The tab stays mounted, so reload every time it comes back into focus —
  // otherwise new orders never show up until the app is restarted.
  const isFocused = useIsFocused();

  useEffect(() => {
    if (!uid) { setLoading(false); return; }
    if (!isFocused) return;
    let cancelled = false;
    getOrderHistory(uid)
      .then(data => { if (!cancelled) setOrders(data || { asOrderer: [], asRunner: [] }); })
      .catch((err) => {
        console.log('Order history load error:', err);
        if (!cancelled) setOrders({ asOrderer: [], asRunner: [] });
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [uid, isFocused]);

  const list = tab === 'orderer' ? (orders.asOrderer || []) : (orders.asRunner || []);

  function formatTime(ts) {
    if (!ts) return '';
    try {
      const d = ts.toDate ? ts.toDate() : new Date(ts);
      return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    } catch { return ''; }
  }

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.header}>
        <Text style={s.headerTitle}>My Orders</Text>
        <View style={s.tabRow}>
          <TouchableOpacity style={[s.tabBtn, tab === 'orderer' && s.tabBtnActive]} onPress={() => setTab('orderer')}>
            <Text style={[s.tabTxt, tab === 'orderer' && s.tabTxtActive]}>As Orderer</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[s.tabBtn, tab === 'runner' && s.tabBtnActiveGreen]} onPress={() => setTab('runner')}>
            <Text style={[s.tabTxt, tab === 'runner' && s.tabTxtActiveGreen]}>As Runner</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.body}>
        {loading ? (
          <View style={s.loadingWrap}>
            <ActivityIndicator color={ORANGE} size="large" />
            <Text style={s.loadingTxt}>Loading your orders...</Text>
          </View>
        ) : list.length === 0 ? (
          <View style={s.emptyBox}>
            <CartIcon size={40} color="#ddd" />
            <Text style={s.emptyTitle}>No orders yet</Text>
            <Text style={s.emptySub}>
              {tab === 'orderer' ? 'Place your first order from the home screen' : 'Go live at the canteen to start earning'}
            </Text>
          </View>
        ) : (
          list.map(order => {
            const st = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
            const Icon = st.Icon;
            return (
              <View key={order.id} style={s.orderCard}>
                <View style={s.orderTop}>
                  <Text style={s.orderId}>Order #{order.id?.slice(0, 6).toUpperCase()}</Text>
                  <View style={[s.statusChip, { backgroundColor: st.bg, borderColor: st.border }]}>
                    <Icon size={12} color={st.color} />
                    <Text style={[s.statusTxt, { color: st.color }]}>{st.label}</Text>
                  </View>
                </View>
                <Text style={s.orderItems} numberOfLines={2}>{order.itemsText}</Text>
                <View style={s.orderMeta}>
                  <Text style={s.orderMetaTxt}>{order.dropLocation}</Text>
                  <Text style={s.orderMetaTxt}>{formatTime(order.createdAt)}</Text>
                </View>
                <View style={s.orderFooter}>
                  {order.status === 'delivered' ? (
                    <View style={s.tipChip}>
                      <Text style={s.tipTxt}>{tab === 'orderer' ? 'Tip paid' : 'Tip earned'}: ₹{order.tipAmount}</Text>
                    </View>
                  ) : (
                    <View style={s.payChip}>
                      <Text style={s.payTxt}>Tip: ₹{order.tipAmount}</Text>
                    </View>
                  )}
                  <View style={s.payChip}>
                    <Text style={s.payTxt}>{order.paymentMode === 'cash' ? 'Cash' : 'UPI'}</Text>
                  </View>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  header: { backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f5f5f5', padding: 16, gap: 12 },
  headerTitle: { fontSize: 22, fontWeight: '900', color: '#1C1C1C', letterSpacing: -0.5 },
  tabRow: { flexDirection: 'row', backgroundColor: '#f5f5f5', borderRadius: 12, padding: 3 },
  tabBtn: { flex: 1, paddingVertical: 9, alignItems: 'center', borderRadius: 9 },
  tabBtnActive: { backgroundColor: '#fff3ee', borderWidth: 1, borderColor: '#ffd0c0' },
  tabBtnActiveGreen: { backgroundColor: '#e8f5e9', borderWidth: 1, borderColor: '#c8e6c9' },
  tabTxt: { fontSize: 13, fontWeight: '700', color: '#aaa' },
  tabTxtActive: { color: ORANGE },
  tabTxtActiveGreen: { color: '#2e7d32' },
  body: { padding: 16, gap: 12, paddingBottom: 32 },
  loadingWrap: { alignItems: 'center', paddingTop: 60, gap: 12 },
  loadingTxt: { fontSize: 13, color: '#888', fontWeight: '500' },
  emptyBox: { backgroundColor: '#fafafa', borderRadius: 20, padding: 40, alignItems: 'center', borderWidth: 1, borderColor: '#f0f0f0', gap: 10, marginTop: 20 },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: '#1C1C1C' },
  emptySub: { fontSize: 13, color: '#aaa', textAlign: 'center', lineHeight: 18 },
  orderCard: { backgroundColor: '#fff', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#f0f0f0', gap: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8 },
  orderTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderId: { fontSize: 12, fontWeight: '800', color: '#888' },
  statusChip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1 },
  statusTxt: { fontSize: 11, fontWeight: '800' },
  orderItems: { fontSize: 14, fontWeight: '700', color: '#1C1C1C', lineHeight: 20 },
  orderMeta: { gap: 3 },
  orderMetaTxt: { fontSize: 11, color: '#888', fontWeight: '500' },
  orderFooter: { flexDirection: 'row', gap: 8, paddingTop: 6, borderTopWidth: 1, borderTopColor: '#f5f5f5' },
  tipChip: { backgroundColor: '#e8f5e9', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: '#c8e6c9' },
  tipTxt: { fontSize: 11, color: '#2e7d32', fontWeight: '700' },
  payChip: { backgroundColor: '#fafafa', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: '#f0f0f0' },
  payTxt: { fontSize: 11, color: '#888', fontWeight: '600' },
});
