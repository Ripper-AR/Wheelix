import 'package:flutter/material.dart';

import '../../theme/wheelix_theme.dart';
import 'shop_employees_screen.dart';
import 'shop_login_screen.dart';

class ShopHomeScreen extends StatefulWidget {
  const ShopHomeScreen({super.key});

  @override
  State<ShopHomeScreen> createState() => _ShopHomeScreenState();
}

class _ShopHomeScreenState extends State<ShopHomeScreen> {
  final _scaffoldKey = GlobalKey<ScaffoldState>();
  String _location = 'ALL';
  static const _locations = ['ALL', 'Nasr City', 'Maadi', 'Heliopolis'];

  static const _queue = [
    (
      loc: 'Nasr City',
      customer: 'Omar Selim',
      vehicle: 'Toyota Corolla',
      service: 'Premium Wash + Wax',
      time: '09:40 AM',
      price: 320,
      status: 'In Service',
    ),
    (
      loc: 'Nasr City',
      customer: 'Mariam Adel',
      vehicle: 'Hyundai Tucson',
      service: 'Exterior Deep Clean',
      time: '10:15 AM',
      price: 250,
      status: 'Checked In',
    ),
    (
      loc: 'Maadi',
      customer: 'Ahmed Nabil',
      vehicle: 'Nissan Sunny',
      service: 'Quick Wash',
      time: '10:45 AM',
      price: 150,
      status: 'Waiting',
    ),
    (
      loc: 'Heliopolis',
      customer: 'Nour Khaled',
      vehicle: 'Kia Sportage',
      service: 'Interior Detailing',
      time: '11:10 AM',
      price: 420,
      status: 'In Service',
    ),
  ];

  @override
  Widget build(BuildContext context) {
    final visibleQueue = _location == 'ALL'
        ? _queue
        : _queue.where((q) => q.loc == _location).toList();
    final revenueToday =
        visibleQueue.fold<int>(0, (sum, q) => sum + q.price);

    return Scaffold(
      key: _scaffoldKey,
      backgroundColor: WheelixColors.warmCream,
      drawer: Drawer(
        backgroundColor: Colors.white,
        child: SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Image.asset('assets/logos/FullWheel.png', height: 48),
                const SizedBox(height: 10),
                const Text(
                  'Shop Operations',
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 24),
                ListTile(
                  leading: const Icon(Icons.home_outlined,
                      color: WheelixColors.accent),
                  title: const Text('Dashboard'),
                  onTap: () => Navigator.of(context).pop(),
                ),
                ListTile(
                  leading: const Icon(Icons.people_outline,
                      color: WheelixColors.accent),
                  title: const Text('Employees'),
                  onTap: () {
                    Navigator.of(context).pop();
                    Navigator.of(context).push(
                      MaterialPageRoute(
                          builder: (_) => const ShopEmployeesScreen()),
                    );
                  },
                ),
                const Spacer(),
                ListTile(
                  leading: const Icon(Icons.logout_rounded,
                      color: WheelixColors.ctaRed),
                  title: const Text('Sign Out',
                      style: TextStyle(color: WheelixColors.ctaRed)),
                  onTap: () {
                    Navigator.of(context).pop();
                    Navigator.of(context).pushReplacement(
                      MaterialPageRoute(
                          builder: (_) => const ShopLoginScreen()),
                    );
                  },
                ),
              ],
            ),
          ),
        ),
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(18),
          children: [
            Row(
              children: [
                IconButton(
                  icon: const Icon(Icons.menu_rounded),
                  onPressed: () => _scaffoldKey.currentState?.openDrawer(),
                ),
                const Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Shop Dashboard',
                        style: TextStyle(
                          fontSize: 22,
                          fontWeight: FontWeight.w800,
                          color: WheelixColors.warmDarkText,
                        ),
                      ),
                      Text(
                        'Manage queue & branch demand',
                        style: TextStyle(
                          fontSize: 12,
                          color: WheelixColors.lightMuted,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 14),
            SizedBox(
              height: 38,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: _locations.length,
                separatorBuilder: (_, _) => const SizedBox(width: 8),
                itemBuilder: (_, i) {
                  final loc = _locations[i];
                  final selected = _location == loc;
                  return ChoiceChip(
                    label: Text(loc == 'ALL' ? 'All Branches' : loc),
                    selected: selected,
                    selectedColor: WheelixColors.accent,
                    labelStyle: TextStyle(
                      color:
                          selected ? Colors.white : WheelixColors.warmDarkText,
                      fontWeight: FontWeight.w700,
                      fontSize: 12,
                    ),
                    onSelected: (_) => setState(() => _location = loc),
                  );
                },
              ),
            ),
            const SizedBox(height: 16),
            Row(
              children: [
                _kpi('Active Queue', '${visibleQueue.length}',
                    Icons.directions_car_outlined),
                const SizedBox(width: 12),
                _kpi('Today Revenue', 'EGP $revenueToday',
                    Icons.payments_outlined),
              ],
            ),
            const SizedBox(height: 16),
            const Text(
              'Service Demand',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 10),
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: WheelixColors.lightBorder),
              ),
              child: Column(
                children: [
                  _demandBar('Premium Wash', 0.85, const Color(0xFFA33622)),
                  _demandBar('Quick Wash', 0.72, const Color(0xFFC45838)),
                  _demandBar('Interior Detailing', 0.55, const Color(0xFFDB7A57)),
                ],
              ),
            ),
            const SizedBox(height: 18),
            const Text(
              'Live Queue',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 10),
            ...visibleQueue.map(
              (q) => Container(
                margin: const EdgeInsets.only(bottom: 10),
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: WheelixColors.lightBorder),
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '${q.customer} · ${q.vehicle}',
                            style: const TextStyle(
                              fontWeight: FontWeight.w800,
                              fontSize: 14,
                            ),
                          ),
                          const SizedBox(height: 3),
                          Text(
                            '${q.service} · ${q.loc} · ${q.time}',
                            style: const TextStyle(
                              fontSize: 12,
                              color: WheelixColors.lightMuted,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 8, vertical: 4),
                          decoration: BoxDecoration(
                            color: const Color(0xFFFBE9E4),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            q.status,
                            style: const TextStyle(
                              color: Color(0xFF8D2A1A),
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          'EGP ${q.price}',
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w800,
                            color: WheelixColors.accent,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _kpi(String label, String value, IconData icon) {
    return Expanded(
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
            Icon(icon, color: WheelixColors.accent, size: 22),
            const SizedBox(height: 8),
            Text(value,
                style:
                    const TextStyle(fontSize: 19, fontWeight: FontWeight.w800)),
            Text(label,
                style: const TextStyle(
                    fontSize: 12, color: WheelixColors.lightMuted)),
          ],
        ),
      ),
    );
  }

  Widget _demandBar(String label, double ratio, Color color) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label,
              style:
                  const TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
          const SizedBox(height: 4),
          ClipRRect(
            borderRadius: BorderRadius.circular(6),
            child: LinearProgressIndicator(
              value: ratio,
              minHeight: 8,
              backgroundColor: const Color(0xFFF3ECE7),
              color: color,
            ),
          ),
        ],
      ),
    );
  }
}
