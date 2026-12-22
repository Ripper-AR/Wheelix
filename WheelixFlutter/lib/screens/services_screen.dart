import 'package:flutter/material.dart';

import '../state/app_state.dart';
import '../theme/wheelix_theme.dart';

class ServicesScreen extends StatefulWidget {
  const ServicesScreen({super.key});

  @override
  State<ServicesScreen> createState() => _ServicesScreenState();
}

class _ServicesScreenState extends State<ServicesScreen> {
  final _searchCtrl = TextEditingController();
  String _city = 'All';
  String _sort = 'default';
  static const _cities = ['All', 'Cairo', 'Giza', 'Alexandria'];

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final state = WheelixScope.of(context);
    final palette = WheelixPalette.of(state.isDarkMode);
    final activeCatId = state.selectedCategoryId ?? 'ALL';
    final query = _searchCtrl.text.trim().toLowerCase();

    var filtered = state.shops.where((shop) {
      final matchesCat = activeCatId == 'ALL' ||
          shop.services.any((sv) => sv.categoryId == activeCatId);
      if (!matchesCat) return false;

      if (_city != 'All') {
        final c = _city.toLowerCase();
        if (!shop.branches
            .any((b) => '${b.name} ${b.address}'.toLowerCase().contains(c))) {
          return false;
        }
      }

      if (query.isEmpty) return true;
      return shop.name.toLowerCase().contains(query) ||
          shop.branches
              .any((b) => '${b.name} ${b.address}'.toLowerCase().contains(query)) ||
          shop.services.any((sv) => sv.title.toLowerCase().contains(query));
    }).toList();

    if (_sort == 'ratingDesc') {
      filtered.sort((a, b) => b.ratingAvg.compareTo(a.ratingAvg));
    } else if (_sort == 'ratingAsc') {
      filtered.sort((a, b) => a.ratingAvg.compareTo(b.ratingAvg));
    }

    return Scaffold(
      backgroundColor: palette.backgroundGradient.first,
      body: Container(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            colors: palette.backgroundGradient,
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
          ),
        ),
        child: SafeArea(
          bottom: false,
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 128),
            children: [
              Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Services',
                          style: TextStyle(
                            color: palette.text,
                            fontSize: 24,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          'Browse car-care categories & approved shops',
                          style: TextStyle(
                            color: palette.muted,
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ],
                    ),
                  ),
                  WheelixModeToggle(
                    isDark: state.isDarkMode,
                    palette: palette,
                    onToggle: state.toggleDarkMode,
                  ),
                ],
              ),
              const SizedBox(height: 14),
              Container(
                height: 46,
                padding: const EdgeInsets.symmetric(horizontal: 12),
                decoration: BoxDecoration(
                  color: palette.surface,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: palette.border),
                ),
                child: Row(
                  children: [
                    Icon(Icons.search_rounded, size: 19, color: palette.muted),
                    const SizedBox(width: 8),
                    Expanded(
                      child: TextField(
                        controller: _searchCtrl,
                        onChanged: (_) => setState(() {}),
                        style: TextStyle(color: palette.text, fontSize: 14),
                        decoration: InputDecoration(
                          hintText: 'Search shop, service item, or area...',
                          hintStyle: TextStyle(color: palette.muted),
                          border: InputBorder.none,
                          isDense: true,
                        ),
                      ),
                    ),
                    if (_searchCtrl.text.isNotEmpty)
                      GestureDetector(
                        onTap: () => setState(() => _searchCtrl.clear()),
                        child: Icon(Icons.close, size: 18, color: palette.muted),
                      ),
                  ],
                ),
              ),
              const SizedBox(height: 12),

              // Admin category chips
              SizedBox(
                height: 38,
                child: ListView(
                  scrollDirection: Axis.horizontal,
                  children: [
                    _chip(
                      label: 'All Services',
                      selected: activeCatId == 'ALL',
                      palette: palette,
                      onTap: () => state.navigateToTab(1),
                    ),
                    ...state.categories.map(
                      (c) => _chip(
                        label: '${c.icon} ${c.name}',
                        selected: activeCatId == c.id,
                        palette: palette,
                        onTap: () => state.navigateToTab(1, categoryId: c.id),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 10),

              // City + sort row
              SizedBox(
                height: 34,
                child: ListView(
                  scrollDirection: Axis.horizontal,
                  children: [
                    ..._cities.map(
                      (c) => _smallChip(
                        label: c,
                        selected: _city == c,
                        palette: palette,
                        onTap: () => setState(() => _city = c),
                      ),
                    ),
                    _smallChip(
                      label: _sort == 'default'
                          ? 'Sort: Default'
                          : _sort == 'ratingDesc'
                              ? 'Sort: Rating ↓'
                              : 'Sort: Rating ↑',
                      selected: false,
                      accentText: true,
                      palette: palette,
                      onTap: () => setState(() {
                        _sort = _sort == 'default'
                            ? 'ratingDesc'
                            : _sort == 'ratingDesc'
                                ? 'ratingAsc'
                                : 'default';
                      }),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),

              if (filtered.isEmpty)
                Container(
                  padding: const EdgeInsets.all(24),
                  decoration: BoxDecoration(
                    color: palette.surface,
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(color: palette.border),
                  ),
                  child: Column(
                    children: [
                      const Icon(Icons.directions_car_outlined,
                          size: 36, color: WheelixColors.accent),
                      const SizedBox(height: 8),
                      Text(
                        'No matching approved shops',
                        style: TextStyle(
                          color: palette.text,
                          fontSize: 16,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(height: 6),
                      TextButton(
                        onPressed: () {
                          _searchCtrl.clear();
                          setState(() => _city = 'All');
                          state.navigateToTab(1);
                        },
                        child: const Text(
                          'Clear filters',
                          style: TextStyle(color: WheelixColors.accent),
                        ),
                      ),
                    ],
                  ),
                )
              else
                ...filtered.map((shop) {
                  final items = activeCatId == 'ALL'
                      ? shop.services
                      : shop.services
                          .where((sv) => sv.categoryId == activeCatId)
                          .toList();
                  final branch =
                      shop.branches.isNotEmpty ? shop.branches.first : null;
                  return GestureDetector(
                    onTap: () => state.navigateToTab(
                      2,
                      shopId: shop.id,
                      branchId: branch?.id,
                      categoryId: activeCatId != 'ALL' ? activeCatId : null,
                    ),
                    child: Container(
                      margin: const EdgeInsets.only(bottom: 12),
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: palette.surface,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: palette.border),
                      ),
                      child: Row(
                        children: [
                          ClipRRect(
                            borderRadius: BorderRadius.circular(12),
                            child: Image.asset(
                              shop.imageAsset,
                              width: 82,
                              height: 82,
                              fit: BoxFit.cover,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    Expanded(
                                      child: Text(
                                        shop.name,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: TextStyle(
                                          color: palette.text,
                                          fontSize: 15,
                                          fontWeight: FontWeight.w800,
                                        ),
                                      ),
                                    ),
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                          horizontal: 7, vertical: 3),
                                      decoration: BoxDecoration(
                                        color: const Color(0xFF302B20),
                                        borderRadius: BorderRadius.circular(8),
                                      ),
                                      child: Row(
                                        children: [
                                          const Icon(Icons.star_rounded,
                                              size: 13,
                                              color: WheelixColors.star),
                                          const SizedBox(width: 3),
                                          Text(
                                            shop.ratingAvg.toStringAsFixed(1),
                                            style: const TextStyle(
                                              color: WheelixColors.star,
                                              fontSize: 12,
                                              fontWeight: FontWeight.w800,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 5),
                                Text(
                                  branch != null
                                      ? '${branch.name} · ${branch.address}'
                                      : 'Cairo, Egypt',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(
                                    color: palette.muted,
                                    fontSize: 12,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                                const SizedBox(height: 6),
                                Text(
                                  items
                                      .map((s) =>
                                          '${s.title} (${s.price.toStringAsFixed(0)} EGP)')
                                      .join(' · '),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    color: WheelixColors.accent,
                                    fontSize: 12,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  );
                }),
            ],
          ),
        ),
      ),
    );
  }

  Widget _chip({
    required String label,
    required bool selected,
    required WheelixPalette palette,
    required VoidCallback onTap,
  }) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 14),
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: selected ? WheelixColors.accent : palette.surface,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(
              color: selected ? WheelixColors.accent : palette.border,
            ),
          ),
          child: Text(
            label,
            style: TextStyle(
              color: selected ? Colors.white : palette.text,
              fontSize: 13,
              fontWeight: FontWeight.w700,
            ),
          ),
        ),
      ),
    );
  }

  Widget _smallChip({
    required String label,
    required bool selected,
    bool accentText = false,
    required WheelixPalette palette,
    required VoidCallback onTap,
  }) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12),
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: selected ? const Color(0xFF302124) : palette.surface,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(
              color: selected ? WheelixColors.accent : palette.border,
            ),
          ),
          child: Text(
            label,
            style: TextStyle(
              color: accentText
                  ? WheelixColors.accent
                  : selected
                      ? Colors.white
                      : palette.muted,
              fontSize: 12,
              fontWeight: FontWeight.w700,
            ),
          ),
        ),
      ),
    );
  }
}
