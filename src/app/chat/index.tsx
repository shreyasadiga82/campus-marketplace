import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import { router } from 'expo-router';
import { db } from '@/services/database';
import { Conversation } from '@/types/marketplace';
import { useAuthStore } from '@/store/authStore';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

export default function ChatListScreen() {
  const { user } = useAuthStore();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      db.getConversations(user.id)
        .then((convs) => {
          setConversations(convs);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [user]);

  if (loading) {
    return (
      <View style={styles.center}>
        <LoadingSpinner message="Loading messages..." />
      </View>
    );
  }

  if (conversations.length === 0) {
    return (
      <View style={styles.container}>
        <EmptyState
          iconName="chat-outline"
          title="No messages yet"
          description="When you reach out to sellers or receive queries about your listings, chats will appear here."
          actionTitle="Browse Marketplace"
          onAction={() => router.push('/(tabs)/search')}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {conversations.map((conv) => {
          const avatarUrl =
            conv.other_user?.avatar_url ||
            'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80';

          return (
            <TouchableOpacity
              key={conv.id}
              activeOpacity={0.8}
              onPress={() => router.push(`/chat/${conv.id}`)}>
              <Card style={styles.convCard}>
                <Image source={{ uri: avatarUrl }} style={styles.avatar} />
                <View style={styles.textCol}>
                  <View style={styles.topRow}>
                    <Text style={styles.name}>{conv.other_user?.full_name || 'Student'}</Text>
                    {conv.last_message_time && (
                      <Text style={styles.time}>
                        {new Date(conv.last_message_time).toLocaleDateString()}
                      </Text>
                    )}
                  </View>

                  {conv.listing_title && (
                    <Text numberOfLines={1} style={styles.listingTag}>
                      🏷️ {conv.listing_title}
                    </Text>
                  )}

                  <Text numberOfLines={1} style={styles.lastMsg}>
                    {conv.last_message || 'No messages yet'}
                  </Text>
                </View>
              </Card>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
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
  content: {
    padding: 16,
  },
  convCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    padding: 12,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#E5E7EB',
  },
  textCol: {
    flex: 1,
    marginLeft: 12,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  time: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  listingTag: {
    fontSize: 12,
    color: '#2563EB',
    fontWeight: '500',
    marginTop: 2,
  },
  lastMsg: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 3,
  },
});
