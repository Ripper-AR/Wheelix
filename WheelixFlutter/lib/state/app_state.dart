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

  List<CategoryModel> categories = [];
  List<ShopModel> shops = [];
  final List<FavoriteEntry> favorites = [];
  CartSelection? cart;
  final List<BookingRecord> bookings = [];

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
      .where(
        (b) =>
            b.status == 'pending' ||
            b.status == 'confirmed' ||
            b.status == 'in_progress',
      )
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

  void navigateToTab(
    int index, {
    String? shopId,
    String? branchId,
    String? categoryId,
  }) {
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
          .select(
            'display_name, full_name, phone, avatar_url, role, onboarding_completed',
          )
          .eq('id', user.id)
          .maybeSingle();
      if (profile != null) {
        final full =
            ((profile['display_name'] ?? profile['full_name']) as String? ?? '')
                .trim();
        displayName = full.isNotEmpty ? full : (user.email ?? 'Wheelix Driver');
        displayPhone = (profile['phone'] as String?) ?? '';
        avatarUrl = profile['avatar_url'] as String?;
        userRole = (profile['role'] as String?) ?? 'customer';
        onboardingCompleted =
            (profile['onboarding_completed'] as bool?) ?? false;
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
      categories = [];
      shops = [];
      notifyListeners();
      return;
    }

    loadingCatalog = true;
    catalogError = null;
    notifyListeners();

    try {
      final catRows = await client
          .from('service_categories')
          .select('id, slug, name, icon, sort_order, is_visible')
          .eq('is_visible', true)
          .order('sort_order', ascending: true);

      final loadedCats = List<Map<String, dynamic>>.from(
        catRows,
      ).map(CategoryModel.fromJson).toList();

      final shopRows = await client
          .from('shops')
          .select(
            'id, name, business_name, description, logo_url, phone, status',
          )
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

      final branchRows = List<Map<String, dynamic>>.from(
        await client
            .from('shop_branches')
            .select(
              'id, shop_id, name, address, latitude, longitude, is_active',
            )
            .inFilter('shop_id', shopIds)
            .eq('is_active', true),
      );

      final serviceRows = List<Map<String, dynamic>>.from(
        await client
            .from('services')
            .select(
              'id, shop_id, branch_id, category_id, name, title, description, image_url, duration_minutes, price, is_active',
            )
            .inFilter('shop_id', shopIds)
            .eq('is_active', true),
      );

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

      final loadedShops = <ShopModel>[];
      for (var i = 0; i < shopsList.length; i++) {
        final row = shopsList[i];
        final id = row['id'] as String;
        final svcs = servicesByShop[id] ?? const [];
        // Rule: only show approved shops with at least one active item
        if (svcs.isEmpty) continue;
        loadedShops.add(
          ShopModel(
            id: id,
            name:
                (row['name'] ?? row['business_name'] ?? 'Wheelix Shop')
                    as String,
            description: row['description'] as String?,
            logoUrl: row['logo_url'] as String?,
            phone: row['phone'] as String?,
            ratingAvg: 5.0,
            ratingCount: 0,
            imageAsset: _fallbackAssets[i % _fallbackAssets.length],
            branches: branchesByShop[id] ?? const [],
            services: svcs,
            hours: const [],
            breaks: const [],
          ),
        );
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
      final rows = List<Map<String, dynamic>>.from(
        await client
            .from('favorites')
            .select(
              'shop_id, shops(id, name, business_name, logo_url, status, shop_branches(id, name, address))',
            )
            .eq('user_id', user.id),
      );

      favorites.clear();
      for (var i = 0; i < rows.length; i++) {
        final shRaw = rows[i]['shops'];
        final sh = shRaw is List
            ? (shRaw.isNotEmpty ? shRaw.first : null)
            : shRaw;
        if (sh == null || sh['status'] != 'approved') continue;
        final branches = sh['shop_branches'] as List? ?? const [];
        final branch = branches.isNotEmpty
            ? branches.first as Map
            : const <String, dynamic>{};

        favorites.add(
          FavoriteEntry(
            branchId: (branch['id'] as String?) ?? (sh['id'] as String),
            shopId: sh['id'] as String,
            shopName:
                (sh['name'] ?? sh['business_name'] ?? 'Wheelix Shop') as String,
            location:
                (branch['address'] as String?) ??
                (branch['name'] as String? ?? ''),
            rating: 5.0,
            imageAsset: _fallbackAssets[i % _fallbackAssets.length],
            imageUrl: sh['logo_url'] as String?,
          ),
        );
      }
      notifyListeners();
    } catch (e) {
      debugPrint('loadFavorites error: $e');
    }
  }

  bool isFavorite(String shopId) => favorites.any((f) => f.shopId == shopId);

  Future<void> toggleFavorite(FavoriteEntry entry) async {
    final exists = isFavorite(entry.shopId);
    if (exists) {
      favorites.removeWhere((f) => f.shopId == entry.shopId);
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
            .eq('shop_id', entry.shopId);
      } else {
        await client.from('favorites').upsert({
          'user_id': user.id,
          'shop_id': entry.shopId,
        }, onConflict: 'user_id,shop_id');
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
      final rows = List<Map<String, dynamic>>.from(
        await client
            .from('bookings')
            .select(
              'id, scheduled_start, status, total_price, shops(name, business_name), shop_branches(name), booking_items(service_title)',
            )
            .eq('customer_id', user.id)
            .order('created_at', ascending: false),
      );

      bookings
        ..clear()
        ..addAll(
          rows.map((r) {
            final shop = r['shops'] is Map ? r['shops'] as Map : const {};
            final br = r['shop_branches'] is Map
                ? r['shop_branches'] as Map
                : const {};
            final scheduledStart = DateTime.tryParse(
              (r['scheduled_start'] as String?) ?? '',
            );
            final items = r['booking_items'] is List
                ? (r['booking_items'] as List)
                      .whereType<Map>()
                      .map((m) => m['service_title'].toString())
                      .toList()
                : const <String>[];
            return BookingRecord(
              id: r['id'] as String,
              referenceCode: (r['id'] as String).substring(0, 8).toUpperCase(),
              shopName:
                  (shop['name'] ?? shop['business_name'] ?? 'Wheelix Shop')
                      as String,
              branchName: (br['name'] as String?) ?? '',
              scheduledDate:
                  scheduledStart?.toIso8601String().split('T').first ?? '',
              scheduledTime: scheduledStart == null
                  ? ''
                  : '${scheduledStart.hour.toString().padLeft(2, '0')}:${scheduledStart.minute.toString().padLeft(2, '0')}',
              status: (r['status'] as String?) ?? 'pending',
              totalPrice: double.tryParse(r['total_price'].toString()) ?? 0,
              itemTitles: items,
            );
          }),
        );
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
      final startsAt = _bookingStart(date, time);
      final endsAt = startsAt.add(Duration(minutes: selection.totalMinutes));
      final row = Map<String, dynamic>.from(
        await client
            .from('bookings')
            .insert({
              'customer_id': user.id,
              'shop_id': selection.shopId,
              'branch_id': selection.branchId,
              'service_id': selection.items.first.id,
              'start_time': startsAt.toIso8601String(),
              'scheduled_start': startsAt.toIso8601String(),
              'end_time': endsAt.toIso8601String(),
              'scheduled_end': endsAt.toIso8601String(),
              'price_at_booking': selection.items.first.price,
              'total_price': selection.totalPrice,
              'currency': 'EGP',
            })
            .select()
            .single(),
      );
      await client
          .from('booking_items')
          .insert(
            selection.items
                .map(
                  (item) => {
                    'booking_id': row['id'],
                    'service_id': item.id,
                    'service_title': item.title,
                    'duration_minutes': item.durationMinutes,
                    'price': item.price,
                  },
                )
                .toList(),
          );
      final record = BookingRecord(
        id: row['id'] as String,
        referenceCode: (row['id'] as String).substring(0, 8).toUpperCase(),
        shopName: selection.shopName,
        branchName: selection.branchName,
        scheduledDate: date,
        scheduledTime: time,
        status: 'pending',
        totalPrice:
            double.tryParse('${row['total_price']}') ?? selection.totalPrice,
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

  DateTime _bookingStart(String date, String time) {
    final match = RegExp(
      r'^(\d{1,2}):(\d{2})\s*(AM|PM)$',
      caseSensitive: false,
    ).firstMatch(time);
    if (match == null) return DateTime.parse('${date}T09:00:00');
    var hour = int.parse(match.group(1)!);
    final minute = int.parse(match.group(2)!);
    final isPm = match.group(3)!.toUpperCase() == 'PM';
    if (isPm && hour != 12) hour += 12;
    if (!isPm && hour == 12) hour = 0;
    return DateTime.parse(
      '${date}T${hour.toString().padLeft(2, '0')}:${minute.toString().padLeft(2, '0')}:00',
    );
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
  const WheelixScope({super.key, required AppState state, required super.child})
    : super(notifier: state);

  static AppState of(BuildContext context) {
    final scope = context.dependOnInheritedWidgetOfExactType<WheelixScope>();
    assert(scope != null, 'WheelixScope not found in widget tree');
    return scope!.notifier!;
  }
}
