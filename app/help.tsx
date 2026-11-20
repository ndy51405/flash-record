import { ScrollView, StyleSheet, Text, View } from "react-native";

export default function HelpScreen() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.section}>
        <Text style={styles.heading}>極速語音紀錄</Text>
        <Text style={styles.body}>
          開啟 APP 即自動進入錄音狀態，說完行程並停頓約 2 秒將自動存檔。
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>口語時間範例</Text>
        <Text style={styles.body}>
          • 「抵達台北車站」→ 使用當下時間{"\n"}
          • 「10分鐘前離開公司」→ 自動推算 10 分鐘前{"\n"}
          • 「昨天晚上8點半到家」→ 自動記錄為昨日 20:30
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>GPS 座標</Text>
        <Text style={styles.body}>
          授權定位後將於背景自動補寫當下座標，不影響錄音與存檔速度。
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  content: {
    padding: 20,
    gap: 20,
  },
  section: {
    gap: 6,
  },
  heading: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
  },
  body: {
    fontSize: 14,
    lineHeight: 22,
    color: "#4B5563",
  },
});
