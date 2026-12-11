// src/screens/ProfileScreen.js
import React from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, SafeAreaView
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase/config';
import { showAlert, confirmAlert } from '../utils/alert';
import {
  StarIcon, CartIcon, TruckIcon, WalletIcon,
  PinIcon, CardIcon, BellIcon, HelpIcon, DocIcon,
  LogoutIcon, TrophyIcon, CheckIcon,
} from '../components/Icons';

const ORANGE = '#FF5200';

const C = {
  bg: '#fff',
  card: '#FFFFFF',
  cardBorder: '#f0f0f0',
  textPrimary: '#1C1C1C',
  textSecondary: '#888',
  textMuted: '#bbb',
  orderer: ORANGE,
  green: '#2e7d32',
  surface: '#fafafa',
  border: '#f0f0f0',
  danger: '#e53935',
};

const MENU_ITEMS = [
  { Icon: PinIcon, label: 'Saved locations', sub: 'Home, Hostel, Classes' },
  { Icon: CardIcon, label: 'Payment methods', sub: 'UPI, Cash preferences' },
  { Icon: BellIcon, label: 'Notifications', sub: 'Order alerts, runner updates' },
  { Icon: StarIcon, label: 'My ratings', sub: 'See what others say about you' },
  { Icon: HelpIcon, label: 'Help & Support', sub: 'FAQs, report an issue' },
  { Icon: DocIcon, label: 'Terms & Privacy', sub: 'Legal stuff' },
];

export default function ProfileScreen({ user }) {
  function doSignOut() {
    signOut(auth).catch(() => {
      showAlert('Error', 'Could not log out. Please try again.');
    });
  }

  function handleLogout() {
    confirmAlert(
      'Log out?',
      'You will need to log back in to use CampusCart.',
      'Log out',
      doSignOut
    );
  }

  const firstName = user?.name?.split(' ')[0] || 'Student';
  const lastName = user?.name?.split(' ').slice(1).join(' ') || '';
  const deliveryProgress = Math.min(((user?.totalDeliveries || 0) / 15) * 100, 100);

  return (
    <View style={s.root}>
      <SafeAreaView style={s.safe}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.body}>

          {/* PROFILE HEADER */}
          <View style={s.profileHeader}>
            <LinearGradient colors={['#FF7A45', '#FF5200', '#CC3E00']} style={s.bigAvatar}>
              <Text style={s.bigAvatarTxt}>{user?.name?.[0] || 'S'}</Text>
            </LinearGradient>
            <Text style={s.profileName}>
              {firstName}{lastName ? ' ' : ''}
              <Text style={s.nameAccent}>{lastName}</Text>
            </Text>
            <Text style={s.profileSub}>
              {user?.rollNumber || '—'} · {user?.degree || 'BTech'} · {user?.college || 'My College'}
            </Text>
            <View style={s.ratingRow}>
              <View style={s.ratingChip}>
                <StarIcon size={12} color="#FFB800" />
                <Text style={s.ratingTxt}>{user?.rating || '—'} rating</Text>
              </View>
              <View style={s.verifiedChip}>
                <CheckIcon size={12} color={C.green} />
                <Text style={s.verifiedTxt}>Verified</Text>
              </View>
            </View>
          </View>

          {/* STATS */}
          <View style={s.statsRow}>
            {[
              { val: user?.totalOrders || 0, lbl: 'Orders', Icon: CartIcon },
              { val: user?.totalDeliveries || 0, lbl: 'Trips', Icon: TruckIcon },
              { val: `₹${user?.tipsEarned || 0}`, lbl: 'Earned', Icon: WalletIcon },
            ].map((stat, i) => (
              <View key={i} style={s.statCard}>
                <stat.Icon size={20} color={ORANGE} />
                <Text style={s.statVal}>{stat.val}</Text>
                <Text style={s.statLbl}>{stat.lbl}</Text>
              </View>
            ))}
          </View>

          {/* BADGE */}
          <View style={s.badgeCard}>
            <View style={s.badgeLeft}>
              <TrophyIcon size={26} color="#FFB800" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.badgeTitle}>Top Runner Badge</Text>
              <Text style={s.badgeSub}>Complete {Math.max(0, 15 - (user?.totalDeliveries || 0))} more trips to reach Elite</Text>
              <View style={s.badgeBar}>
                <View style={[s.badgeBarFill, { width: `${deliveryProgress}%` }]} />
              </View>
            </View>
          </View>

          {/* MENU */}
          <View style={s.menuSection}>
            {MENU_ITEMS.map((item, i) => (
              <TouchableOpacity
                key={i}
                style={[s.menuItem, i === MENU_ITEMS.length - 1 && { borderBottomWidth: 0 }]}
                activeOpacity={0.7}
              >
                <View style={s.menuIconBox}>
                  <item.Icon size={16} color={C.textPrimary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.menuLabel}>{item.label}</Text>
                  <Text style={s.menuSub}>{item.sub}</Text>
                </View>
                <Text style={s.menuArrow}>›</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* LOGOUT — fixed */}
          <TouchableOpacity style={s.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
            <LogoutIcon size={16} color={C.danger} />
            <Text style={s.logoutTxt}>Log out</Text>
          </TouchableOpacity>

          <Text style={s.version}>CampusCart v1.0</Text>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  safe: { flex: 1 },
  body: { padding: 16, paddingBottom: 40, gap: 14 },
  profileHeader: { alignItems: 'center', paddingVertical: 20 },
  bigAvatar: { width: 80, height: 80, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 14, shadowColor: ORANGE, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.25, shadowRadius: 16, elevation: 8 },
  bigAvatarTxt: { fontSize: 34, fontWeight: '900', color: '#fff' },
  profileName: { fontSize: 22, fontWeight: '900', color: C.textPrimary, letterSpacing: -0.5, marginBottom: 4 },
  nameAccent: { color: ORANGE },
  profileSub: { fontSize: 11, color: C.textSecondary, fontWeight: '500', marginBottom: 12, textAlign: 'center' },
  ratingRow: { flexDirection: 'row', gap: 8 },
  ratingChip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#fff8e1', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5, borderWidth: 1, borderColor: '#ffe082' },
  ratingTxt: { fontSize: 11, color: '#c98a00', fontWeight: '700' },
  verifiedChip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#e8f5e9', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5, borderWidth: 1, borderColor: '#c8e6c9' },
  verifiedTxt: { fontSize: 11, color: C.green, fontWeight: '700' },
  statsRow: { flexDirection: 'row', gap: 8 },
  statCard: { flex: 1, backgroundColor: C.card, borderRadius: 16, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: C.cardBorder, gap: 4 },
  statVal: { fontSize: 18, fontWeight: '900', color: C.textPrimary, letterSpacing: -0.3 },
  statLbl: { fontSize: 9, color: C.textSecondary, fontWeight: '700', letterSpacing: 0.3 },
  badgeCard: { backgroundColor: '#fff8e1', borderRadius: 18, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: '#ffe082' },
  badgeLeft: { width: 48, height: 48, backgroundColor: '#fff3d1', borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  badgeTitle: { fontSize: 13, fontWeight: '800', color: C.textPrimary, marginBottom: 3 },
  badgeSub: { fontSize: 10, color: C.textSecondary, marginBottom: 8, fontWeight: '500' },
  badgeBar: { height: 4, backgroundColor: '#f0e0b8', borderRadius: 2, overflow: 'hidden' },
  badgeBarFill: { height: '100%', backgroundColor: '#FFB800', borderRadius: 2 },
  menuSection: { backgroundColor: C.card, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: C.cardBorder },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderBottomWidth: 1, borderBottomColor: C.cardBorder },
  menuIconBox: { width: 36, height: 36, backgroundColor: C.surface, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.border },
  menuLabel: { fontSize: 13, fontWeight: '700', color: C.textPrimary, marginBottom: 1 },
  menuSub: { fontSize: 10, color: C.textSecondary, fontWeight: '500' },
  menuArrow: { fontSize: 18, color: C.textMuted },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#fdecea', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#ffcdd2' },
  logoutTxt: { fontSize: 14, fontWeight: '800', color: C.danger },
  version: { textAlign: 'center', fontSize: 11, color: C.textMuted, fontWeight: '500' },
});
