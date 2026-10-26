import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { db } from '@/services/database';
import { Message, Conversation } from '@/types/marketplace';
import { useAuthStore } from '@/store/authStore';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

export default function ChatDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuthStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [conv, setConv] = useState<Conversation | null>(null);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const scrollViewRef = useRef<any>(null);

  useEffect(() => {
    if (id && user) {
      Promise.all([
        db.getMessages(id),
        db.getConversations(user.id),
      ])
        .then(([msgs, convs]) => {
          setMessages(msgs);
          const found = convs.find((c) => c.id === id);
          if (found) setConv(found);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [id, user]);

  const handleSend = async () => {
    if (!inputText.trim() || !id) return;
    const textToSend = inputText.trim();
    setInputText('');

    try {
      const newMsg = await db.sendMessage(id, textToSend);
      setMessages((prev) => [...prev, newMsg]);
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch (e) {
      console.error('Failed to send message:', e);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <LoadingSpinner message="Opening chat..." />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      style={styles.container}>
      {/* Product Reference Banner */}
      {conv?.listing_title && (
        <View style={styles.productBanner}>
          <MaterialCommunityIcons name="tag-outline" size={16} color="#2563EB" />
          <Text numberOfLines={1} style={styles.productBannerTitle}>
            {conv.listing_title}
          </Text>
          {conv.listing_price && (
            <Text style={styles.productBannerPrice}>₹{conv.listing_price.toLocaleString()}</Text>
          )}
        </View>
      )}

      {/* Messages Scroll Area */}
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.messagesContainer}
        onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: false })}>
        {messages.map((msg) => {
          const isMe = user && msg.sender_id === user.id;
          return (
            <View
              key={msg.id}
              style={[styles.messageRow, isMe ? styles.myMessageRow : styles.otherMessageRow]}>
              <View style={[styles.bubble, isMe ? styles.myBubble : styles.otherBubble]}>
                <Text style={[styles.bubbleText, isMe ? styles.myBubbleText : styles.otherBubbleText]}>
                  {msg.content}
                </Text>
                <Text style={[styles.bubbleTime, isMe ? styles.myBubbleTime : styles.otherBubbleTime]}>
                  {new Date(msg.created_at).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
              </View>
            </View>
          );
        })}
      </ScrollView>

      {/* Message Input Bar */}
      <View style={styles.inputBar}>
        <TextInput
          placeholder="Type a message or discuss meetup..."
          placeholderTextColor="#9CA3AF"
          value={inputText}
          onChangeText={setInputText}
          style={styles.input}
          multiline
        />
        <TouchableOpacity
          onPress={handleSend}
          disabled={!inputText.trim()}
          style={[styles.sendBtn, !inputText.trim() && styles.sendBtnDisabled]}>
          <MaterialCommunityIcons name="send" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  productBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#DBEAFE',
    gap: 8,
  },
  productBannerTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#1E3A8A',
  },
  productBannerPrice: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2563EB',
  },
  messagesContainer: {
    padding: 16,
    gap: 10,
  },
  messageRow: {
    flexDirection: 'row',
  },
  myMessageRow: {
    justifyContent: 'flex-end',
  },
  otherMessageRow: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
  },
  myBubble: {
    backgroundColor: '#2563EB',
    borderBottomRightRadius: 4,
  },
  otherBubble: {
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  bubbleText: {
    fontSize: 14,
    lineHeight: 20,
  },
  myBubbleText: {
    color: '#FFFFFF',
  },
  otherBubbleText: {
    color: '#1F2937',
  },
  bubbleTime: {
    fontSize: 10,
    alignSelf: 'flex-end',
    marginTop: 4,
  },
  myBubbleTime: {
    color: 'rgba(255,255,255,0.7)',
  },
  otherBubbleTime: {
    color: '#9CA3AF',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    color: '#111827',
    maxHeight: 100,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: '#9CA3AF',
  },
});
