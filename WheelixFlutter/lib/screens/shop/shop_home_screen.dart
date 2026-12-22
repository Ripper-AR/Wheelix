import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import '../../theme/wheelix_theme.dart';
import 'qr_checkin_screen.dart';
import 'shop_login_screen.dart';
import 'shop_services_screen.dart';

class ShopHomeScreen extends StatefulWidget {
  const ShopHomeScreen({super.key});
  @override
  State<ShopHomeScreen> createState() => _ShopHomeScreenState();
}

class _ShopHomeScreenState extends State<ShopHomeScreen> {
  bool _loading = true;
  String? _error;
  List<Map<String, dynamic>> _shops = [], _branches = [], _bookings = [];
  String? _branchId;
  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final c = Supabase.instance.client;
      final u = c.auth.currentUser;
      if (u == null) throw StateError('Please sign in again.');
      _shops = List<Map<String, dynamic>>.from(
        await c.from('shops').select('id').eq('owner_id', u.id),
      );
      final ids = _shops.map((x) => x['id']).toList();
      _branches = ids.isEmpty
          ? []
          : List<Map<String, dynamic>>.from(
              await c
                  .from('shop_branches')
                  .select('id,shop_id,name')
                  .inFilter('shop_id', ids)
                  .eq('is_active', true),
            );
      _bookings = ids.isEmpty
          ? []
          : List<Map<String, dynamic>>.from(
              await c
                  .from('bookings')
                  .select(
                    'id,branch_id,status,total_price,scheduled_start,profiles!bookings_customer_id_fkey(display_name,full_name),booking_items(service_title)',
                  )
                  .inFilter('shop_id', ids)
                  .order('scheduled_start'),
            );
      _error = null;
    } catch (e) {
      _error = e.toString();
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final q = _branchId == null
        ? _bookings
        : _bookings.where((b) => b['branch_id'] == _branchId).toList();
    final active = q
        .where((b) => !['completed', 'cancelled'].contains(b['status']))
        .toList();
    final revenue = q
        .where((b) => b['status'] == 'completed')
        .fold<num>(0, (x, b) => x + (b['total_price'] as num? ?? 0));
    return Scaffold(
      appBar: AppBar(
        title: const Text('Shop Dashboard'),
        actions: [
          IconButton(
            onPressed: () => Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => const QrCheckinScreen()),
            ).then((_) => _load()),
            icon: const Icon(Icons.qr_code_scanner),
            tooltip: 'Scan customer QR',
          ),
          IconButton(
            onPressed: () => Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => const ShopServicesScreen()),
            ).then((_) => _load()),
            icon: const Icon(Icons.design_services_outlined),
            tooltip: 'Manage services',
          ),
          IconButton(
            onPressed: () async {
              await Supabase.instance.client.auth.signOut();
              if (context.mounted)
                Navigator.pushReplacement(
                  context,
                  MaterialPageRoute(builder: (_) => const ShopLoginScreen()),
                );
            },
            icon: const Icon(Icons.logout),
          ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
          ? Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Text(
                  'Could not load shop operations:\n$_error',
                  textAlign: TextAlign.center,
                ),
              ),
            )
          : RefreshIndicator(
              onRefresh: _load,
              child: ListView(
                padding: const EdgeInsets.all(18),
                children: [
                  SizedBox(
                    height: 38,
                    child: ListView(
                      scrollDirection: Axis.horizontal,
                      children: [
                        ChoiceChip(
                          label: const Text('All branches'),
                          selected: _branchId == null,
                          onSelected: (_) => setState(() => _branchId = null),
                        ),
                        ..._branches.map(
                          (b) => Padding(
                            padding: const EdgeInsets.only(left: 8),
                            child: ChoiceChip(
                              label: Text(b['name'].toString()),
                              selected: _branchId == b['id'],
                              onSelected: (_) =>
                                  setState(() => _branchId = b['id']),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      _kpi(
                        'Active queue',
                        '${active.length}',
                        Icons.directions_car_outlined,
                      ),
                      const SizedBox(width: 12),
                      _kpi(
                        'Today revenue',
                        'EGP $revenue',
                        Icons.payments_outlined,
                      ),
                    ],
                  ),
                  const SizedBox(height: 20),
                  const Text(
                    'Live queue',
                    style: TextStyle(fontWeight: FontWeight.w800, fontSize: 17),
                  ),
                  const SizedBox(height: 8),
                  if (q.isEmpty)
                    const Padding(
                      padding: EdgeInsets.all(24),
                      child: Center(
                        child: Text('No bookings for this branch.'),
                      ),
                    ),
                  ...q.map((b) {
                    final profile = b['profiles'] is Map
                        ? b['profiles'] as Map
                        : {};
                    final items = (b['booking_items'] as List?) ?? [];
                    final name =
                        profile['display_name'] ??
                        profile['full_name'] ??
                        'Customer';
                    return Card(
                      child: ListTile(
                        title: Text(name.toString()),
                        subtitle: Text(
                          '${items.map((x) => (x as Map)['service_title']).join(', ')}\n${b['scheduled_start'] ?? ''}',
                        ),
                        isThreeLine: true,
                        trailing: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Text(
                              (b['status'] ?? 'pending').toString(),
                              style: const TextStyle(
                                color: WheelixColors.accent,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            Text('EGP ${b['total_price'] ?? 0}'),
                          ],
                        ),
                      ),
                    );
                  }),
                ],
              ),
            ),
    );
  }

  Widget _kpi(String label, String value, IconData icon) => Expanded(
    child: Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: WheelixColors.lightBorder),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: WheelixColors.accent),
          const SizedBox(height: 8),
          Text(
            value,
            style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 18),
          ),
          Text(
            label,
            style: const TextStyle(
              color: WheelixColors.lightMuted,
              fontSize: 12,
            ),
          ),
        ],
      ),
    ),
  );
}
