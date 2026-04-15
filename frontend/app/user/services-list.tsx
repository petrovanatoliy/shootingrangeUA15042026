import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import axios from 'axios';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

const COLORS = {
  primary: '#202447',
  secondary: '#193B89',
  accent: '#6379C2',
  light: '#CAD2F6',
  white: '#FFFFFF',
  success: '#4ECDC4',
  warm: '#5A3E40',
};

interface Service {
  id: string;
  name: string;
  description: string;
  price_uah: number;
  is_visible: boolean;
  has_time_selection: boolean;
  has_duration_selection: boolean;
  has_master_selection: boolean;
  is_rental: boolean;
}

export default function ServicesListScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [services, setServices] = useState<Service[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // type=rental показує послуги без вибору майстра (оренда)
  // без параметру або type=training показує послуги з вибором майстра (тренування)
  const isRentalMode = params.type === 'rental';

  useEffect(() => {
    loadServices();
  }, [isRentalMode]);

  const loadServices = async () => {
    try {
      setLoading(true);
      // Фільтруємо по has_master_selection:
      // Тренування: has_master_selection=true
      // Оренда: has_master_selection=false
      const response = await axios.get(`${API_URL}/api/services`, {
        params: {
          visible_only: true,
          has_master_selection: !isRentalMode,
        },
      });
      setServices(response.data);
    } catch (error) {
      console.error('Failed to load services:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadServices();
  };

  const getTitle = () => {
    return isRentalMode ? 'Оренда' : 'Тренування';
  };

  const getIcon = () => {
    return isRentalMode ? 'business' : 'fitness';
  };

  const getEmptyText = () => {
    return isRentalMode ? 'Послуги оренди відсутні' : 'Тренування відсутні';
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={COLORS.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{getTitle()}</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.accent} />
        }
      >
        {loading ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>Завантаження...</Text>
          </View>
        ) : services.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name={getIcon()} size={80} color={COLORS.accent} />
            <Text style={styles.emptyText}>{getEmptyText()}</Text>
          </View>
        ) : (
          <View style={styles.servicesList}>
            {services.map((service) => (
              <TouchableOpacity
                key={service.id}
                style={styles.serviceCard}
                onPress={() => router.push(`/user/service/${service.id}`)}
              >
                <View style={styles.serviceIconContainer}>
                  <Ionicons 
                    name={service.has_master_selection ? 'fitness' : 'business'} 
                    size={32} 
                    color={service.has_master_selection ? COLORS.success : COLORS.warm} 
                  />
                </View>
                <View style={styles.serviceInfo}>
                  <Text style={styles.serviceName}>{service.name}</Text>
                  <Text style={styles.serviceDescription} numberOfLines={2}>
                    {service.description}
                  </Text>
                  <View style={styles.serviceFooter}>
                    <Text style={styles.servicePrice}>{service.price_uah} грн</Text>
                    <View style={styles.serviceBadges}>
                      {service.has_time_selection && (
                        <View style={styles.badge}>
                          <Ionicons name="time" size={12} color={COLORS.accent} />
                        </View>
                      )}
                      {service.has_duration_selection && (
                        <View style={styles.badge}>
                          <Ionicons name="hourglass" size={12} color={COLORS.accent} />
                        </View>
                      )}
                      {service.has_master_selection && (
                        <View style={styles.badge}>
                          <Ionicons name="person" size={12} color={COLORS.success} />
                        </View>
                      )}
                    </View>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color={COLORS.light} />
              </TouchableOpacity>
            ))}
          </View>
        )}
        <View style={styles.bottomPadding} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primary,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  scrollView: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 100,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.light,
    marginTop: 20,
  },
  servicesList: {
    padding: 16,
  },
  serviceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.secondary,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  serviceIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  serviceInfo: {
    flex: 1,
  },
  serviceName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.white,
    marginBottom: 4,
  },
  serviceDescription: {
    fontSize: 13,
    color: COLORS.light,
    marginBottom: 8,
  },
  serviceFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  servicePrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.success,
  },
  serviceBadges: {
    flexDirection: 'row',
    gap: 6,
  },
  badge: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 8,
    padding: 4,
  },
  bottomPadding: {
    height: 20,
  },
});
