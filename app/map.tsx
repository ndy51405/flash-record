import DateTimePicker, {
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { ViewModeSwitcher } from '../src/components/ViewModeSwitcher';
import { useTranslation } from '../src/i18n';
import { useRecordStore } from '../src/store/useRecordStore';
import type { RecordItem } from '../src/types/record';
import { formatDateTimeLabel, formatTimeHHMM } from '../src/utils/dateGrouping';

interface MapPointPayload {
  id: string;
  lat: number;
  lng: number;
  timeLabel: string;
  content: string;
}

interface RenderMapPayload {
  mode: 'all' | 'day';
  points: MapPointPayload[];
}

interface WebViewHandle {
  injectJavaScript: (script: string) => void;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toLocalDateKey(timestampMs: number): string {
  const d = new Date(timestampMs);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function formatDateKeyLabel(dateKey: string): string {
  return dateKey.replace(/-/g, '/');
}

function dateKeyToDate(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function buildMapHtml(): string {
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
    .popup-time {
      font-size: 11px;
      color: #6b7280;
      margin-bottom: 2px;
    }
    .popup-content {
      font-size: 13px;
      color: #111827;
      font-weight: 500;
      max-width: 200px;
      word-break: break-word;
    }
    .day-marker-icon {
      width: 24px;
      height: 24px;
      border-radius: 50%;
      background-color: #991b1b;
      border: 2px solid #991b1b;
      color: #faf7f0;
      font-size: 12px;
      font-weight: 700;
      line-height: 20px;
      text-align: center;
      box-sizing: border-box;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    var map = L.map('map', { zoomControl: true }).setView([25.033, 121.5654], 12);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);

    var layerGroup = L.layerGroup().addTo(map);

    function escapeHtml(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    window.renderPoints = function(payload) {
      layerGroup.clearLayers();
      if (!payload || !Array.isArray(payload.points) || payload.points.length === 0) {
        return;
      }

      var isDay = payload.mode === 'day';
      var dayColor = '#991b1b';
      var latlngs = [];

      for (var j = 0; j < payload.points.length; j++) {
        latlngs.push([payload.points[j].lat, payload.points[j].lng]);
      }

      if (isDay && latlngs.length >= 2) {
        L.polyline(latlngs, {
          color: dayColor,
          weight: 3,
          opacity: 0.9
        }).addTo(layerGroup);
      }

      for (var i = 0; i < payload.points.length; i++) {
        var pt = payload.points[i];
        var ll = [pt.lat, pt.lng];
        var orderPrefix = isDay ? '#' + (i + 1) + ' · ' : '';
        var popupHtml =
          '<div class="popup-time">' + escapeHtml(orderPrefix + pt.timeLabel) + '</div>' +
          '<div class="popup-content">' + escapeHtml(pt.content) + '</div>';

        if (isDay) {
          var icon = L.divIcon({
            className: '',
            html: '<div class="day-marker-icon">' + (i + 1) + '</div>',
            iconSize: [24, 24],
            iconAnchor: [12, 12]
          });
          L.marker(ll, { icon: icon }).bindPopup(popupHtml).addTo(layerGroup);
        } else {
          L.circleMarker(ll, {
            radius: 8,
            color: '#dc2626',
            weight: 1,
            opacity: 0.25,
            fillColor: '#dc2626',
            fillOpacity: 0.35
          }).bindPopup(popupHtml).addTo(layerGroup);
        }
      }

      if (latlngs.length === 1) {
        map.setView(latlngs[0], 15);
      } else {
        var bounds = L.latLngBounds(latlngs);
        map.fitBounds(bounds, { padding: [44, 44], maxZoom: 16 });
      }
    };
  </script>
</body>
</html>`;
}

export default function MapScreen() {
  const { t, locale } = useTranslation();
  const insets = useSafeAreaInsets();
  const records = useRecordStore((s) => s.records);
  const webViewRef = useRef<WebViewHandle | null>(null);
  const [webViewLoaded, setWebViewLoaded] = useState(false);
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [showIosPicker, setShowIosPicker] = useState(false);

  const gpsRecords = useMemo<RecordItem[]>(() => {
    return records.filter(
      (r) =>
        typeof r.latitude === 'number' &&
        Number.isFinite(r.latitude) &&
        typeof r.longitude === 'number' &&
        Number.isFinite(r.longitude),
    );
  }, [records]);

  const availableDateKeys = useMemo(() => {
    const set = new Set<string>();
    for (const r of gpsRecords) {
      set.add(toLocalDateKey(r.occurredAt));
    }
    return Array.from(set).sort((a, b) => (a < b ? 1 : -1));
  }, [gpsRecords]);

  const displayedRecords = useMemo(() => {
    if (!selectedDateKey) {
      return gpsRecords;
    }
    return gpsRecords
      .filter((r) => toLocalDateKey(r.occurredAt) === selectedDateKey)
      .sort(
        (a, b) => a.occurredAt - b.occurredAt || a.createdAt - b.createdAt,
      );
  }, [gpsRecords, selectedDateKey]);

  const mapPayload = useMemo<RenderMapPayload>(() => {
    const mode = selectedDateKey ? 'day' : 'all';
    const points: MapPointPayload[] = displayedRecords.map((r) => ({
      id: r.id,
      lat: r.latitude as number,
      lng: r.longitude as number,
      timeLabel: selectedDateKey
        ? formatTimeHHMM(r.occurredAt)
        : formatDateTimeLabel(r.occurredAt),
      content: r.content,
    }));
    return { mode, points };
  }, [displayedRecords, selectedDateKey]);

  const staticHtml = useMemo(() => buildMapHtml(), []);

  const pushPointsToWebView = useCallback(() => {
    if (!webViewLoaded || !webViewRef.current) return;
    const serialized = JSON.stringify(mapPayload);
    webViewRef.current.injectJavaScript(
      `window.renderPoints && window.renderPoints(${serialized}); true;`,
    );
  }, [webViewLoaded, mapPayload]);

  useEffect(() => {
    pushPointsToWebView();
  }, [pushPointsToWebView]);

  const handleOpenDatePicker = () => {
    const current = selectedDateKey ? dateKeyToDate(selectedDateKey) : new Date();
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: current,
        mode: 'date',
        onValueChange: (_event, date) => {
          if (date) {
            setSelectedDateKey(toLocalDateKey(date.getTime()));
          }
        },
      });
    } else {
      setShowIosPicker((prev) => !prev);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* Top date filter bar */}
      <View style={styles.topBar}>
        <View style={styles.topHeaderRow}>
          <Text style={styles.screenTitle}>{t('map.title')}</Text>
          <Text style={styles.countText}>
            {selectedDateKey
              ? t('map.dayCount', {
                  date: formatDateKeyLabel(selectedDateKey),
                  count: displayedRecords.length,
                })
              : t('map.allDatesCount', { count: displayedRecords.length })}
          </Text>
          <TouchableOpacity
            style={styles.datePickerButton}
            onPress={handleOpenDatePicker}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel={t('map.selectDate')}
          >
            <Text style={styles.datePickerButtonText}>
              {selectedDateKey ? formatDateKeyLabel(selectedDateKey) : t('map.selectDate')}
            </Text>
          </TouchableOpacity>
          {selectedDateKey ? (
            <TouchableOpacity
              style={styles.clearDateButton}
              onPress={() => {
                setSelectedDateKey(null);
                setShowIosPicker(false);
              }}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={t('map.clearDateFilterA11y')}
            >
              <Text style={styles.clearDateButtonText}>{t('common.clear')}</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          <TouchableOpacity
            style={[
              styles.chip,
              selectedDateKey === null && styles.chipActive,
            ]}
            onPress={() => {
              setSelectedDateKey(null);
              setShowIosPicker(false);
            }}
            activeOpacity={0.75}
          >
            <Text
              style={[
                styles.chipText,
                selectedDateKey === null && styles.chipTextActive,
              ]}
            >
              {t('map.allDates')}
            </Text>
          </TouchableOpacity>

          {availableDateKeys.map((dateKey) => {
            const active = selectedDateKey === dateKey;
            return (
              <TouchableOpacity
                key={dateKey}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => {
                  setSelectedDateKey(dateKey);
                  setShowIosPicker(false);
                }}
                activeOpacity={0.75}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {formatDateKeyLabel(dateKey)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {Platform.OS === 'ios' && showIosPicker ? (
          <View style={styles.iosPickerWrapper}>
            <DateTimePicker
              value={
                selectedDateKey ? dateKeyToDate(selectedDateKey) : new Date()
              }
              mode="date"
              display="compact"
              locale={locale}
              onChange={(_event, date) => {
                if (date) {
                  setSelectedDateKey(toLocalDateKey(date.getTime()));
                }
              }}
            />
          </View>
        ) : null}
      </View>

      {/* Map WebView */}
      <View style={styles.mapContainer}>
        <WebView
          {...({ ref: webViewRef } as Record<string, unknown>)}
          style={styles.webview}
          originWhitelist={['*']}
          source={{ html: staticHtml }}
          onLoadEnd={() => {
            setWebViewLoaded(true);
          }}
          javaScriptEnabled
          domStorageEnabled
        />

        {displayedRecords.length === 0 ? (
          <View style={styles.emptyOverlay} pointerEvents="none">
            <View style={styles.emptyCard}>
              <Text style={styles.emptyCardText}>
                {selectedDateKey
                  ? t('map.emptyForDate')
                  : t('map.emptyAll')}
              </Text>
            </View>
          </View>
        ) : null}
      </View>

      {/* Bottom-left Map / List switcher */}
      <ViewModeSwitcher
        activeMode="map"
        bottomOffset={Math.max(insets.bottom, 16) + 8}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  topBar: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 8,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E7EB',
    gap: 8,
  },
  topHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  screenTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  countText: {
    flex: 1,
    fontSize: 13,
    color: '#6B7280',
  },
  datePickerButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  datePickerButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
  },
  clearDateButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#FEE2E2',
  },
  clearDateButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#991B1B',
  },
  chipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
  },
  chipActive: {
    backgroundColor: '#991B1B',
  },
  chipText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#4B5563',
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  iosPickerWrapper: {
    alignItems: 'flex-start',
    paddingTop: 4,
  },
  mapContainer: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  webview: {
    flex: 1,
  },
  emptyOverlay: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  emptyCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  emptyCardText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#4B5563',
  },
});
