// src/screens/ChatScreen.js
// Simple in-app chat tied to a single order

import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  SafeAreaView, KeyboardAvoidingView, Platform, ScrollView
} from 'react-native';
import { auth } from '../firebase/config';
import { sendMessage, listenToMessages, getUserProfile } from '../firebase/db';
import { BackIcon, SendIcon } from '../components/Icons';

const ORANGE = '#FF5200';

export default function ChatScreen({ navigation, route }) {
  const { orderId, otherUid, itemsText } = route.params || {};
  const uid = auth.currentUser?.uid;
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [otherName, setOtherName] = useState('');
  const scrollRef = useRef(null);

  useEffect(() => {
    if (!orderId) return;
    const unsub = listenToMessages(orderId, setMessages);
    return () => unsub();
  }, [orderId]);

  useEffect(() => {
    if (!otherUid) return;
    getUserProfile(otherUid).then((p) => setOtherName(p?.name || 'them')).catch(() => {});
  }, [otherUid]);

  useEffect(() => {
    if (scrollRef.current) {
      setTimeout(() => scrollRef.current.scrollToEnd({ animated: true }), 100);
    }
  }, [messages.length]);

  async function handleSend() {
    const trimmed = text.trim();
    if (!trimmed || !orderId || !uid) return;
    setText('');
    try {
      await sendMessage(orderId, uid, trimmed);
    } catch (e) {
      // put the text back so the user doesn't lose it
      setText(trimmed);
    }
  }

  function formatTime(ts) {
    if (!ts) return '';
    try {
      const d = ts.toDate ? ts.toDate() : new Date(ts);
      return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    } catch { return ''; }
  }

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <BackIcon size={20} color="#1C1C1C" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerName}>{otherName || 'Order chat'}</Text>
          {!!itemsText && <Text style={s.headerSub} numberOfLines={1}>{itemsText}</Text>}
        </View>
      </View>

      <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={s.msgList}
          showsVerticalScrollIndicator={false}
        >
          {messages.length === 0 ? (
            <View style={s.emptyBox}>
              <Text style={s.emptyTxt}>No messages yet. Say hi and confirm the order details.</Text>
            </View>
          ) : (
            messages.map((m) => {
              const mine = m.senderUid === uid;
              return (
                <View key={m.id} style={[s.bubbleRow, mine ? s.bubbleRowMine : s.bubbleRowTheirs]}>
                  <View style={[s.bubble, mine ? s.bubbleMine : s.bubbleTheirs]}>
                    <Text style={[s.bubbleTxt, mine && s.bubbleTxtMine]}>{m.text}</Text>
                  </View>
                  <Text style={s.bubbleTime}>{formatTime(m.sentAt)}</Text>
                </View>
              );
            })
          )}
        </ScrollView>

        <View style={s.inputRow}>
          <TextInput
            style={s.input}
            value={text}
            onChangeText={setText}
            placeholder="Type a message..."
            placeholderTextColor="#bbb"
            multiline
          />
          <TouchableOpacity onPress={handleSend} style={s.sendBtn} disabled={!text.trim()}>
            <SendIcon size={16} color="#fff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  backBtn: { padding: 2 },
  headerName: { fontSize: 15, fontWeight: '800', color: '#1C1C1C' },
  headerSub: { fontSize: 11, color: '#888', marginTop: 1, fontWeight: '500' },
  msgList: { padding: 16, gap: 10, flexGrow: 1 },
  emptyBox: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
  emptyTxt: { fontSize: 12, color: '#aaa', textAlign: 'center', maxWidth: 240, lineHeight: 18 },
  bubbleRow: { maxWidth: '78%', gap: 2 },
  bubbleRowMine: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  bubbleRowTheirs: { alignSelf: 'flex-start', alignItems: 'flex-start' },
  bubble: { borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10 },
  bubbleMine: { backgroundColor: ORANGE, borderBottomRightRadius: 4 },
  bubbleTheirs: { backgroundColor: '#f5f5f5', borderBottomLeftRadius: 4 },
  bubbleTxt: { fontSize: 13, color: '#1C1C1C', lineHeight: 18 },
  bubbleTxtMine: { color: '#fff' },
  bubbleTime: { fontSize: 9, color: '#bbb', fontWeight: '600', marginHorizontal: 4 },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: '#f0f0f0' },
  input: { flex: 1, backgroundColor: '#f5f5f5', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10, fontSize: 13, color: '#1C1C1C', maxHeight: 100 },
  sendBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: ORANGE, alignItems: 'center', justifyContent: 'center' },
});
