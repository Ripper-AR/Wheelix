import 'dart:math';

import 'package:flutter/widgets.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../models/marketplace_models.dart';
import '../services/supabase_config.dart';

class AppState extends ChangeNotifier {
  AppState() {
    if (isSupabaseConfigured) {
      _authInit();
    }
  }

  bool isDarkMode = true;
  bool loadingCatalog = false;
  String? catalogError;

  String displayName = 'Wheelix Driver';
  String displayEmail = '';
  String displayPhone = '';
  String? avatarUrl;
  String userRole = 'customer';
  bool onboardingCompleted = false;

  List<CategoryModel> categories = List.of(kDemoCategories);
  List<ShopModel> shops = List.of(kDemoShops);
  final List<FavoriteEntry> favorites = [];
  CartSelection? cart;
  final List<BookingRecord> bookings = [
    const BookingRecord(
      id: 'demo-b1',
      referenceCode: 'WLX-DEMO1024',
      shopName: 'Pak De Station',
      branchName: 'Nasr City',
      scheduledDate: '2026-12-22',
      scheduledTime: '10:30 AM',
      status: 'confirmed',
      totalPrice: 250,
      itemTitles: ['Quick Wash', 'Interior Cleaning'],
      vehicleModel: 'Toyota Corolla',
      vehicleColor: 'Black',
    ),
  ];

  // Driver bottom nav tab index inside DriverShell
  int activeTab = 0; // 0: Home, 1: Services, 2: View, 3: Orders, 4: Profile
  String? selectedShopId;
  String? selectedBranchId;
  String? selectedCategoryId;

  static const _fallbackAssets = [
    'assets/home/1.jpg',
    'assets/home/2.jpg',
    'assets/home/3.jpg',
    'assets/home/4.jpg',
    'assets/home/5.jpg',
    'assets/home/6.jpg',
  ];

  SupabaseClient? get _client =>
      isSupabaseConfigured ? Supabase.instance.client : null;

  User? get currentUser => _client?.auth.currentUser;

  int get activeBookingsCount => bookings
      .where((b) =>
          b.status == 'pending' ||
          b.status == 'confirmed' ||
          b.status == 'in_progress')
      .length;

  void _authInit() {
    _client?.auth.onAuthStateChange.listen((_) {
      loadProfile();
      loadFavorites();
      loadBookings();
    });
    loadProfile();
    loadCatalog();
    loadFavorites();
    loadBookings();
  }

  void toggleDarkMode() {
    isDarkMode = !isDarkMode;
    notifyListeners();
  }

  void navigateToTab(int index,
      {String? shopId, String? branchId, String? categoryId}) {
    activeTab = index;
    if (shopId != null) selectedShopId = shopId;
    if (branchId != null) selectedBranchId = branchId;
    if (categoryId != null) {
      selectedCategoryId = categoryId;
    } else if (index != 1 && index != 2) {
      selectedCategoryId = null;
    }
    notifyListeners();
  }

  Future<void> loadProfile() async {
    final client = _client;
    final user = client?.auth.currentUser;
    if (client == null || user == null) {
      displayName = 'Wheelix Driver';
      displayEmail = '';
      avatarUrl = null;
      notifyListeners();
      return;
    }
    displayEmail = user.email ?? '';
    try {
      final profile = await client
          .from('profiles')
          .select('first_name, last_name, phone, avatar_url, role, onboarding_completed')
          .eq('id', user.id)
          .maybeSingle();
      if (profile != null) {
        final full = [profile['first_name'], profile['last_name']]
            .whereType<String>()
            .map((s) => s.trim())
            .where((s) => s.isNotEmpty)
            .join(' ');
        displayName = full.isNotEmpty ? full : (user.email ?? 'Wheelix Driver');
        displayPhone = (profile['phone'] as String?) ?? '';
        avatarUrl = profile['avatar_url'] as String?;
        userRole = (profile['role'] as String?) ?? 'customer';
        onboardingCompleted = (profile['onboarding_completed'] as bool?) ?? false;
      }
      notifyListeners();
    } catch (e) {
      debugPrint('loadProfile error: $e');
    }
  }

  Future<void> completeOnboarding() async {
    onboardingCompleted = true;
    final client = _client;
    final user = client?.auth.currentUser;
    if (client != null && user != null) {
      try {
        await client
            .from('profiles')
            .update({'onboarding_completed': true})
            .eq('id', user.id);
      } catch (e) {
        debugPrint('completeOnboarding error: $e');
      }
    }
    notifyListeners();
  }

  Future<void> loadCatalog() async {
    final client = _client;
    if (client == null) {
      categories = List.of(kDemoCategories);
      shops = List.of(kDemoShops);
      notifyListeners();
      return;
    }

    loadingCatalog = true;
    catalogError = null;
    notifyListeners();

    try {
      final catRows = await client
          .from('categories')
          .select('id, slug, name, icon, sort_order, is_active')
          .eq('is_active', true)
          .order('sort_order', ascending: true);

      final loadedCats = List<Map<String, dynamic>>.from(catRows)
          .map(CategoryModel.fromJson)
          .toList();

      final shopRows = await client
          .from('shops')
          .select('id, name, description, logo_url, phone, rating_avg, rating_count, status')
          .eq('status', 'approved')
          .order('rating_avg', ascending: false);

      final shopsList = List<Map<String, dynamic>>.from(shopRows);
      if (shopsList.isEmpty) {
        categories = loadedCats;
        shops = const [];
        loadingCatalog = false;
        notifyListeners();
        return;
      }

      final activeCatIds = loadedCats.map((c) => c.id).toSet();
      final shopIds = shopsList.map((s) => s['id'] as String).toList();

      final branchRows = List<Map<String, dynamic>>.from(await client
          .from('branches')
          .select('id, shop_id, name, address, latitude, longitude, capacity, is_active')
          .inFilter('shop_id', shopIds)
          .eq('is_active', true));

      final serviceRows = List<Map<String, dynamic>>.from(await client
          .from('services')
          .select('id, shop_id, category_id, group_name, title, description, photo_url, duration_minutes, price, is_active')
          .inFilter('shop_id', shopIds)
          .eq('is_active', true));

      final hoursRows = List<Map<String, dynamic>>.from(await client
          .from('shop_hours')
          .select('shop_id, day_of_week, open_time, close_time, is_closed')
          .inFilter('shop_id', shopIds)
          .order('day_of_week', ascending: true));

      final breaksRows = List<Map<String, dynamic>>.from(await client
          .from('shop_breaks')
          .select('shop_id, title, description, start_time, end_time')
          .inFilter('shop_id', shopIds));

      final branchesByShop = <String, List<BranchModel>>{};
      for (final b in branchRows) {
        final model = BranchModel.fromJson(b);
        branchesByShop.putIfAbsent(model.shopId, () => []).add(model);
      }

      final servicesByShop = <String, List<ServiceItemModel>>{};
      for (final s in serviceRows) {
        final model = ServiceItemModel.fromJson(s);
        if (!activeCatIds.contains(model.categoryId)) continue;
        servicesByShop.putIfAbsent(model.shopId, () => []).add(model);
      }

      final hoursByShop = <String, List<ShopHourModel>>{};
      for (final h in hoursRows) {
        hoursByShop
            .putIfAbsent(h['shop_id'] as String, () => [])
            .add(ShopHourModel.fromJson(h));
      }

      final breaksByShop = <String, List<ShopBreakModel>>{};
      for (final br in breaksRows) {
        breaksByShop
            .putIfAbsent(br['shop_id'] as String, () => [])
            .add(ShopBreakModel.fromJson(br));
      }

      final loadedShops = <ShopModel>[];
      for (var i = 0; i < shopsList.length; i++) {
        final row = shopsList[i];
        final id = row['id'] as String;
        final svcs = servicesByShop[id] ?? const [];
        // Rule: only show approved shops with at least one active item
        if (svcs.isEmpty) continue;
        loadedShops.add(ShopModel(
          id: id,
          name: row['name'] as String,
          description: row['description'] as String?,
          logoUrl: row['logo_url'] as String?,
          phone: row['phone'] as String?,
          ratingAvg: double.tryParse(row['rating_avg'].toString()) ?? 5.0,
          ratingCount: (row['rating_count'] as num?)?.toInt() ?? 0,
          imageAsset: _fallbackAssets[i % _fallbackAssets.length],
          branches: branchesByShop[id] ?? const [],
          services: svcs,
          hours: hoursByShop[id] ?? const [],
          breaks: breaksByShop[id] ?? const [],
        ));
      }

      categories = loadedCats;
      shops = loadedShops;
    } catch (e) {
      catalogError = e.toString();
    } finally {
      loadingCatalog = false;
      notifyListeners();
    }
  }

  Future<void> loadFavorites() async {
    final client = _client;
    final user = client?.auth.currentUser;
    if (client == null || user == null) return;
    try {
      final rows = List<Map<String, dynamic>>.from(await client
          .from('favorites')
          .select('branch_id, branches(id, shop_id, name, address, shops(id, name, logo_url, rating_avg, status))')
          .eq('user_id', user.id));

      favorites.clear();
      for (var i = 0; i < rows.length; i++) {
        final brRaw = rows[i]['branches'];
        final br = brRaw is List
            ? (brRaw.isNotEmpty ? brRaw.first : null)
            : brRaw;
        if (br == null) continue;
        final shRaw = br['shops'];
        final sh = shRaw is List
            ? (shRaw.isNotEmpty ? shRaw.first : null)
            : shRaw;
        if (sh == null || sh['status'] != 'approved') continue;

        favorites.add(FavoriteEntry(
          branchId: br['id'] as String,
          shopId: sh['id'] as String,
          shopName: sh['name'] as String,
          location: (br['address'] as String?) ?? (br['name'] as String? ?? ''),
          rating: double.tryParse(sh['rating_avg'].toString()) ?? 5.0,
          imageAsset: _fallbackAssets[i % _fallbackAssets.length],
          imageUrl: sh['logo_url'] as String?,
        ));
      }
      notifyListeners();
    } catch (e) {
      debugPrint('loadFavorites error: $e');
    }
  }

  bool isFavorite(String branchId) =>
      favorites.any((f) => f.branchId == branchId);

  Future<void> toggleFavorite(FavoriteEntry entry) async {
    final exists = isFavorite(entry.branchId);
    if (exists) {
      favorites.removeWhere((f) => f.branchId == entry.branchId);
    } else {
      favorites.add(entry);
    }
    notifyListeners();

    final client = _client;
    final user = client?.auth.currentUser;
    if (client == null || user == null) return;

    try {
      if (exists) {
        await client
            .from('favorites')
            .delete()
            .eq('user_id', user.id)
            .eq('branch_id', entry.branchId);
      } else {
        await client.from('favorites').upsert(
          {'user_id': user.id, 'branch_id': entry.branchId},
          onConflict: 'user_id,branch_id',
        );
      }
    } catch (e) {
      debugPrint('toggleFavorite error: $e');
    }
  }

  void setCart(CartSelection? selection) {
    cart = (selection != null && selection.items.isNotEmpty) ? selection : null;
    notifyListeners();
  }

  void removeCartItem(String serviceId) {
    final current = cart;
    if (current == null) return;
    final remaining = current.items.where((i) => i.id != serviceId).toList();
    cart = remaining.isEmpty
        ? null
        : CartSelection(
            shopId: current.shopId,
            shopName: current.shopName,
            branchId: current.branchId,
            branchName: current.branchName,
            branchAddress: current.branchAddress,
            items: remaining,
          );
    notifyListeners();
  }

  Future<void> loadBookings() async {
    final client = _client;
    final user = client?.auth.currentUser;
    if (client == null || user == null) return;
    try {
      final rows = List<Map<String, dynamic>>.from(await client
          .from('bookings')
          .select('id, reference_code, scheduled_date, scheduled_time, status, total_price, vehicle_model, vehicle_color, shops(name), branches(name), booking_items(service_title)')
          .eq('customer_id', user.id)
          .order('created_at', ascending: false));

      bookings
        ..clear()
        ..addAll(rows.map((r) {
          final shop = r['shops'] is Map ? r['shops'] as Map : const {};
          final br = r['branches'] is Map ? r['branches'] as Map : const {};
          final items = r['booking_items'] is List
              ? (r['booking_items'] as List)
                  .whereType<Map>()
                  .map((m) => m['service_title'].toString())
                  .toList()
              : const <String>[];
          return BookingRecord(
            id: r['id'] as String,
            referenceCode: (r['reference_code'] as String?) ?? '',
            shopName: (shop['name'] as String?) ?? 'Wheelix Shop',
            branchName: (br['name'] as String?) ?? '',
            scheduledDate: (r['scheduled_date'] as String?) ?? '',
            scheduledTime: (r['scheduled_time'] as String?) ?? '',
            status: (r['status'] as String?) ?? 'pending',
            totalPrice: double.tryParse(r['total_price'].toString()) ?? 0,
            itemTitles: items,
            vehicleModel: r['vehicle_model'] as String?,
            vehicleColor: r['vehicle_color'] as String?,
          );
        }));
      notifyListeners();
    } catch (e) {
      debugPrint('loadBookings error: $e');
    }
  }

  Future<BookingRecord> createBooking({
    required CartSelection selection,
    required String date,
    required String time,
    String? vehicleModel,
    String? vehicleColor,
  }) async {
    final client = _client;
    final user = client?.auth.currentUser;
    if (client != null && user != null) {
      final res = await client.rpc('create_driver_booking', params: {
        'p_branch_id': selection.branchId,
        'p_scheduled_date': date,
        'p_scheduled_time': time,
        'p_service_ids': selection.items.map((i) => i.id).toList(),
        'p_vehicle_model': vehicleModel,
        'p_vehicle_color': vehicleColor,
      });
      final row = res is List && res.isNotEmpty
          ? Map<String, dynamic>.from(res.first as Map)
          : <String, dynamic>{};
      final record = BookingRecord(
        id: (row['booking_id'] as String?) ?? _generateRef(),
        referenceCode: (row['reference_code'] as String?) ?? _generateRef(),
        shopName: selection.shopName,
        branchName: selection.branchName,
        scheduledDate: date,
        scheduledTime: time,
        status: 'pending',
        totalPrice: double.tryParse('${row['total_price']}') ?? selection.totalPrice,
        itemTitles: selection.items.map((i) => i.title).toList(),
        vehicleModel: vehicleModel,
        vehicleColor: vehicleColor,
      );
      bookings.insert(0, record);
      cart = null;
      notifyListeners();
      return record;
    }

    final record = BookingRecord(
      id: 'local-${DateTime.now().millisecondsSinceEpoch}',
      referenceCode: _generateRef(),
      shopName: selection.shopName,
      branchName: selection.branchName,
      scheduledDate: date,
      scheduledTime: time,
      status: 'pending',
      totalPrice: selection.totalPrice,
      itemTitles: selection.items.map((i) => i.title).toList(),
      vehicleModel: vehicleModel,
      vehicleColor: vehicleColor,
    );
    bookings.insert(0, record);
    cart = null;
    notifyListeners();
    return record;
  }

  String _generateRef() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    final r = Random.secure();
    return 'WLX-${List.generate(8, (_) => chars[r.nextInt(chars.length)]).join()}';
  }

  Future<void> signOut() async {
    await _client?.auth.signOut();
    favorites.clear();
    cart = null;
    displayName = 'Wheelix Driver';
    displayEmail = '';
    avatarUrl = null;
    notifyListeners();
  }
}

class WheelixScope extends InheritedNotifier<AppState> {
  const WheelixScope({
    super.key,
    required AppState state,
    required super.child,
  }) : super(notifier: state);

  static AppState of(BuildContext context) {
    final scope = context.dependOnInheritedWidgetOfExactType<WheelixScope>();
    assert(scope != null, 'WheelixScope not found in widget tree');
    return scope!.notifier!;
  }
}
