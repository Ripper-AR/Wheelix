import 'dart:math';

import 'package:flutter/foundation.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../models/wheelix_service.dart';

const supabaseUrl = String.fromEnvironment('SUPABASE_URL');
const supabasePublishableKey = String.fromEnvironment(
  'SUPABASE_PUBLISHABLE_KEY',
);
const isSupabaseConfigured = supabaseUrl != '' && supabasePublishableKey != '';
const isPreviewMode =
    !isSupabaseConfigured &&
    bool.fromEnvironment('ALLOW_DEMO_MODE', defaultValue: !kReleaseMode);

class WheelixRepository {
  final List<Map<String, dynamic>> _previewBookings = [];

  SupabaseClient get _client => Supabase.instance.client;

  User? get currentUser =>
      isSupabaseConfigured ? _client.auth.currentUser : null;

  Stream<AuthState> get authChanges => _client.auth.onAuthStateChange;

  Future<List<WheelixService>> loadServices() async {
    if (isPreviewMode) return WheelixService.demoServices;
    if (!isSupabaseConfigured) {
      throw StateError('Supabase is not configured.');
    }

    final response = await _client
        .from('services')
        .select(
          'id,shop_id,branch_id,name,description,price,currency,duration_minutes,'
          'shops(business_name),service_categories(name)',
        )
        .eq('is_active', true);
    final rows = List<Map<String, dynamic>>.from(response);
    if (rows.isEmpty) return const [];

    final shopIds = rows
        .map((row) => row['shop_id'] as String)
        .toSet()
        .toList();
    final branchRows = await _client
        .from('shop_branches')
        .select('id,shop_id,name,address')
        .eq('is_active', true)
        .inFilter('shop_id', shopIds);
    final branchById = <String, Map<String, dynamic>>{};
    final branchByShop = <String, Map<String, dynamic>>{};
    for (final value in branchRows) {
      final branch = Map<String, dynamic>.from(value);
      branchById[branch['id'] as String] = branch;
      branchByShop.putIfAbsent(branch['shop_id'] as String, () => branch);
    }

    return rows.map((row) {
      final shopId = row['shop_id'] as String;
      final shop = _relatedRecord(row['shops']);
      final category = _relatedRecord(row['service_categories']);
      final branchId =
          row['branch_id'] as String? ?? branchByShop[shopId]?['id'] as String?;
      final branch = branchId == null ? null : branchById[branchId];

      return WheelixService(
        id: row['id'] as String,
        shopId: shopId,
        branchId: branchId,
        name: row['name'] as String,
        category: category['name'] as String? ?? 'Service',
        description: row['description'] as String? ?? '',
        provider: shop['business_name'] as String? ?? 'Wheelix shop',
        location: branch?['name'] as String? ?? 'Nearby',
        price: double.parse(row['price'].toString()),
        currency: (row['currency'] as String? ?? 'EGP').trim(),
        durationMinutes: row['duration_minutes'] as int,
        imageAsset: 'assets/images/1.jpg',
      );
    }).toList();
  }

  Future<String> createBooking({
    required WheelixService service,
    required DateTime startTime,
    required String paymentMethod,
    required String idempotencyKey,
  }) async {
    if (isPreviewMode) {
      if (service.id == null || service.branchId == null) {
        final bookingId = newIdempotencyKey();
        _previewBookings.insert(0, {
          'id': bookingId,
          'start_time': startTime.toIso8601String(),
          'end_time': startTime
              .add(Duration(minutes: service.durationMinutes))
              .toIso8601String(),
          'status': 'pending',
          'payment_method': paymentMethod,
          'payment_status': 'unpaid',
          'price_at_booking': service.price,
          'currency': service.currency,
          'services': {'name': service.name},
          'shops': {'business_name': service.provider},
        });
        return bookingId;
      }
      throw StateError('This service is not connected to a live shop.');
    }
    if (!isSupabaseConfigured) {
      throw StateError('Supabase is not configured.');
    }
    if (currentUser == null) {
      throw StateError('Sign in before creating a booking.');
    }
    if (service.id == null || service.branchId == null) {
      throw StateError(
        'This sample service is not connected to a live branch.',
      );
    }

    final result = await _client.rpc(
      'create_atomic_booking',
      params: {
        'p_branch_id': service.branchId,
        'p_service_id': service.id,
        'p_start_time': startTime.toUtc().toIso8601String(),
        'p_payment_method': paymentMethod,
        'p_idempotency_key': idempotencyKey,
      },
    );
    if (result is! String) {
      throw const FormatException('Booking RPC returned an invalid response.');
    }
    return result;
  }

  Future<List<Map<String, dynamic>>> loadBookings() async {
    if (isPreviewMode) return List.of(_previewBookings);
    if (!isSupabaseConfigured) {
      throw StateError('Supabase is not configured.');
    }
    if (currentUser == null) {
      throw StateError('Sign in to view your bookings.');
    }

    final response = await _client
        .from('bookings')
        .select(
          'id,start_time,end_time,status,payment_method,payment_status,'
          'price_at_booking,currency,services(name),shops(business_name)',
        )
        .order('start_time', ascending: false);
    return List<Map<String, dynamic>>.from(response);
  }

  Future<Set<String>> loadFavoriteServiceIds() async {
    final user = currentUser;
    if (user == null) return {};
    final response = await _client
        .from('favorites')
        .select('service_id')
        .eq('user_id', user.id);
    final rows = List<Map<String, dynamic>>.from(response);
    return rows.map((row) => row['service_id']).whereType<String>().toSet();
  }

  Future<void> setFavorite(String serviceId, {required bool isFavorite}) async {
    final user = currentUser;
    if (user == null) throw StateError('Sign in to save favorites.');
    if (isFavorite) {
      await _client.from('favorites').insert({
        'user_id': user.id,
        'service_id': serviceId,
      });
    } else {
      await _client
          .from('favorites')
          .delete()
          .eq('user_id', user.id)
          .eq('service_id', serviceId);
    }
  }

  Future<String?> loadCurrentRole() async {
    final user = currentUser;
    if (user == null) return null;
    final profile = await _client
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();
    return profile['role'] as String?;
  }

  Future<void> signOut() async {
    await _client.auth.signOut();
  }

  String newIdempotencyKey() {
    final random = Random.secure();
    final bytes = List<int>.generate(16, (_) => random.nextInt(256));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    final hex = bytes
        .map((byte) => byte.toRadixString(16).padLeft(2, '0'))
        .join();
    return '${hex.substring(0, 8)}-${hex.substring(8, 12)}-'
        '${hex.substring(12, 16)}-${hex.substring(16, 20)}-${hex.substring(20)}';
  }

  Map<String, dynamic> _relatedRecord(dynamic value) {
    if (value is Map<String, dynamic>) return value;
    if (value is List && value.isNotEmpty && value.first is Map) {
      return Map<String, dynamic>.from(value.first as Map);
    }
    return const {};
  }
}
