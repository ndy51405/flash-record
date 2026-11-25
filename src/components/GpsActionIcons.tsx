import React from 'react';
import { StyleSheet, View } from 'react-native';

interface IconProps {
  color?: string;
}

/** Crosshair target icon for "Fetch current GPS". */
export function GpsTargetGlyph({ color = '#2563EB' }: IconProps) {
  return (
    <View style={styles.box}>
      <View style={[styles.targetRing, { borderColor: color }]} />
      <View style={[styles.targetDot, { backgroundColor: color }]} />
      <View style={[styles.tickTop, { backgroundColor: color }]} />
      <View style={[styles.tickBottom, { backgroundColor: color }]} />
      <View style={[styles.tickLeft, { backgroundColor: color }]} />
      <View style={[styles.tickRight, { backgroundColor: color }]} />
    </View>
  );
}

/** Map pin icon for "Pick on map". */
export function MapPinGlyph({ color = '#2563EB' }: IconProps) {
  return (
    <View style={styles.box}>
      <View style={[styles.pinHead, { borderColor: color }]} />
      <View style={[styles.pinTail, { borderTopColor: color }]} />
    </View>
  );
}

/** Bookmark icon for "Favorite locations". */
export function FavoriteBookmarkGlyph({ color = '#2563EB' }: IconProps) {
  return (
    <View style={styles.box}>
      <View style={[styles.bookmarkBody, { borderColor: color }]} />
      <View style={[styles.bookmarkDot, { backgroundColor: color }]} />
    </View>
  );
}

/** Clipboard icon for "Paste". */
export function ClipboardPasteGlyph({ color = '#2563EB' }: IconProps) {
  return (
    <View style={styles.box}>
      <View style={[styles.clipBoard, { borderColor: color }]} />
      <View style={[styles.clipTop, { backgroundColor: color }]} />
      <View style={[styles.clipLine1, { backgroundColor: color }]} />
      <View style={[styles.clipLine2, { backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  targetRing: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
  },
  targetDot: {
    position: 'absolute',
    width: 3,
    height: 3,
    borderRadius: 1.5,
  },
  tickTop: {
    position: 'absolute',
    top: 0,
    width: 1.5,
    height: 3,
  },
  tickBottom: {
    position: 'absolute',
    bottom: 0,
    width: 1.5,
    height: 3,
  },
  tickLeft: {
    position: 'absolute',
    left: 0,
    width: 3,
    height: 1.5,
  },
  tickRight: {
    position: 'absolute',
    right: 0,
    width: 3,
    height: 1.5,
  },
  pinHead: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    borderWidth: 1.75,
    marginTop: -2,
  },
  pinTail: {
    width: 0,
    height: 0,
    borderLeftWidth: 3.5,
    borderRightWidth: 3.5,
    borderTopWidth: 5,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    marginTop: -1,
  },
  bookmarkBody: {
    width: 10,
    height: 12,
    borderWidth: 1.6,
    borderRadius: 2,
  },
  bookmarkDot: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  clipBoard: {
    width: 10,
    height: 12,
    borderWidth: 1.5,
    borderRadius: 2,
    marginTop: 2,
  },
  clipTop: {
    position: 'absolute',
    top: 1,
    width: 6,
    height: 2.5,
    borderRadius: 1,
  },
  clipLine1: {
    position: 'absolute',
    top: 7,
    width: 5,
    height: 1.5,
    borderRadius: 0.75,
  },
  clipLine2: {
    position: 'absolute',
    top: 10,
    width: 5,
    height: 1.5,
    borderRadius: 0.75,
  },
});
