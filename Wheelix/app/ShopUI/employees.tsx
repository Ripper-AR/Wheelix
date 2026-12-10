import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "@/lib/supabase";

type Employee = {
  id: string;
  shop_id: string;
  branch_id: string | null;
  user_id: string;
  position: string;
  is_active: boolean;
  branchName: string;
  canManage: boolean;
};

export default function EmployeesScreen() {
  const router = useRouter();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadEmployees = useCallback(async () => {
    setError(null);
    const { data: userData, error: authError } = await supabase.auth.getUser();
    if (authError || !userData.user) {
      setError(authError?.message ?? "Sign in to view shop employees.");
      setLoading(false);
      setRefreshing(false);
      return;
    }

    const [shopsResult, ownMembershipsResult] = await Promise.all([
      supabase.from("shops").select("id").eq("owner_id", userData.user.id),
      supabase.from("shop_employees").select("shop_id").eq("user_id", userData.user.id).eq("is_active", true),
    ]);
    if (shopsResult.error || ownMembershipsResult.error) {
      setError(shopsResult.error?.message ?? ownMembershipsResult.error?.message ?? "Could not load employee records.");
      setLoading(false);
      setRefreshing(false);
      return;
    }
    const ownedShopIds = new Set((shopsResult.data ?? []).map((shop) => shop.id));
    const shopIds = [...new Set([
      ...ownedShopIds,
      ...(ownMembershipsResult.data ?? []).map((membership) => membership.shop_id),
    ])];
    if (shopIds.length === 0) {
      setEmployees([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    const membershipsResult = await supabase
      .from("shop_employees")
      .select("id,shop_id,branch_id,user_id,position,is_active")
      .in("shop_id", shopIds);
    if (membershipsResult.error) {
      setError(membershipsResult.error.message);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    const branchIds = [...new Set((membershipsResult.data ?? []).flatMap((membership) =>
      membership.branch_id ? [membership.branch_id] : [],
    ))];
    const branchesResult = branchIds.length
      ? await supabase.from("shop_branches").select("id,name").in("id", branchIds)
      : { data: [], error: null };
    if (branchesResult.error) {
      setError(branchesResult.error.message);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    const branchNames = new Map((branchesResult.data ?? []).map((branch) => [branch.id, branch.name]));
    setEmployees((membershipsResult.data ?? []).map((employee) => ({
      ...employee,
      branchName: employee.branch_id ? branchNames.get(employee.branch_id) ?? "Branch" : "All branches",
      canManage: ownedShopIds.has(employee.shop_id),
    })));
    setLoading(false);
    setRefreshing(false);
  }, []);

  useFocusEffect(useCallback(() => {
    void loadEmployees();
  }, [loadEmployees]));

  const toggleEmployee = async (employee: Employee) => {
    setUpdatingId(employee.id);
    const { error: updateError } = await supabase
      .from("shop_employees")
      .update({ is_active: !employee.is_active })
      .eq("id", employee.id);
    setUpdatingId(null);
    if (updateError) {
      Alert.alert("Could not update employee", updateError.message);
      return;
    }
    await loadEmployees();
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} accessibilityLabel="Go back">
          <Ionicons name="arrow-back" size={22} color="#8E3525" />
        </TouchableOpacity>
        <Text style={styles.title}>Employees</Text>
        <TouchableOpacity onPress={() => void loadEmployees()} accessibilityLabel="Refresh employee list">
          <Ionicons name="refresh" size={21} color="#8E3525" />
        </TouchableOpacity>
      </View>
      <Text style={styles.subtitle}>Membership status is synced with the shop database.</Text>
      {loading ? (
        <ActivityIndicator size="large" color="#A33622" style={{ marginTop: 40 }} />
      ) : error ? (
        <Text style={styles.error}>{error}</Text>
      ) : employees.length === 0 ? (
        <Text style={styles.empty}>No employee memberships have been added to your shop yet.</Text>
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => {
            setRefreshing(true);
            void loadEmployees();
          }} tintColor="#A33622" />}
        >
          {employees.map((employee) => (
            <View key={employee.id} style={styles.card}>
              <View style={styles.iconWrap}>
                <Ionicons name="person-outline" size={22} color="#8E3525" />
              </View>
              <View style={styles.info}>
                <Text style={styles.position}>{employee.position}</Text>
                <Text style={styles.detail}>{employee.branchName}</Text>
                <Text style={styles.detail}>Account {employee.user_id.slice(0, 8)}…</Text>
              </View>
              <View style={styles.actions}>
                <Text style={[styles.status, employee.is_active ? styles.active : styles.inactive]}>
                  {employee.is_active ? "Active" : "Inactive"}
                </Text>
                {employee.canManage ? (
                  <TouchableOpacity
                    disabled={updatingId === employee.id}
                    onPress={() => void toggleEmployee(employee)}
                    style={styles.toggle}
                  >
                    <Text style={styles.toggleText}>{updatingId === employee.id ? "Saving…" : employee.is_active ? "Deactivate" : "Activate"}</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          ))}
          <Text style={styles.note}>Employee accounts and role assignments must be created or promoted by an administrator. This screen manages memberships for your shops.</Text>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#FFF8F3" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 18 },
  title: { color: "#221B18", fontSize: 21, fontWeight: "800" },
  subtitle: { color: "#7A6C66", marginHorizontal: 18, marginBottom: 10 },
  list: { padding: 16, gap: 10 },
  card: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#FFFFFF", borderColor: "#E9DCD5", borderWidth: 1, borderRadius: 14, padding: 14 },
  iconWrap: { width: 42, height: 42, borderRadius: 13, backgroundColor: "#FAF1EB", alignItems: "center", justifyContent: "center" },
  info: { flex: 1 },
  position: { color: "#221B18", fontSize: 14, fontWeight: "800", textTransform: "capitalize" },
  detail: { color: "#7A6C66", fontSize: 11, marginTop: 3 },
  actions: { alignItems: "flex-end", gap: 7 },
  status: { fontSize: 11, fontWeight: "800", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, overflow: "hidden" },
  active: { color: "#12633D", backgroundColor: "#DDF5E8" },
  inactive: { color: "#8B1E1E", backgroundColor: "#FFE1E1" },
  toggle: { padding: 4 },
  toggleText: { color: "#A33622", fontSize: 11, fontWeight: "800" },
  error: { margin: 18, color: "#B42318", backgroundColor: "#FEE4E2", padding: 14, borderRadius: 11 },
  empty: { color: "#7A6C66", textAlign: "center", padding: 30 },
  note: { color: "#7A6C66", lineHeight: 18, marginTop: 8 },
});
