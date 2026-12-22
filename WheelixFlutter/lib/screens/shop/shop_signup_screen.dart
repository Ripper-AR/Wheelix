import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:http/http.dart' as http;
import 'package:latlong2/latlong.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../services/supabase_config.dart';
import '../../state/app_state.dart';
import '../../theme/wheelix_theme.dart';
import 'shop_confirm_screen.dart';

class _DraftServiceItem {
  _DraftServiceItem({
    required this.categoryId,
    required this.categoryName,
    required this.title,
    required this.price,
    required this.durationMinutes,
  });

  final String categoryId;
  final String categoryName;
  final String title;
  final double price;
  final int durationMinutes;
}

class ShopSignupScreen extends StatefulWidget {
  const ShopSignupScreen({super.key});

  @override
  State<ShopSignupScreen> createState() => _ShopSignupScreenState();
}

class _ShopSignupScreenState extends State<ShopSignupScreen> {
  static const _steps = ['INFO', 'BRANCH', 'SERVICES', 'HOURS', 'SUMMARY'];
  int _step = 0;
  bool _submitting = false;

  final _ownerFirstCtrl = TextEditingController();
  final _ownerLastCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  final _shopNameCtrl = TextEditingController();
  final _shopDescCtrl = TextEditingController();

  final _branchNameCtrl = TextEditingController(text: 'Nasr City');
  final _branchAddrCtrl = TextEditingController(
    text: 'Abbas El Akkad St, Cairo',
  );
  final _locationSearchCtrl = TextEditingController();
  final _branchMapController = MapController();
  LatLng _branchPoint = const LatLng(30.0561, 31.3301);
  List<Map<String, dynamic>> _locationResults = [];
  bool _searchingLocations = false;
  bool _resolvingAddress = false;
  String? _locationSearchError;
  int _locationRequestId = 0;
  Future<void> _nominatimQueue = Future<void>.value();
  DateTime _lastNominatimRequest = DateTime.fromMillisecondsSinceEpoch(0);

  final _svcTitleCtrl = TextEditingController();
  final _svcPriceCtrl = TextEditingController();
  final _svcDurCtrl = TextEditingController(text: '45');
  String? _selectedCatId;
  final List<_DraftServiceItem> _items = [];

  final _openCtrl = TextEditingController(text: '09:00');
  final _closeCtrl = TextEditingController(text: '21:00');
  final _breakTitleCtrl = TextEditingController(text: 'Lunch Break');
  final _breakStartCtrl = TextEditingController(text: '13:00');
  final _breakEndCtrl = TextEditingController(text: '13:45');

  @override
  void dispose() {
    for (final c in [
      _ownerFirstCtrl,
      _ownerLastCtrl,
      _emailCtrl,
      _phoneCtrl,
      _passwordCtrl,
      _shopNameCtrl,
      _shopDescCtrl,
      _branchNameCtrl,
      _branchAddrCtrl,
      _locationSearchCtrl,
      _svcTitleCtrl,
      _svcPriceCtrl,
      _svcDurCtrl,
      _openCtrl,
      _closeCtrl,
      _breakTitleCtrl,
      _breakStartCtrl,
      _breakEndCtrl,
    ]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _submit(AppState state) async {
    setState(() => _submitting = true);
    try {
      if (isSupabaseConfigured) {
        final client = Supabase.instance.client;
        if (client.auth.currentUser == null) {
          final result = await client.auth.signUp(
            email: _emailCtrl.text.trim(),
            password: _passwordCtrl.text,
            data: {
              'full_name':
                  '${_ownerFirstCtrl.text.trim()} ${_ownerLastCtrl.text.trim()}'
                      .trim(),
              'display_name':
                  '${_ownerFirstCtrl.text.trim()} ${_ownerLastCtrl.text.trim()}'
                      .trim(),
              'phone': _phoneCtrl.text.trim(),
            },
          );
          if (result.session == null) {
            if (!mounted) return;
            ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(
                content: Text(
                  'Account created. Confirm your email, then sign in before submitting your shop application.',
                ),
              ),
            );
            return;
          }
        }
        if (client.auth.currentSession == null) {
          throw StateError(
            'Please sign in with a confirmed account before submitting a shop application.',
          );
        }
        await client.rpc(
          'register_shop_application',
          params: {
            'p_shop_name': _shopNameCtrl.text.trim(),
            'p_description': _shopDescCtrl.text.trim(),
            'p_phone': _phoneCtrl.text.trim(),
            'p_branches': [
              {
                'name': _branchNameCtrl.text.trim(),
                'address': _branchAddrCtrl.text.trim(),
                'latitude': _branchPoint.latitude,
                'longitude': _branchPoint.longitude,
                'capacity': 2,
              },
            ],
            'p_services': _items
                .map(
                  (i) => {
                    'category_id': i.categoryId,
                    'title': i.title,
                    'price': i.price,
                    'duration_minutes': i.durationMinutes,
                  },
                )
                .toList(),
            'p_hours': List.generate(
              7,
              (d) => {
                'day_of_week': d,
                'open_time': _openCtrl.text.trim(),
                'close_time': _closeCtrl.text.trim(),
                'is_closed': false,
              },
            ),
            'p_breaks': [
              {
                'title': _breakTitleCtrl.text.trim(),
                'start_time': _breakStartCtrl.text.trim(),
                'end_time': _breakEndCtrl.text.trim(),
              },
            ],
            'p_photo_urls': const <String>[],
          },
        );
      }
      if (!mounted) return;
      Navigator.of(context).pushReplacement(
        MaterialPageRoute(builder: (_) => const ShopConfirmScreen()),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text('Could not register shop: $e')));
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  Future<void> _searchLocations() async {
    final query = _locationSearchCtrl.text.trim();
    if (query.isEmpty) return;

    setState(() {
      _searchingLocations = true;
      _locationSearchError = null;
      _locationResults = [];
    });
    try {
      final response = await _nominatimGet(
        Uri.https('nominatim.openstreetmap.org', '/search', {
          'q': query,
          'format': 'jsonv2',
          'addressdetails': '1',
          'limit': '5',
          'countrycodes': 'eg',
        }),
      );
      if (response.statusCode != 200) {
        throw Exception('Location search is temporarily unavailable.');
      }
      final results = (jsonDecode(response.body) as List<dynamic>)
          .whereType<Map<String, dynamic>>()
          .toList();
      if (!mounted) return;
      setState(() {
        _locationResults = results;
        if (results.isEmpty) _locationSearchError = 'No matching places found.';
      });
    } catch (_) {
      if (mounted) {
        setState(
          () => _locationSearchError =
              'Could not search places. Check your connection and try again.',
        );
      }
    } finally {
      if (mounted) setState(() => _searchingLocations = false);
    }
  }

  Future<http.Response> _nominatimGet(Uri uri) {
    final response = _nominatimQueue.then((_) async {
      final elapsed = DateTime.now().difference(_lastNominatimRequest);
      if (elapsed < const Duration(seconds: 1)) {
        await Future<void>.delayed(const Duration(seconds: 1) - elapsed);
      }
      _lastNominatimRequest = DateTime.now();
      return http.get(
        uri,
        headers: const {
          'User-Agent': 'Wheelix/1.0 (shop location picker)',
          'Accept-Language': 'en',
        },
      );
    });
    _nominatimQueue = response.then<void>(
      (_) {},
      onError: (Object error, StackTrace stackTrace) {},
    );
    return response;
  }

  Future<void> _selectLocation(Map<String, dynamic> result) async {
    final latitude = double.tryParse(result['lat']?.toString() ?? '');
    final longitude = double.tryParse(result['lon']?.toString() ?? '');
    if (latitude == null || longitude == null) return;

    final point = LatLng(latitude, longitude);
    final address = result['display_name']?.toString();
    setState(() {
      _branchPoint = point;
      if (address != null && address.isNotEmpty) {
        _branchAddrCtrl.text = address;
      }
      _locationResults = [];
      _locationSearchError = null;
      _resolvingAddress = false;
    });
    _branchMapController.move(point, 16);
  }

  Future<void> _selectMapPoint(LatLng point) async {
    final requestId = ++_locationRequestId;
    setState(() {
      _branchPoint = point;
      _locationResults = [];
      _locationSearchError = null;
      _resolvingAddress = true;
    });
    try {
      final response = await _nominatimGet(
        Uri.https('nominatim.openstreetmap.org', '/reverse', {
          'lat': point.latitude.toString(),
          'lon': point.longitude.toString(),
          'format': 'jsonv2',
          'zoom': '18',
        }),
      );
      if (response.statusCode != 200) return;
      final result = jsonDecode(response.body) as Map<String, dynamic>;
      final address = result['display_name']?.toString();
      if (!mounted || requestId != _locationRequestId) return;
      if (address != null && address.isNotEmpty) {
        setState(() => _branchAddrCtrl.text = address);
      }
    } catch (_) {
      // The selected pin remains usable even if reverse lookup is unavailable.
    } finally {
      if (mounted && requestId == _locationRequestId) {
        setState(() => _resolvingAddress = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = WheelixScope.of(context);
    _selectedCatId ??= state.categories.isNotEmpty
        ? state.categories.first.id
        : null;

    return Scaffold(
      backgroundColor: WheelixColors.warmCream,
      appBar: AppBar(
        backgroundColor: WheelixColors.warmCream,
        surfaceTintColor: Colors.transparent,
        title: const Text(
          'Shop Registration',
          style: TextStyle(fontWeight: FontWeight.w800),
        ),
      ),
      body: Column(
        children: [
          // Stepper chips
          SizedBox(
            height: 44,
            child: ListView.separated(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              scrollDirection: Axis.horizontal,
              itemCount: _steps.length,
              separatorBuilder: (_, _) => const SizedBox(width: 8),
              itemBuilder: (_, i) {
                final active = i == _step;
                return ChoiceChip(
                  label: Text(_steps[i]),
                  selected: active,
                  selectedColor: WheelixColors.accent,
                  labelStyle: TextStyle(
                    color: active ? Colors.white : WheelixColors.warmDarkText,
                    fontWeight: FontWeight.w700,
                    fontSize: 12,
                  ),
                  onSelected: (_) => setState(() => _step = i),
                );
              },
            ),
          ),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(20),
              children: [
                if (_step == 0) ...[
                  _field(_shopNameCtrl, 'Shop Name'),
                  _field(_shopDescCtrl, 'Short Description'),
                  Row(
                    children: [
                      Expanded(
                        child: _field(_ownerFirstCtrl, 'Owner First Name'),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: _field(_ownerLastCtrl, 'Owner Last Name'),
                      ),
                    ],
                  ),
                  _field(
                    _emailCtrl,
                    'Owner Email',
                    type: TextInputType.emailAddress,
                  ),
                  _field(_phoneCtrl, 'Phone', type: TextInputType.phone),
                  _field(_passwordCtrl, 'Password', obscure: true),
                ] else if (_step == 1) ...[
                  _field(_branchNameCtrl, 'Branch / Location Name'),
                  Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: TextField(
                      controller: _locationSearchCtrl,
                      textInputAction: TextInputAction.search,
                      onSubmitted: (_) => _searchLocations(),
                      decoration: InputDecoration(
                        labelText: 'Search for a place or street',
                        prefixIcon: const Icon(Icons.search),
                        suffixIcon: IconButton(
                          tooltip: 'Search map',
                          onPressed: _searchingLocations
                              ? null
                              : _searchLocations,
                          icon: _searchingLocations
                              ? const SizedBox.square(
                                  dimension: 18,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                  ),
                                )
                              : const Icon(Icons.arrow_forward),
                        ),
                        filled: true,
                        fillColor: Colors.white,
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                    ),
                  ),
                  if (_locationSearchError != null)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: Text(
                        _locationSearchError!,
                        style: const TextStyle(
                          color: WheelixColors.pendingText,
                          fontSize: 13,
                        ),
                      ),
                    ),
                  if (_locationResults.isNotEmpty)
                    Card(
                      color: Colors.white,
                      margin: const EdgeInsets.only(bottom: 12),
                      clipBehavior: Clip.antiAlias,
                      child: Column(
                        children: _locationResults.map((result) {
                          final title = result['name']?.toString();
                          final displayName =
                              result['display_name']?.toString() ?? '';
                          return ListTile(
                            leading: const Icon(Icons.location_on_outlined),
                            title: Text(
                              title == null || title.isEmpty
                                  ? displayName
                                  : title,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                            subtitle: Text(
                              displayName,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                            ),
                            onTap: () => _selectLocation(result),
                          );
                        }).toList(),
                      ),
                    ),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(12),
                    child: SizedBox(
                      height: 300,
                      child: Stack(
                        children: [
                          FlutterMap(
                            mapController: _branchMapController,
                            options: MapOptions(
                              initialCenter: _branchPoint,
                              initialZoom: 15,
                              onTap: (_, point) => _selectMapPoint(point),
                            ),
                            children: [
                              TileLayer(
                                urlTemplate:
                                    'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                                userAgentPackageName: 'com.wheelix.wheelix',
                              ),
                              MarkerLayer(
                                markers: [
                                  Marker(
                                    point: _branchPoint,
                                    width: 48,
                                    height: 56,
                                    alignment: Alignment.topCenter,
                                    child: const Icon(
                                      Icons.location_on,
                                      color: WheelixColors.accent,
                                      size: 48,
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ),
                          Positioned(
                            top: 10,
                            right: 10,
                            child: Material(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(10),
                              child: IconButton(
                                tooltip: 'Center on selected pin',
                                onPressed: () =>
                                    _branchMapController.move(_branchPoint, 15),
                                icon: const Icon(Icons.center_focus_strong),
                              ),
                            ),
                          ),
                          Positioned(
                            right: 6,
                            bottom: 4,
                            child: DecoratedBox(
                              decoration: BoxDecoration(
                                color: Colors.white.withValues(alpha: 0.9),
                                borderRadius: BorderRadius.circular(4),
                              ),
                              child: const Padding(
                                padding: EdgeInsets.symmetric(
                                  horizontal: 5,
                                  vertical: 2,
                                ),
                                child: Text(
                                  '© OpenStreetMap contributors',
                                  style: TextStyle(fontSize: 10),
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    _resolvingAddress
                        ? 'Finding this place...'
                        : 'Tap the map to drop the pin. The address will fill in automatically.',
                    style: const TextStyle(
                      fontSize: 12,
                      color: WheelixColors.lightMuted,
                    ),
                  ),
                  const SizedBox(height: 12),
                  _field(_branchAddrCtrl, 'Street address or landmark'),
                ] else if (_step == 2) ...[
                  DropdownButtonFormField<String>(
                    initialValue: _selectedCatId,
                    decoration: InputDecoration(
                      labelText: 'Service Category (managed by Admin)',
                      filled: true,
                      fillColor: Colors.white,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12),
                      ),
                    ),
                    items: state.categories
                        .map(
                          (c) => DropdownMenuItem(
                            value: c.id,
                            child: Text('${c.icon} ${c.name}'),
                          ),
                        )
                        .toList(),
                    onChanged: (v) => setState(() => _selectedCatId = v),
                  ),
                  const SizedBox(height: 12),
                  _field(_svcTitleCtrl, 'Item Title (e.g. Tire Fitting)'),
                  Row(
                    children: [
                      Expanded(
                        child: _field(
                          _svcPriceCtrl,
                          'Price (EGP)',
                          type: TextInputType.number,
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: _field(
                          _svcDurCtrl,
                          'Duration (min)',
                          type: TextInputType.number,
                        ),
                      ),
                    ],
                  ),
                  ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: WheelixColors.accent,
                      foregroundColor: Colors.white,
                    ),
                    onPressed: () {
                      final title = _svcTitleCtrl.text.trim();
                      final price = double.tryParse(_svcPriceCtrl.text.trim());
                      final dur = int.tryParse(_svcDurCtrl.text.trim()) ?? 30;
                      if (title.isEmpty ||
                          price == null ||
                          _selectedCatId == null) {
                        return;
                      }
                      final cat = state.categories.firstWhere(
                        (c) => c.id == _selectedCatId,
                      );
                      setState(() {
                        _items.add(
                          _DraftServiceItem(
                            categoryId: cat.id,
                            categoryName: cat.name,
                            title: title,
                            price: price,
                            durationMinutes: dur,
                          ),
                        );
                        _svcTitleCtrl.clear();
                        _svcPriceCtrl.clear();
                      });
                    },
                    icon: const Icon(Icons.add),
                    label: const Text('Add Service Item'),
                  ),
                  const SizedBox(height: 14),
                  ..._items.map(
                    (it) => Card(
                      color: Colors.white,
                      child: ListTile(
                        title: Text(
                          it.title,
                          style: const TextStyle(fontWeight: FontWeight.w700),
                        ),
                        subtitle: Text(
                          '${it.categoryName} · ${it.price.toStringAsFixed(0)} EGP · ${it.durationMinutes} min',
                        ),
                        trailing: IconButton(
                          icon: const Icon(Icons.delete_outline),
                          onPressed: () => setState(() => _items.remove(it)),
                        ),
                      ),
                    ),
                  ),
                ] else if (_step == 3) ...[
                  const Text(
                    'Daily Opening Hours',
                    style: TextStyle(fontWeight: FontWeight.w800),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Expanded(child: _field(_openCtrl, 'Open (HH:MM)')),
                      const SizedBox(width: 10),
                      Expanded(child: _field(_closeCtrl, 'Close (HH:MM)')),
                    ],
                  ),
                  const SizedBox(height: 12),
                  const Text(
                    'Daily Break',
                    style: TextStyle(fontWeight: FontWeight.w800),
                  ),
                  const SizedBox(height: 8),
                  _field(_breakTitleCtrl, 'Break Title'),
                  Row(
                    children: [
                      Expanded(child: _field(_breakStartCtrl, 'From (HH:MM)')),
                      const SizedBox(width: 10),
                      Expanded(child: _field(_breakEndCtrl, 'To (HH:MM)')),
                    ],
                  ),
                ] else ...[
                  Card(
                    color: Colors.white,
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            _shopNameCtrl.text.trim().isEmpty
                                ? 'Your Shop'
                                : _shopNameCtrl.text.trim(),
                            style: const TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            'Branch: ${_branchNameCtrl.text} · ${_branchAddrCtrl.text}',
                          ),
                          Text('Location pin selected on map'),
                          Text('Hours: ${_openCtrl.text} – ${_closeCtrl.text}'),
                          Text('Items added: ${_items.length}'),
                          const SizedBox(height: 10),
                          const Text(
                            'Your shop will be created with status PENDING and hidden from drivers until approved by an admin.',
                            style: TextStyle(
                              fontSize: 12,
                              color: WheelixColors.pendingText,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
            child: Row(
              children: [
                if (_step > 0) ...[
                  Expanded(
                    child: OutlinedButton(
                      onPressed: () => setState(() => _step--),
                      child: const Text('Back'),
                    ),
                  ),
                  const SizedBox(width: 12),
                ],
                Expanded(
                  flex: 2,
                  child: SizedBox(
                    height: 50,
                    child: ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: WheelixColors.accent,
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                      onPressed: _submitting
                          ? null
                          : () {
                              if (_step < _steps.length - 1) {
                                setState(() => _step++);
                              } else {
                                _submit(state);
                              }
                            },
                      child: Text(
                        _step < _steps.length - 1
                            ? 'Next'
                            : (_submitting
                                  ? 'Submitting...'
                                  : 'Submit Application'),
                        style: const TextStyle(fontWeight: FontWeight.w800),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _field(
    TextEditingController ctrl,
    String label, {
    bool obscure = false,
    TextInputType? type,
  }) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: TextField(
        controller: ctrl,
        obscureText: obscure,
        keyboardType: type,
        decoration: InputDecoration(
          labelText: label,
          filled: true,
          fillColor: Colors.white,
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
            borderSide: const BorderSide(color: WheelixColors.lightBorder),
          ),
        ),
      ),
    );
  }
}
