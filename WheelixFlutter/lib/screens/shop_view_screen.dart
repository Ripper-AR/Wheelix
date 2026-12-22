import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../models/marketplace_models.dart';
import '../state/app_state.dart';
import '../theme/wheelix_theme.dart';

class ShopViewScreen extends StatefulWidget {
  const ShopViewScreen({super.key});

  @override
  State<ShopViewScreen> createState() => _ShopViewScreenState();
}

class _ShopViewScreenState extends State<ShopViewScreen> {
  final Set<String> _selectedIds = {};
  static const _dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  Future<void> _openMaps(BranchModel branch) async {
    final q = (branch.latitude != null && branch.longitude != null)
        ? '${branch.latitude},${branch.longitude}'
        : branch.address;
    final uri = Uri.parse(
      'https://www.google.com/maps/search/?api=1&query=${Uri.encodeComponent(q)}',
    );
    await launchUrl(uri, mode: LaunchMode.externalApplication);
  }

  @override
  Widget build(BuildContext context) {
    final state = WheelixScope.of(context);
    final palette = WheelixPalette.of(state.isDarkMode);

    if (state.shops.isEmpty) {
      return Scaffold(
        backgroundColor: WheelixColors.darkBg1,
        body: Center(
          child: Text(
            'No approved shops available yet.',
            style: TextStyle(color: palette.muted),
          ),
        ),
      );
    }

    final shop = state.shops.firstWhere(
      (s) => s.id == state.selectedShopId,
      orElse: () => state.shops.first,
    );
    final branch = shop.branches.firstWhere(
      (b) => b.id == state.selectedBranchId,
      orElse: () => shop.branches.first,
    );
    final isFav = state.isFavorite(shop.id);
    final selectedItems = shop.services
        .where((s) => _selectedIds.contains(s.id))
        .toList();

    // Group services by category
    final grouped = <String, List<ServiceItemModel>>{};
    for (final sv in shop.services) {
      if (state.selectedCategoryId != null &&
          sv.categoryId != state.selectedCategoryId) {
        continue;
      }
      grouped.putIfAbsent(sv.categoryId, () => []).add(sv);
    }

    return Scaffold(
      backgroundColor: WheelixColors.darkBg1,
      body: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            colors: [
              WheelixColors.darkBg1,
              WheelixColors.darkBg2,
              WheelixColors.darkBg3,
            ],
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
          ),
        ),
        child: Stack(
          children: [
            const WheelixGlowBlob(),
            SafeArea(
              bottom: false,
              child: ListView(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 185),
                children: [
                  Row(
                    children: [
                      _iconBtn(Icons.arrow_back, () => state.navigateToTab(0)),
                      const SizedBox(width: 10),
                      const Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Station Details',
                              style: TextStyle(
                                color: Color(0xFFF6F8FD),
                                fontSize: 22,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            Text(
                              'Choose your service package',
                              style: TextStyle(
                                color: Color(0xB3F6F8FD),
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ],
                        ),
                      ),
                      _iconBtn(
                        isFav ? Icons.favorite : Icons.favorite_border,
                        () => state.toggleFavorite(
                          FavoriteEntry(
                            branchId: branch.id,
                            shopId: shop.id,
                            shopName: shop.name,
                            location: branch.address,
                            rating: shop.ratingAvg,
                            imageAsset: shop.imageAsset,
                            imageUrl: shop.logoUrl,
                          ),
                        ),
                        iconColor: isFav
                            ? WheelixColors.ctaRed
                            : WheelixColors.darkText,
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),

                  // Hero card
                  Container(
                    decoration: BoxDecoration(
                      color: WheelixColors.darkSurface,
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: WheelixColors.darkBorder),
                    ),
                    clipBehavior: Clip.antiAlias,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Image.asset(
                          shop.imageAsset,
                          width: double.infinity,
                          height: 170,
                          fit: BoxFit.cover,
                        ),
                        Padding(
                          padding: const EdgeInsets.all(12),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          shop.name,
                                          style: const TextStyle(
                                            color: WheelixColors.darkText,
                                            fontSize: 22,
                                            fontWeight: FontWeight.w800,
                                          ),
                                        ),
                                        const SizedBox(height: 4),
                                        Row(
                                          children: [
                                            const Icon(
                                              Icons.location_on_outlined,
                                              size: 14,
                                              color: Color(0xFF8D94A5),
                                            ),
                                            const SizedBox(width: 4),
                                            Expanded(
                                              child: Text(
                                                '${branch.name} · ${branch.address}',
                                                style: const TextStyle(
                                                  color:
                                                      WheelixColors.darkMuted,
                                                  fontSize: 13,
                                                  fontWeight: FontWeight.w600,
                                                ),
                                              ),
                                            ),
                                          ],
                                        ),
                                      ],
                                    ),
                                  ),
                                  GestureDetector(
                                    onTap: () => _openMaps(branch),
                                    child: Container(
                                      width: 36,
                                      height: 36,
                                      decoration: const BoxDecoration(
                                        color: Color(0xFF302124),
                                        shape: BoxShape.circle,
                                      ),
                                      child: const Icon(
                                        Icons.navigation_outlined,
                                        size: 19,
                                        color: WheelixColors.accent,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                              if (shop.description != null) ...[
                                const SizedBox(height: 8),
                                Text(
                                  shop.description!,
                                  style: const TextStyle(
                                    color: WheelixColors.darkServiceText,
                                    fontSize: 13,
                                    height: 1.4,
                                  ),
                                ),
                              ],
                              if (shop.branches.length > 1) ...[
                                const SizedBox(height: 10),
                                Wrap(
                                  spacing: 8,
                                  runSpacing: 6,
                                  children: shop.branches.map((b) {
                                    final active = b.id == branch.id;
                                    return GestureDetector(
                                      onTap: () => state.navigateToTab(
                                        2,
                                        shopId: shop.id,
                                        branchId: b.id,
                                      ),
                                      child: Container(
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 10,
                                          vertical: 6,
                                        ),
                                        decoration: BoxDecoration(
                                          color: active
                                              ? WheelixColors.accent
                                              : const Color(0xFF292933),
                                          borderRadius: BorderRadius.circular(
                                            10,
                                          ),
                                          border: Border.all(
                                            color: active
                                                ? WheelixColors.accent
                                                : WheelixColors.darkBorder,
                                          ),
                                        ),
                                        child: Text(
                                          b.name,
                                          style: TextStyle(
                                            color: active
                                                ? Colors.white
                                                : WheelixColors.darkServiceText,
                                            fontSize: 12,
                                            fontWeight: FontWeight.w700,
                                          ),
                                        ),
                                      ),
                                    );
                                  }).toList(),
                                ),
                              ],
                              const SizedBox(height: 10),
                              Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 8,
                                      vertical: 5,
                                    ),
                                    decoration: BoxDecoration(
                                      color: const Color(0xFF302B20),
                                      borderRadius: BorderRadius.circular(10),
                                    ),
                                    child: Row(
                                      children: [
                                        const Icon(
                                          Icons.star_rounded,
                                          size: 13,
                                          color: WheelixColors.star,
                                        ),
                                        const SizedBox(width: 4),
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
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 8,
                                      vertical: 5,
                                    ),
                                    decoration: BoxDecoration(
                                      color: const Color(0xFF292933),
                                      borderRadius: BorderRadius.circular(10),
                                    ),
                                    child: Text(
                                      '${selectedItems.length} selected',
                                      style: const TextStyle(
                                        color: WheelixColors.darkServiceText,
                                        fontSize: 12,
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),

                  if (shop.hours.isNotEmpty || shop.breaks.isNotEmpty) ...[
                    const SizedBox(height: 12),
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: WheelixColors.darkSurface,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: WheelixColors.darkBorder),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'Hours & Breaks',
                            style: TextStyle(
                              color: WheelixColors.darkText,
                              fontSize: 14,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                          const SizedBox(height: 6),
                          Wrap(
                            spacing: 12,
                            runSpacing: 4,
                            children: shop.hours
                                .map(
                                  (h) => Text(
                                    '${_dayNames[h.dayOfWeek]}: ${h.isClosed ? "Closed" : "${h.openTime}–${h.closeTime}"}',
                                    style: const TextStyle(
                                      color: WheelixColors.darkMuted,
                                      fontSize: 12,
                                    ),
                                  ),
                                )
                                .toList(),
                          ),
                          ...shop.breaks.map(
                            (br) => Padding(
                              padding: const EdgeInsets.only(top: 4),
                              child: Text(
                                'Break (${br.title}): ${br.startTime} – ${br.endTime}',
                                style: const TextStyle(
                                  color: WheelixColors.star,
                                  fontSize: 12,
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],

                  const SizedBox(height: 18),
                  const Text(
                    'Available Services',
                    style: TextStyle(
                      color: WheelixColors.darkText,
                      fontSize: 21,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 8),

                  ...grouped.entries.map((entry) {
                    final cat = state.categories.firstWhere(
                      (c) => c.id == entry.key,
                      orElse: () => const CategoryModel(
                        id: '',
                        slug: '',
                        name: 'Services',
                        icon: '🔧',
                      ),
                    );
                    return Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Padding(
                          padding: const EdgeInsets.symmetric(vertical: 8),
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                '${cat.icon} ${cat.name}',
                                style: const TextStyle(
                                  color: WheelixColors.darkMuted,
                                  fontSize: 13,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                              Text(
                                '${entry.value.length} items',
                                style: const TextStyle(
                                  color: Color(0xFF777783),
                                  fontSize: 11,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ],
                          ),
                        ),
                        ...entry.value.map((sv) {
                          final active = _selectedIds.contains(sv.id);
                          return Container(
                            margin: const EdgeInsets.only(bottom: 10),
                            padding: const EdgeInsets.all(11),
                            decoration: BoxDecoration(
                              color: WheelixColors.darkSurface,
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(
                                color: WheelixColors.darkBorder,
                              ),
                            ),
                            child: Row(
                              children: [
                                Container(
                                  width: 44,
                                  height: 44,
                                  decoration: BoxDecoration(
                                    color: const Color(0xFF302124),
                                    borderRadius: BorderRadius.circular(13),
                                  ),
                                  child: const Icon(
                                    Icons.build_outlined,
                                    size: 20,
                                    color: WheelixColors.accent,
                                  ),
                                ),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Row(
                                        children: [
                                          Expanded(
                                            child: Text(
                                              sv.title,
                                              style: const TextStyle(
                                                color: WheelixColors.darkText,
                                                fontSize: 14,
                                                fontWeight: FontWeight.w800,
                                              ),
                                            ),
                                          ),
                                          Text(
                                            '${sv.price.toStringAsFixed(0)} EGP',
                                            style: const TextStyle(
                                              color: WheelixColors.accent,
                                              fontSize: 12,
                                              fontWeight: FontWeight.w800,
                                            ),
                                          ),
                                        ],
                                      ),
                                      const SizedBox(height: 4),
                                      Text(
                                        sv.description ??
                                            '${sv.durationMinutes} min',
                                        maxLines: 2,
                                        overflow: TextOverflow.ellipsis,
                                        style: const TextStyle(
                                          color: WheelixColors.darkMuted,
                                          fontSize: 12,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                const SizedBox(width: 8),
                                GestureDetector(
                                  onTap: () => setState(() {
                                    if (active) {
                                      _selectedIds.remove(sv.id);
                                    } else {
                                      _selectedIds.add(sv.id);
                                    }
                                  }),
                                  child: Container(
                                    constraints: const BoxConstraints(
                                      minWidth: 74,
                                    ),
                                    height: 34,
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 10,
                                    ),
                                    alignment: Alignment.center,
                                    decoration: BoxDecoration(
                                      color: active
                                          ? WheelixColors.accent
                                          : const Color(0xFF292933),
                                      borderRadius: BorderRadius.circular(10),
                                      border: Border.all(
                                        color: active
                                            ? WheelixColors.accent
                                            : WheelixColors.darkBorder,
                                      ),
                                    ),
                                    child: active
                                        ? const Icon(
                                            Icons.check,
                                            size: 16,
                                            color: Colors.white,
                                          )
                                        : const Text(
                                            'Choose',
                                            style: TextStyle(
                                              color:
                                                  WheelixColors.darkServiceText,
                                              fontSize: 12,
                                              fontWeight: FontWeight.w700,
                                            ),
                                          ),
                                  ),
                                ),
                              ],
                            ),
                          );
                        }),
                      ],
                    );
                  }),
                ],
              ),
            ),

            if (selectedItems.isNotEmpty)
              Positioned(
                left: 16,
                right: 16,
                bottom: 112,
                child: Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: WheelixColors.darkSurface,
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(color: WheelixColors.darkBorder),
                  ),
                  child: Row(
                    children: [
                      Container(
                        width: 34,
                        height: 34,
                        alignment: Alignment.center,
                        decoration: BoxDecoration(
                          color: const Color(0xFF302124),
                          shape: BoxShape.circle,
                          border: Border.all(color: const Color(0xFF49302F)),
                        ),
                        child: Text(
                          '${selectedItems.length}',
                          style: const TextStyle(
                            color: WheelixColors.accent,
                            fontWeight: FontWeight.w800,
                            fontSize: 12,
                          ),
                        ),
                      ),
                      const SizedBox(width: 9),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'Ready to continue',
                              style: TextStyle(
                                color: WheelixColors.darkText,
                                fontSize: 13,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            Text(
                              '${selectedItems.fold<double>(0, (s, i) => s + i.price).toStringAsFixed(0)} EGP total',
                              style: const TextStyle(
                                color: WheelixColors.darkMuted,
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ],
                        ),
                      ),
                      GestureDetector(
                        onTap: () {
                          state.setCart(
                            CartSelection(
                              shopId: shop.id,
                              shopName: shop.name,
                              branchId: branch.id,
                              branchName: branch.name,
                              branchAddress: branch.address,
                              items: selectedItems,
                            ),
                          );
                          setState(() => _selectedIds.clear());
                          state.navigateToTab(3);
                        },
                        child: Container(
                          height: 40,
                          padding: const EdgeInsets.symmetric(horizontal: 14),
                          decoration: BoxDecoration(
                            color: WheelixColors.accent,
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: const Row(
                            children: [
                              Text(
                                'Continue',
                                style: TextStyle(
                                  color: Colors.white,
                                  fontSize: 13,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                              SizedBox(width: 6),
                              Icon(
                                Icons.arrow_forward,
                                size: 15,
                                color: Colors.white,
                              ),
                            ],
                          ),
                        ),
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

  Widget _iconBtn(
    IconData icon,
    VoidCallback onTap, {
    Color iconColor = WheelixColors.darkText,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: 40,
        height: 40,
        decoration: BoxDecoration(
          color: WheelixColors.darkSurface,
          shape: BoxShape.circle,
          border: Border.all(color: WheelixColors.darkBorder),
        ),
        child: Icon(icon, size: 20, color: iconColor),
      ),
    );
  }
}
