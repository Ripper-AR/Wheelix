import 'package:flutter/material.dart';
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
  final _branchAddrCtrl = TextEditingController(text: 'Abbas El Akkad St, Cairo');
  final _latCtrl = TextEditingController(text: '30.0561');
  final _lngCtrl = TextEditingController(text: '31.3301');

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
      _latCtrl,
      _lngCtrl,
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
          await client.auth.signUp(
            email: _emailCtrl.text.trim(),
            password: _passwordCtrl.text,
            data: {
              'first_name': _ownerFirstCtrl.text.trim(),
              'last_name': _ownerLastCtrl.text.trim(),
              'phone': _phoneCtrl.text.trim(),
            },
          );
        }
        await client.rpc('register_shop_application', params: {
          'p_shop_name': _shopNameCtrl.text.trim(),
          'p_description': _shopDescCtrl.text.trim(),
          'p_phone': _phoneCtrl.text.trim(),
          'p_branches': [
            {
              'name': _branchNameCtrl.text.trim(),
              'address': _branchAddrCtrl.text.trim(),
              'latitude': double.tryParse(_latCtrl.text.trim()),
              'longitude': double.tryParse(_lngCtrl.text.trim()),
              'capacity': 2,
            }
          ],
          'p_services': _items
              .map((i) => {
                    'category_id': i.categoryId,
                    'title': i.title,
                    'price': i.price,
                    'duration_minutes': i.durationMinutes,
                  })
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
            }
          ],
          'p_photo_urls': const <String>[],
        });
      }
      if (!mounted) return;
      Navigator.of(context).pushReplacement(
        MaterialPageRoute(builder: (_) => const ShopConfirmScreen()),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text('Could not register shop: $e')));
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = WheelixScope.of(context);
    _selectedCatId ??=
        state.categories.isNotEmpty ? state.categories.first.id : null;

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
                      Expanded(child: _field(_ownerFirstCtrl, 'Owner First Name')),
                      const SizedBox(width: 10),
                      Expanded(child: _field(_ownerLastCtrl, 'Owner Last Name')),
                    ],
                  ),
                  _field(_emailCtrl, 'Owner Email',
                      type: TextInputType.emailAddress),
                  _field(_phoneCtrl, 'Phone', type: TextInputType.phone),
                  _field(_passwordCtrl, 'Password', obscure: true),
                ] else if (_step == 1) ...[
                  _field(_branchNameCtrl, 'Branch Name'),
                  _field(_branchAddrCtrl, 'Address'),
                  Row(
                    children: [
                      Expanded(
                          child: _field(_latCtrl, 'Latitude',
                              type: TextInputType.number)),
                      const SizedBox(width: 10),
                      Expanded(
                          child: _field(_lngCtrl, 'Longitude',
                              type: TextInputType.number)),
                    ],
                  ),
                  const Text(
                    'Tip: Coordinates are saved for the branch pin on the driver map.',
                    style: TextStyle(
                        fontSize: 12, color: WheelixColors.lightMuted),
                  ),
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
                        .map((c) => DropdownMenuItem(
                              value: c.id,
                              child: Text('${c.icon} ${c.name}'),
                            ))
                        .toList(),
                    onChanged: (v) => setState(() => _selectedCatId = v),
                  ),
                  const SizedBox(height: 12),
                  _field(_svcTitleCtrl, 'Item Title (e.g. Tire Fitting)'),
                  Row(
                    children: [
                      Expanded(
                          child: _field(_svcPriceCtrl, 'Price (EGP)',
                              type: TextInputType.number)),
                      const SizedBox(width: 10),
                      Expanded(
                          child: _field(_svcDurCtrl, 'Duration (min)',
                              type: TextInputType.number)),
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
                      if (title.isEmpty || price == null || _selectedCatId == null) {
                        return;
                      }
                      final cat = state.categories
                          .firstWhere((c) => c.id == _selectedCatId);
                      setState(() {
                        _items.add(_DraftServiceItem(
                          categoryId: cat.id,
                          categoryName: cat.name,
                          title: title,
                          price: price,
                          durationMinutes: dur,
                        ));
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
                        title: Text(it.title,
                            style: const TextStyle(fontWeight: FontWeight.w700)),
                        subtitle: Text(
                            '${it.categoryName} · ${it.price.toStringAsFixed(0)} EGP · ${it.durationMinutes} min'),
                        trailing: IconButton(
                          icon: const Icon(Icons.delete_outline),
                          onPressed: () => setState(() => _items.remove(it)),
                        ),
                      ),
                    ),
                  ),
                ] else if (_step == 3) ...[
                  const Text('Daily Opening Hours',
                      style: TextStyle(fontWeight: FontWeight.w800)),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Expanded(child: _field(_openCtrl, 'Open (HH:MM)')),
                      const SizedBox(width: 10),
                      Expanded(child: _field(_closeCtrl, 'Close (HH:MM)')),
                    ],
                  ),
                  const SizedBox(height: 12),
                  const Text('Daily Break',
                      style: TextStyle(fontWeight: FontWeight.w800)),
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
                                fontSize: 18, fontWeight: FontWeight.w800),
                          ),
                          const SizedBox(height: 6),
                          Text('Branch: ${_branchNameCtrl.text} · ${_branchAddrCtrl.text}'),
                          Text('Coordinates: ${_latCtrl.text}, ${_lngCtrl.text}'),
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
