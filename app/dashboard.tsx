import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useAuth } from "@/lib/auth-context";
import { getApiUrl } from "@/lib/query-client";
import { fetch } from "expo/fetch";

interface AttendanceRecord {
  student_uid: string;
  scanned_at: string;
  status: string;
  scan_type: string;
}

function formatToIST(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function formatTimeIST(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function formatDateIST(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function StatusBadge({ status }: { status: string }) {
  const isPresent = status === "Present";
  const isLate = status === "Late";
  return (
    <View
      style={[
        styles.statusBadge,
        {
          backgroundColor: isPresent
            ? "#E8F5E9"
            : isLate
              ? "#FFF8E1"
              : "#FFEBEE",
        },
      ]}
    >
      <Text
        style={[
          styles.statusBadgeText,
          {
            color: isPresent
              ? Colors.light.success
              : isLate
                ? "#F57F17"
                : Colors.light.primary,
          },
        ]}
      >
        {status}
      </Text>
    </View>
  );
}

function ScanTypeBadge({ scanType }: { scanType: string }) {
  const isIn = scanType === "IN";
  return (
    <View
      style={[
        styles.scanTypeBadge,
        { backgroundColor: isIn ? "#E3F2FD" : "#FFF3E0" },
      ]}
    >
      <Ionicons
        name={isIn ? "enter-outline" : "exit-outline"}
        size={14}
        color={isIn ? "#1565C0" : "#E65100"}
      />
      <Text
        style={[
          styles.scanTypeBadgeText,
          { color: isIn ? "#1565C0" : "#E65100" },
        ]}
      >
        {scanType}
      </Text>
    </View>
  );
}

function HistoryItem({ item }: { item: AttendanceRecord }) {
  return (
    <View style={styles.historyCard}>
      <View style={styles.historyCardLeft}>
        <View style={styles.historyDateRow}>
          <Ionicons
            name="calendar-outline"
            size={14}
            color={Colors.light.textSecondary}
          />
          <Text style={styles.historyDate}>
            {formatDateIST(item.scanned_at)}
          </Text>
        </View>
        <View style={styles.historyTimeRow}>
          <Ionicons
            name="time-outline"
            size={14}
            color={Colors.light.textSecondary}
          />
          <Text style={styles.historyTime}>
            {formatTimeIST(item.scanned_at)}
          </Text>
        </View>
      </View>
      <View style={styles.historyCardRight}>
        <StatusBadge status={item.status} />
        <ScanTypeBadge scanType={item.scan_type} />
      </View>
    </View>
  );
}

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const { student, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<"live" | "history">("live");

  const baseUrl = getApiUrl();

  const latestQuery = useQuery<{ latest: AttendanceRecord | null }>({
    queryKey: ["attendance", "latest", student?.uid],
    queryFn: async () => {
      const res = await fetch(
        `${baseUrl}api/attendance/latest/${student?.uid}`,
      );
      return res.json();
    },
    enabled: !!student?.uid,
    refetchInterval: 30000,
    staleTime: 10000,
  });

  const historyQuery = useQuery<{ history: AttendanceRecord[] }>({
    queryKey: ["attendance", "history", student?.uid],
    queryFn: async () => {
      const res = await fetch(
        `${baseUrl}api/attendance/history/${student?.uid}`,
      );
      return res.json();
    },
    enabled: !!student?.uid,
    staleTime: 30000,
  });

  const handleLogout = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await logout();
    router.replace("/");
  }, [logout]);

  const onRefresh = useCallback(() => {
    latestQuery.refetch();
    historyQuery.refetch();
  }, [latestQuery, historyQuery]);

  if (!student) {
    router.replace("/");
    return null;
  }

  const latest = latestQuery.data?.latest;
  const history = historyQuery.data?.history || [];

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  const renderLiveStatus = () => {
    if (latestQuery.isLoading) {
      return (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={Colors.light.primary} />
          <Text style={styles.loadingText}>Fetching latest status...</Text>
        </View>
      );
    }

    if (!latest) {
      return (
        <View style={styles.emptyBox}>
          <Ionicons
            name="information-circle-outline"
            size={48}
            color={Colors.light.textSecondary}
          />
          <Text style={styles.emptyTitle}>No Records Found</Text>
          <Text style={styles.emptySubtitle}>
            No attendance records available for this student yet.
          </Text>
        </View>
      );
    }

    const isIn = latest.scan_type === "IN";

    return (
      <View style={styles.liveContent}>
        <View style={styles.liveMainCard}>
          <View
            style={[
              styles.liveIconCircle,
              { backgroundColor: isIn ? "#E3F2FD" : "#FFF3E0" },
            ]}
          >
            <MaterialCommunityIcons
              name={isIn ? "location-enter" : "location-exit"}
              size={40}
              color={isIn ? "#1565C0" : "#E65100"}
            />
          </View>
          <Text style={styles.liveScanType}>
            Scan: {latest.scan_type}
          </Text>
          <StatusBadge status={latest.status} />
        </View>

        <View style={styles.liveDetailsRow}>
          <View style={styles.liveDetailItem}>
            <Ionicons
              name="time-outline"
              size={20}
              color={Colors.light.textSecondary}
            />
            <Text style={styles.liveDetailLabel}>Time</Text>
            <Text style={styles.liveDetailValue}>
              {formatTimeIST(latest.scanned_at)}
            </Text>
          </View>
          <View style={styles.liveDetailDivider} />
          <View style={styles.liveDetailItem}>
            <Ionicons
              name="calendar-outline"
              size={20}
              color={Colors.light.textSecondary}
            />
            <Text style={styles.liveDetailLabel}>Date</Text>
            <Text style={styles.liveDetailValue}>
              {formatDateIST(latest.scanned_at)}
            </Text>
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.refreshButton,
            pressed && { opacity: 0.7 },
          ]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            latestQuery.refetch();
          }}
        >
          <Ionicons name="refresh" size={18} color={Colors.light.primary} />
          <Text style={styles.refreshButtonText}>Refresh Status</Text>
        </Pressable>
      </View>
    );
  };

  const renderHistoryList = () => {
    if (historyQuery.isLoading) {
      return (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={Colors.light.primary} />
          <Text style={styles.loadingText}>Loading history...</Text>
        </View>
      );
    }

    if (history.length === 0) {
      return (
        <View style={styles.emptyBox}>
          <Ionicons
            name="document-text-outline"
            size={48}
            color={Colors.light.textSecondary}
          />
          <Text style={styles.emptyTitle}>No History</Text>
          <Text style={styles.emptySubtitle}>
            Attendance history will appear here once records are available.
          </Text>
        </View>
      );
    }

    return (
      <FlatList
        data={history}
        keyExtractor={(item, index) => `${item.scanned_at}-${index}`}
        renderItem={({ item }) => <HistoryItem item={item} />}
        contentContainerStyle={styles.historyList}
        scrollEnabled={!!history.length}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={historyQuery.isFetching}
            onRefresh={onRefresh}
            tintColor={Colors.light.primary}
          />
        }
      />
    );
  };

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top + webTopInset,
        },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>
              {student.name.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View>
            <Text style={styles.studentName}>{student.name}</Text>
            <Text style={styles.studentDept}>{student.department}</Text>
          </View>
        </View>
        <Pressable
          onPress={handleLogout}
          style={({ pressed }) => [
            styles.logoutButton,
            pressed && { opacity: 0.7 },
          ]}
          testID="logout-button"
        >
          <Ionicons name="log-out-outline" size={22} color={Colors.light.primary} />
        </Pressable>
      </View>

      <View style={styles.tabRow}>
        <Pressable
          style={[styles.tab, activeTab === "live" && styles.tabActive]}
          onPress={() => {
            setActiveTab("live");
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }}
        >
          <Ionicons
            name="pulse-outline"
            size={18}
            color={
              activeTab === "live"
                ? Colors.light.primary
                : Colors.light.textSecondary
            }
          />
          <Text
            style={[
              styles.tabText,
              activeTab === "live" && styles.tabTextActive,
            ]}
          >
            Live Status
          </Text>
        </Pressable>
        <Pressable
          style={[styles.tab, activeTab === "history" && styles.tabActive]}
          onPress={() => {
            setActiveTab("history");
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }}
        >
          <Ionicons
            name="list-outline"
            size={18}
            color={
              activeTab === "history"
                ? Colors.light.primary
                : Colors.light.textSecondary
            }
          />
          <Text
            style={[
              styles.tabText,
              activeTab === "history" && styles.tabTextActive,
            ]}
          >
            History
          </Text>
        </Pressable>
      </View>

      <View
        style={[styles.content, { paddingBottom: insets.bottom + webBottomInset }]}
      >
        {activeTab === "live" ? renderLiveStatus() : renderHistoryList()}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.backgroundSecondary,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: Colors.light.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.light.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: 20,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  studentName: {
    fontSize: 17,
    fontWeight: "700",
    color: Colors.light.text,
  },
  studentDept: {
    fontSize: 13,
    color: Colors.light.textSecondary,
    marginTop: 2,
  },
  logoutButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.light.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },
  tabRow: {
    flexDirection: "row",
    backgroundColor: Colors.light.background,
    paddingHorizontal: 20,
    paddingBottom: 12,
    gap: 8,
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.light.backgroundSecondary,
    gap: 6,
  },
  tabActive: {
    backgroundColor: Colors.light.primaryLight,
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.light.textSecondary,
  },
  tabTextActive: {
    color: Colors.light.primary,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  loadingBox: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: Colors.light.textSecondary,
  },
  emptyBox: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.light.text,
    marginTop: 4,
  },
  emptySubtitle: {
    fontSize: 14,
    color: Colors.light.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
  liveContent: {
    gap: 16,
  },
  liveMainCard: {
    backgroundColor: Colors.light.background,
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  liveIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 4,
  },
  liveScanType: {
    fontSize: 22,
    fontWeight: "700",
    color: Colors.light.text,
  },
  liveDetailsRow: {
    flexDirection: "row",
    backgroundColor: Colors.light.background,
    borderRadius: 14,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  liveDetailItem: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  liveDetailLabel: {
    fontSize: 12,
    color: Colors.light.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  liveDetailValue: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.light.text,
  },
  liveDetailDivider: {
    width: 1,
    backgroundColor: Colors.light.border,
    marginVertical: 4,
  },
  refreshButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.light.primaryLight,
    borderRadius: 12,
    paddingVertical: 12,
    gap: 8,
  },
  refreshButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.light.primary,
  },
  historyList: {
    paddingBottom: 20,
    gap: 10,
  },
  historyCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.light.background,
    borderRadius: 14,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  historyCardLeft: {
    gap: 6,
  },
  historyDateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  historyDate: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.light.text,
  },
  historyTimeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  historyTime: {
    fontSize: 13,
    color: Colors.light.textSecondary,
  },
  historyCardRight: {
    alignItems: "flex-end",
    gap: 6,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: "600",
  },
  scanTypeBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  scanTypeBadgeText: {
    fontSize: 11,
    fontWeight: "600",
  },
});
