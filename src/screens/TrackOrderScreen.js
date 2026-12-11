// src/screens/TrackOrderScreen.js
// Live order status + access to chat + rating prompt once delivered

import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  SafeAreaView, ScrollView, TextInput, ActivityIndicator
} from 'react-native';
import { auth } from '../firebase/config';
import { listenToOrder, cancelOrder, submitRating, markOrderRated } from '../firebase/db';
import { showAlert, confirmAlert } from '../utils/alert';
import { BackIcon, ClockIcon, CheckIcon, TruckIcon, ChatIcon, StarIcon, XIcon } from '../components/Icons';
import TrackingMap from '../components/TrackingMap';

const ORANGE = '#FF5200';

const STEPS = [
  { key: 'pending', label: 'Order placed', Icon: ClockIcon },
  { key: 'accepted', label: 'Runner accepted', Icon: CheckIcon },
  { key: 'picked_up', label: 'On the way', Icon: TruckIcon },
  { key: 'delivered', label: 'Delivered', Icon: CheckIcon },
];

export default function TrackOrderScreen({ navigation, route }) {
  const { orderId, runner, user } = route.params || {};
  const uid = auth.currentUser?.uid;
  const [order, setOrder] = useState(null);
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState('');
  const [submittingRating, setSubmittingRating] = useState(false);
  const [ratedLocally, setRatedLocally] = useState(false);

  useEffect(() => {
    if (!orderId) return;
    const unsub = listenToOrder(orderId, setOrder);
    return () => unsub();
  }, [orderId]);

  const status = order?.status || 'pending';
  const stepIndex = Math.max(0, STEPS.findIndex((s) => s.key === status));
  const isDeclined = status === 'declined';
  const isCancelled = status === 'cancelled';
  const isDelivered = status === 'delivered';
  const alreadyRated = !!order?.rated || ratedLocally;

  async function handleCancel() {
    if (!orderId) return;
    confirmAlert('Cancel order?', 'The runner will be notified.', 'Yes, cancel', async () => {
      try {
        const ok = await cancelOrder(orderId);
        if (!ok) showAlert('Too late to cancel', 'The runner has already accepted this order.');
      } catch (e) {
        showAlert('Failed', 'Could not cancel the order. Please try again.');
      }
    });
  }

  async function handleSubmitRating() {
    if (stars === 0) {
      showAlert('Pick a rating', 'Tap a star to rate your runner.');
      return;
    }
    setSubmittingRating(true);
    try {
      await submitRating(orderId, uid, runner?.uid, stars, comment.trim(), []);
      await markOrderRated(orderId);
      setRatedLocally(true);
    } catch (e) {
      showAlert('Failed', 'Could not submit your rating. Try again.');
    } finally {
      setSubmittingRating(false);
    }
  }

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => navigation.navigate('Main')} style={s.backBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <BackIcon size={20} color="#1C1C1C" />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Track order</Text>
        {!!orderId && (
          <TouchableOpacity
            style={s.chatBtn}
            onPress={() => navigation.navigate('Chat', {
              orderId, otherUid: runner?.uid, itemsText: order?.itemsText,
            })}
          >
            <ChatIcon size={18} color="#1C1C1C" />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
        <Text style={s.orderIdTxt}>ORDER #{orderId?.slice(0, 6).toUpperCase()}</Text>

        {isDeclined ? (
          <View style={s.statusBanner}>
            <XIcon size={22} color="#c62828" />
            <Text style={s.statusBannerTitle}>Runner declined this order</Text>
            <Text style={s.statusBannerSub}>
              {order?.declineReason ? order.declineReason : 'Go back and pick another live runner.'}
            </Text>
            <TouchableOpacity style={s.primaryBtn} onPress={() => navigation.navigate('Main')}>
              <Text style={s.primaryBtnTxt}>Find another runner</Text>
            </TouchableOpacity>
          </View>
        ) : isCancelled ? (
          <View style={s.statusBanner}>
            <XIcon size={22} color="#888" />
            <Text style={s.statusBannerTitle}>Order cancelled</Text>
          </View>
        ) : (
          <View style={s.timeline}>
            {STEPS.map((step, i) => {
              const done = i <= stepIndex;
              const isLast = i === STEPS.length - 1;
              return (
                <View key={step.key} style={s.timelineRow}>
                  <View style={s.timelineLeft}>
                    <View style={[s.stepDot, done && s.stepDotDone]}>
                      <step.Icon size={14} color={done ? '#fff' : '#bbb'} />
                    </View>
                    {!isLast && <View style={[s.stepLine, i < stepIndex && s.stepLineDone]} />}
                  </View>
                  <Text style={[s.stepLabel, done && s.stepLabelDone]}>{step.label}</Text>
                </View>
              );
            })}
          </View>
        )}

        {!!order && (
          <View style={s.summaryCard}>
            {Array.isArray(order.items) && order.items.length > 0 ? (
              <View style={{ gap: 6 }}>
                {order.items.map((item) => {
                  const badge = item.available === true
                    ? { label: 'Available', color: '#2e7d32', bg: '#E8F5E9' }
                    : item.available === false
                    ? { label: 'Not available', color: '#c62828', bg: '#fdecea' }
                    : { label: 'Checking...', color: '#e65100', bg: '#fff3e0' };
                  return (
                    <View key={item.id} style={s.itemStatusRow}>
                      <Text style={s.itemStatusName} numberOfLines={1}>{item.qty}x {item.name}</Text>
                      <View style={[s.itemStatusBadge, { backgroundColor: badge.bg }]}>
                        <Text style={[s.itemStatusBadgeTxt, { color: badge.color }]}>{badge.label}</Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : (
              <Text style={s.summaryItems}>{order.itemsText}</Text>
            )}
            <View style={s.summaryRow}>
              <Text style={s.summaryLbl}>Drop location</Text>
              <Text style={s.summaryVal}>{order.dropLocation}</Text>
            </View>
            <View style={s.summaryRow}>
              <Text style={s.summaryLbl}>Tip</Text>
              <Text style={s.summaryVal}>₹{order.tipAmount} · {order.paymentMode === 'cash' ? 'Cash' : 'UPI'}</Text>
            </View>
          </View>
        )}

        {!isDeclined && !isCancelled && (status === 'accepted' || status === 'picked_up') && (
          <View>
            <Text style={s.sectionLbl}>Live location</Text>
            <TrackingMap runnerUid={runner?.uid} runnerName={runner?.name} />
          </View>
        )}

        {!isDeclined && !isCancelled && status === 'pending' && (
          <TouchableOpacity style={s.cancelBtn} onPress={handleCancel}>
            <Text style={s.cancelBtnTxt}>Cancel order</Text>
          </TouchableOpacity>
        )}

        {isDelivered && !alreadyRated && (
          <View style={s.rateCard}>
            <Text style={s.rateTitle}>Rate your runner</Text>
            <View style={s.starRow}>
              {[1, 2, 3, 4, 5].map((n) => (
                <TouchableOpacity key={n} onPress={() => setStars(n)} hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}>
                  <StarIcon size={28} color={n <= stars ? '#FFB800' : '#e8e8e8'} />
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={s.commentInput}
              placeholder="Add a comment (optional)"
              placeholderTextColor="#bbb"
              value={comment}
              onChangeText={setComment}
              multiline
            />
            <TouchableOpacity onPress={handleSubmitRating} disabled={submittingRating} style={s.primaryBtn}>
              {submittingRating
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={s.primaryBtnTxt}>Submit rating</Text>
              }
            </TouchableOpacity>
          </View>
        )}

        {isDelivered && alreadyRated && (
          <View style={s.statusBanner}>
            <CheckIcon size={22} color="#2e7d32" />
            <Text style={s.statusBannerTitle}>Delivered & rated</Text>
            <Text style={s.statusBannerSub}>Thanks for using CampusCart!</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  backBtn: { padding: 2 },
  headerTitle: { flex: 1, fontSize: 16, fontWeight: '800', color: '#1C1C1C' },
  chatBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: '#f5f5f5', alignItems: 'center', justifyContent: 'center' },
  body: { padding: 16, gap: 16, paddingBottom: 40 },
  orderIdTxt: { fontSize: 11, color: '#aaa', fontWeight: '700', letterSpacing: 0.5 },

  timeline: { backgroundColor: '#fafafa', borderRadius: 18, padding: 18, borderWidth: 1, borderColor: '#f0f0f0' },
  timelineRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  timelineLeft: { alignItems: 'center' },
  stepDot: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#e8e8e8', alignItems: 'center', justifyContent: 'center' },
  stepDotDone: { backgroundColor: ORANGE },
  stepLine: { width: 2, height: 26, backgroundColor: '#e8e8e8', marginVertical: 2 },
  stepLineDone: { backgroundColor: ORANGE },
  stepLabel: { fontSize: 13, color: '#bbb', fontWeight: '600', paddingTop: 6 },
  stepLabelDone: { color: '#1C1C1C', fontWeight: '800' },

  summaryCard: { backgroundColor: '#fff', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#f0f0f0', gap: 8 },
  summaryItems: { fontSize: 14, fontWeight: '800', color: '#1C1C1C' },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryLbl: { fontSize: 11, color: '#888', fontWeight: '600' },
  summaryVal: { fontSize: 11, color: '#1C1C1C', fontWeight: '700' },

  itemStatusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  itemStatusName: { flex: 1, fontSize: 13, fontWeight: '700', color: '#1C1C1C' },
  itemStatusBadge: { borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3 },
  itemStatusBadgeTxt: { fontSize: 10, fontWeight: '800' },

  cancelBtn: { alignItems: 'center', padding: 12 },
  cancelBtnTxt: { fontSize: 12, color: '#c62828', fontWeight: '700' },

  sectionLbl: { fontSize: 10, fontWeight: '800', color: '#888', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 8 },

  statusBanner: { alignItems: 'center', gap: 6, padding: 24, backgroundColor: '#fafafa', borderRadius: 18, borderWidth: 1, borderColor: '#f0f0f0' },
  statusBannerTitle: { fontSize: 15, fontWeight: '800', color: '#1C1C1C', marginTop: 4 },
  statusBannerSub: { fontSize: 12, color: '#888', textAlign: 'center' },

  rateCard: { backgroundColor: '#fff8e1', borderRadius: 18, padding: 18, borderWidth: 1, borderColor: '#ffe082', gap: 12, alignItems: 'center' },
  rateTitle: { fontSize: 15, fontWeight: '800', color: '#1C1C1C' },
  starRow: { flexDirection: 'row', gap: 8 },
  commentInput: { width: '100%', backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#eee', padding: 12, fontSize: 12, color: '#1C1C1C', minHeight: 60 },

  primaryBtn: { backgroundColor: ORANGE, borderRadius: 14, paddingVertical: 13, paddingHorizontal: 24, alignItems: 'center', width: '100%' },
  primaryBtnTxt: { color: '#fff', fontSize: 13, fontWeight: '800' },
});
