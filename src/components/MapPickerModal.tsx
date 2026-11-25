import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { useTranslation } from '../i18n';

export interface MapPickerModalProps {
  visible: boolean;
  initialLatitude?: number | null;
  initialLongitude?: number | null;
  onConfirm: (lat: number, lng: number) => void;
  onCancel: () => void;
}

const DEFAULT_LAT = 25.033;
const DEFAULT_LNG = 121.5654;

function buildPickerHtml(
  centerLat: number,
  centerLng: number,
  hasInitialPin: boolean,
): string {
  const initialZoom = hasInitialPin ? 16 : 13;
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      background: #f3f4f6;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    var map = L.map('map', { zoomControl: true }).setView([${centerLat}, ${centerLng}], ${initialZoom});
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);

    var marker = null;

    function notify(lat, lng) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'locationSelected',
          lat: lat,
          lng: lng
        }));
      }
    }

    function placeMarker(lat, lng) {
      if (marker) {
        marker.setLatLng([lat, lng]);
      } else {
        marker = L.marker([lat, lng], { draggable: true }).addTo(map);
        marker.on('dragend', function(e) {
          var pos = e.target.getLatLng();
          notify(pos.lat, pos.lng);
        });
      }
      notify(lat, lng);
    }

    ${hasInitialPin ? `placeMarker(${centerLat}, ${centerLng});` : ''}

    map.on('click', function(e) {
      placeMarker(e.latlng.lat, e.latlng.lng);
    });
  </script>
</body>
</html>`;
}

export function MapPickerModal({
  visible,
  initialLatitude,
  initialLongitude,
  onConfirm,
  onCancel,
}: MapPickerModalProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const hasInitial =
    typeof initialLatitude === 'number' &&
    Number.isFinite(initialLatitude) &&
    typeof initialLongitude === 'number' &&
    Number.isFinite(initialLongitude);

  const [selectedCoords, setSelectedCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);

  useEffect(() => {
    if (visible) {
      if (
        typeof initialLatitude === 'number' &&
        Number.isFinite(initialLatitude) &&
        typeof initialLongitude === 'number' &&
        Number.isFinite(initialLongitude)
      ) {
        setSelectedCoords({ lat: initialLatitude, lng: initialLongitude });
      } else {
        setSelectedCoords(null);
      }
    }
  }, [visible, initialLatitude, initialLongitude]);

  const html = useMemo(() => {
    if (!visible) return '';
    const centerLat = hasInitial ? (initialLatitude as number) : DEFAULT_LAT;
    const centerLng = hasInitial ? (initialLongitude as number) : DEFAULT_LNG;
    return buildPickerHtml(centerLat, centerLng, hasInitial);
  }, [visible, hasInitial, initialLatitude, initialLongitude]);

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data) as {
        type?: string;
        lat?: number;
        lng?: number;
      };
      if (
        data.type === 'locationSelected' &&
        typeof data.lat === 'number' &&
        typeof data.lng === 'number'
      ) {
        setSelectedCoords({ lat: data.lat, lng: data.lng });
      }
    } catch {
      // Ignore malformed WebView messages
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onCancel}
    >
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={onCancel}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={t('mapPicker.cancelA11y')}
          >
            <Text style={styles.cancelText}>{t('common.cancel')}</Text>
          </TouchableOpacity>
          <Text style={styles.title}>{t('mapPicker.title')}</Text>
          <TouchableOpacity
            onPress={() => {
              if (selectedCoords) {
                onConfirm(selectedCoords.lat, selectedCoords.lng);
              }
            }}
            disabled={!selectedCoords}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={t('mapPicker.confirmA11y')}
          >
            <Text
              style={[
                styles.confirmText,
                !selectedCoords && styles.confirmTextDisabled,
              ]}
            >
              {t('common.confirm')}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.infoBar}>
          <Text style={styles.infoText}>
            {selectedCoords
              ? t('mapPicker.selectedCoords', {
                  lat: selectedCoords.lat.toFixed(6),
                  lng: selectedCoords.lng.toFixed(6),
                })
              : t('mapPicker.tapToPlacePin')}
          </Text>
        </View>

        <View style={styles.mapWrapper}>
          {visible ? (
            <WebView
              style={styles.webview}
              originWhitelist={['*']}
              source={{ html }}
              onMessage={handleMessage}
              javaScriptEnabled
              domStorageEnabled
            />
          ) : null}
        </View>

        <View
          style={[
            styles.footer,
            { paddingBottom: Math.max(insets.bottom, 16) },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.confirmButton,
              !selectedCoords && styles.confirmButtonDisabled,
            ]}
            onPress={() => {
              if (selectedCoords) {
                onConfirm(selectedCoords.lat, selectedCoords.lng);
              }
            }}
            disabled={!selectedCoords}
            activeOpacity={0.85}
          >
            <Text style={styles.confirmButtonText}>
              {t('mapPicker.confirmLocation')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E7EB',
  },
  cancelText: {
    fontSize: 16,
    color: '#6B7280',
  },
  title: {
    fontSize: 17,
    fontWeight: '600',
    color: '#111827',
  },
  confirmText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2563EB',
  },
  confirmTextDisabled: {
    color: '#9CA3AF',
  },
  infoBar: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#F9FAFB',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E7EB',
  },
  infoText: {
    fontSize: 13,
    color: '#4B5563',
  },
  mapWrapper: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  webview: {
    flex: 1,
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E5E7EB',
  },
  confirmButton: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  confirmButtonDisabled: {
    backgroundColor: '#93C5FD',
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
