// src/screens/AuthScreen.js — Swiggy-style clean white auth

import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  SafeAreaView, KeyboardAvoidingView, Platform,
  ActivityIndicator, ScrollView, Dimensions
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signInWithPopup,
} from 'firebase/auth';
import { auth } from '../firebase/config';
import { createUserProfile, getUserProfile } from '../firebase/db';
import { showAlert } from '../utils/alert';
import { EyeIcon, EyeOffIcon } from '../components/Icons';

const { height } = Dimensions.get('window');
const ORANGE = '#FF5200';
const DEGREES = ['BTech', 'MTech', 'MBA', 'BCA', 'Other'];

export default function AuthScreen() {
  const [tab, setTab] = useState('login');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPw, setShowLoginPw] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [degree, setDegree] = useState('BTech');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [showSignupPw, setShowSignupPw] = useState(false);

  async function handleLogin() {
    if (!loginEmail || !loginPassword) {
      showAlert('Missing fields', 'Please enter your email and password.'); return;
    }
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, loginEmail.trim(), loginPassword);
    } catch (err) {
      showAlert('Login failed', friendlyError(err));
    } finally { setLoading(false); }
  }

  async function handleSignup() {
    if (!name || !phone || !rollNumber || !signupEmail || !signupPassword) {
      showAlert('Missing fields', 'Please fill in all fields.'); return;
    }
    if (signupPassword.length < 6) {
      showAlert('Weak password', 'Use at least 6 characters.'); return;
    }
    setLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, signupEmail.trim(), signupPassword);
      await createUserProfile(cred.user.uid, {
        name: name.trim(), phone: phone.trim(), rollNumber: rollNumber.trim(), degree,
      });
    } catch (err) {
      showAlert('Signup failed', friendlyError(err));
    } finally { setLoading(false); }
  }

  async function handleForgotPassword() {
    if (!loginEmail) {
      showAlert('Enter your email first', 'Type your email above then tap Forgot password again.'); return;
    }
    try {
      await sendPasswordResetEmail(auth, loginEmail.trim());
      showAlert('Email sent', `Check ${loginEmail} for a reset link.`);
    } catch (err) { showAlert('Failed', friendlyError(err)); }
  }

  async function handleGoogleSignIn() {
    setGoogleLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const existing = await getUserProfile(result.user.uid);
      if (!existing) {
        await createUserProfile(result.user.uid, {
          name: result.user.displayName || 'Student',
          phone: result.user.phoneNumber || '',
          rollNumber: '',
          degree: 'BTech',
        });
      }
    } catch (err) {
      if (err.code !== 'auth/popup-closed-by-user') {
        showAlert('Google sign-in failed', friendlyError(err));
      }
    } finally { setGoogleLoading(false); }
  }

  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={s.flex}>
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={s.scroll}>

          {/* TOP BRAND */}
          <View style={s.topBrand}>
            <View style={s.logoRow}>
              <LinearGradient colors={['#FF7A45', '#FF5200']} style={s.logoBox}>
                <Text style={s.logoEmoji}>🛒</Text>
              </LinearGradient>
              <Text style={s.brandName}>Campus<Text style={{ color: ORANGE }}>Cart</Text></Text>
            </View>
            <Text style={s.heroTxt}>
              {tab === 'login' ? 'Welcome back' : 'Join the campus\ndelivery network'}
            </Text>
            <Text style={s.heroSub}>
              {tab === 'login' ? 'Log in to order or earn' : 'Delivered by your classmates'}
            </Text>
          </View>

          {/* FORM */}
          <View style={s.form}>
            {tab === 'login' ? (
              <>
                <Field label="Email address" value={loginEmail} onChange={setLoginEmail} placeholder="your@email.com" keyboard="email-address" />
                <PasswordField label="Password" value={loginPassword} onChange={setLoginPassword} placeholder="Your password" visible={showLoginPw} onToggle={() => setShowLoginPw(v => !v)} />
                <TouchableOpacity onPress={handleForgotPassword} style={s.forgotBtn}>
                  <Text style={s.forgotTxt}>Forgot password?</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Field label="Full name" value={name} onChange={setName} placeholder="Likith Sai" />
                <Field label="Phone number" value={phone} onChange={setPhone} placeholder="+91 98765 43210" keyboard="phone-pad" />
                <Field label="College roll number" value={rollNumber} onChange={setRollNumber} placeholder="21BCS045" />
                <Field label="Email address" value={signupEmail} onChange={setSignupEmail} placeholder="your@email.com" keyboard="email-address" />
                <PasswordField label="Password" value={signupPassword} onChange={setSignupPassword} placeholder="Min 6 characters" visible={showSignupPw} onToggle={() => setShowSignupPw(v => !v)} />
                <View style={s.degreeWrap}>
                  <Text style={s.fieldLabel}>I am a</Text>
                  <View style={s.degreeRow}>
                    {DEGREES.map(d => (
                      <TouchableOpacity key={d} style={[s.degreeChip, degree === d && s.degreeChipActive]} onPress={() => setDegree(d)}>
                        <Text style={[s.degreeChipTxt, degree === d && s.degreeChipTxtActive]}>{d}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </>
            )}

            {/* PRIMARY BUTTON */}
            <TouchableOpacity onPress={tab === 'login' ? handleLogin : handleSignup} disabled={loading} style={s.primaryBtnWrap}>
              <LinearGradient colors={['#FF7A45', '#FF5200']} style={s.primaryBtn} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                {loading
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={s.primaryBtnTxt}>{tab === 'login' ? 'Log in' : 'Create account'}</Text>
                }
              </LinearGradient>
            </TouchableOpacity>

            {/* Google sign-in uses a browser popup, which only works on web —
                hide it on iOS/Android where it would just error out. */}
            {Platform.OS === 'web' && (
              <>
            {/* DIVIDER */}
            <View style={s.divider}>
              <View style={s.divLine} />
              <Text style={s.divTxt}>or</Text>
              <View style={s.divLine} />
            </View>

            {/* GOOGLE */}
            <TouchableOpacity style={s.googleBtn} onPress={handleGoogleSignIn} disabled={googleLoading} activeOpacity={0.8}>
              {googleLoading ? (
                <ActivityIndicator size="small" color="#4285F4" />
              ) : (
                <>
                  <View style={s.gIcon}>
                    <Text style={s.gIconTxt}>G</Text>
                  </View>
                  <Text style={s.googleTxt}>Continue with Google</Text>
                </>
              )}
            </TouchableOpacity>
              </>
            )}
          </View>

          {/* SWITCH TAB */}
          <View style={s.switchRow}>
            <Text style={s.switchTxt}>
              {tab === 'login' ? "New here? " : "Already have an account? "}
            </Text>
            <TouchableOpacity onPress={() => setTab(tab === 'login' ? 'signup' : 'login')}>
              <Text style={s.switchLink}>
                {tab === 'login' ? 'Create account →' : 'Log in →'}
              </Text>
            </TouchableOpacity>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Field({ label, value, onChange, placeholder, keyboard }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={s.fieldWrap}>
      <Text style={s.fieldLabel}>{label}</Text>
      <TextInput
        style={[s.fieldInput, focused && s.fieldInputFocused]}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor="#bbb"
        keyboardType={keyboard || 'default'}
        autoCapitalize="none"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      />
    </View>
  );
}

function PasswordField({ label, value, onChange, placeholder, visible, onToggle }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={s.fieldWrap}>
      <Text style={s.fieldLabel}>{label}</Text>
      <View style={[s.pwRow, focused && s.fieldInputFocused]}>
        <TextInput
          style={s.pwInput}
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor="#bbb"
          secureTextEntry={!visible}
          autoCapitalize="none"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
        <TouchableOpacity onPress={onToggle} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          {visible
            ? <EyeOffIcon size={18} color="#999" />
            : <EyeIcon size={18} color="#999" />
          }
        </TouchableOpacity>
      </View>
    </View>
  );
}

function friendlyError(err) {
  const c = err?.code || '';
  if (c.includes('user-not-found') || c.includes('invalid-credential')) return 'Wrong email or password.';
  if (c.includes('wrong-password')) return 'Incorrect password.';
  if (c.includes('email-already-in-use')) return 'Email already registered.';
  if (c.includes('invalid-email')) return 'Invalid email address.';
  if (c.includes('weak-password')) return 'Password too weak — use 6+ characters.';
  if (c.includes('network')) return 'Network error. Check your connection.';
  return err.message || 'Something went wrong. Try again.';
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingBottom: 40 },
  topBrand: { paddingHorizontal: 24, paddingTop: 32, paddingBottom: 24 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 24 },
  logoBox: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  logoEmoji: { fontSize: 18 },
  brandName: { fontSize: 20, fontWeight: '900', color: '#1C1C1C', letterSpacing: -0.3 },
  heroTxt: { fontSize: 26, fontWeight: '900', color: '#1C1C1C', letterSpacing: -0.5, lineHeight: 32, marginBottom: 6 },
  heroSub: { fontSize: 13, color: '#888', fontWeight: '500' },
  form: { paddingHorizontal: 24, gap: 14 },
  fieldWrap: { gap: 6 },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: '#1C1C1C' },
  fieldInput: { borderWidth: 1.5, borderColor: '#e8e8e8', borderRadius: 12, padding: 13, fontSize: 14, color: '#1C1C1C', backgroundColor: '#fafafa' },
  fieldInputFocused: { borderColor: ORANGE, backgroundColor: '#fff' },
  pwRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: '#e8e8e8', borderRadius: 12, paddingHorizontal: 13, backgroundColor: '#fafafa' },
  pwInput: { flex: 1, paddingVertical: 13, fontSize: 14, color: '#1C1C1C' },
  forgotBtn: { alignSelf: 'flex-end', marginTop: -6 },
  forgotTxt: { fontSize: 13, color: ORANGE, fontWeight: '700' },
  degreeWrap: { gap: 8 },
  degreeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  degreeChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, borderColor: '#e8e8e8', backgroundColor: '#fafafa' },
  degreeChipActive: { backgroundColor: '#fff3ee', borderColor: ORANGE },
  degreeChipTxt: { fontSize: 13, color: '#888', fontWeight: '600' },
  degreeChipTxtActive: { color: ORANGE, fontWeight: '700' },
  primaryBtnWrap: { marginTop: 4 },
  primaryBtn: { borderRadius: 12, padding: 15, alignItems: 'center' },
  primaryBtnTxt: { color: '#fff', fontSize: 15, fontWeight: '800' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  divLine: { flex: 1, height: 1, backgroundColor: '#f0f0f0' },
  divTxt: { fontSize: 12, color: '#bbb', fontWeight: '600' },
  googleBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderWidth: 1.5, borderColor: '#e8e8e8', borderRadius: 12, padding: 13, backgroundColor: '#fff' },
  gIcon: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#4285F4', alignItems: 'center', justifyContent: 'center' },
  gIconTxt: { fontSize: 12, fontWeight: '900', color: '#fff' },
  googleTxt: { fontSize: 14, fontWeight: '700', color: '#1C1C1C' },
  switchRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 28, paddingHorizontal: 24 },
  switchTxt: { fontSize: 13, color: '#888', fontWeight: '500' },
  switchLink: { fontSize: 13, color: ORANGE, fontWeight: '800' },
});
