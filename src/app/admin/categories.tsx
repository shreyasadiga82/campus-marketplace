import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { db } from '@/services/database';
import { Category } from '@/types/marketplace';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

export default function AdminCategoriesScreen() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [adding, setAdding] = useState(false);

  const loadCategories = async () => {
    try {
      const data = await db.getCategories();
      setCategories(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleAddCategory = async () => {
    if (!name.trim()) {
      Alert.alert('Required', 'Please enter a category name');
      return;
    }

    setAdding(true);
    try {
      const slug = name.toLowerCase().replace(/\s+/g, '-');
      await db.createCategory({
        name,
        slug,
        icon: 'shape-outline',
        description,
        display_order: categories.length + 1,
      });

      setName('');
      setDescription('');
      await loadCategories();
      Alert.alert('Category Added', `Category "${name}" is now available in the marketplace.`);
    } catch {
      Alert.alert('Error', 'Failed to add category');
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <LoadingSpinner message="Loading categories..." />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.headerTitle}>Add New Category</Text>
        <Card style={styles.formCard}>
          <Input
            label="Category Name *"
            placeholder="e.g. Lab Equipment & Kits"
            value={name}
            onChangeText={setName}
          />

          <Input
            label="Description"
            placeholder="e.g. Dissection kits, multimeters, breadboards..."
            value={description}
            onChangeText={setDescription}
          />

          <Button
            title="Create Category"
            loading={adding}
            onPress={handleAddCategory}
            style={{ marginTop: 6 }}
          />
        </Card>

        <Text style={styles.sectionTitle}>Existing Categories ({categories.length})</Text>
        <View style={styles.list}>
          {categories.map((c) => (
            <Card key={c.id} style={styles.catCard}>
              <View style={styles.iconCircle}>
                <MaterialCommunityIcons name="shape-outline" size={20} color="#2563EB" />
              </View>
              <View style={styles.catTextCol}>
                <Text style={styles.catName}>{c.name}</Text>
                {c.description ? <Text style={styles.catDesc}>{c.description}</Text> : null}
              </View>
            </Card>
          ))}
        </View>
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
    paddingBottom: 32,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 10,
  },
  formCard: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 10,
  },
  list: {
    gap: 10,
  },
  catCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  catTextCol: {
    flex: 1,
  },
  catName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F2937',
  },
  catDesc: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
});
