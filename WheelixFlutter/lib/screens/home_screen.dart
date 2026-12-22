import 'package:flutter/material.dart';

import '../models/marketplace_models.dart';
import '../state/app_state.dart';
import '../theme/wheelix_theme.dart';
import 'favorites_screen.dart';
import 'login_screen.dart';
import 'map_screen.dart';
import 'shop/shop_login_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final _scaffoldKey = GlobalKey<ScaffoldState>();
  String _locationFilter = 'All Locations';
  static const _locations = ['All Locations', 'Cairo', 'Giza', 'Alexandria'];

  List<ShopModel> _filterShops(List<ShopModel> all) {
    if (_locationFilter == 'All Locations') return all;
    final needle = _locationFilter.toLowerCase();
    return all
        .where(
          (s) => s.branches.any(
            (b) => '${b.name} ${b.address}'.toLowerCase().contains(needle),
          ),
        )
        .toList();
  }

  void _openLocationPicker(WheelixPalette palette) {
    showDialog<void>(
      context: context,
      builder: (ctx) => Dialog(
        backgroundColor: palette.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: BorderSide(color: palette.border),
        ),
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: _locations
                .map(
                  (loc) => InkWell(
                    onTap: () {
                      setState(() => _locationFilter = loc);
                      Navigator.of(ctx).pop();
                    },
                    child: Padding(
                      padding: const EdgeInsets.symmetric(vertical: 10),
                      child: Row(
                        children: [
                          Expanded(
                            child: Text(
                              loc,
                              style: TextStyle(
                                color: loc == _locationFilter
                                    ? WheelixColors.accent
                                    : palette.text,
                                fontSize: 16,
                                fontWeight: loc == _locationFilter
                                    ? FontWeight.w700
                                    : FontWeight.w500,
                              ),
                            ),
                          ),
                          if (loc == _locationFilter)
                            const Icon(
                              Icons.check,
                              color: WheelixColors.accent,
                              size: 18,
                            ),
                        ],
                      ),
                    ),
                  ),
                )
                .toList(),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final state = WheelixScope.of(context);
    final palette = WheelixPalette.of(state.isDarkMode);
    final filtered = _filterShops(state.shops);
    final topRated = [...filtered]
      ..sort((a, b) => b.ratingAvg.compareTo(a.ratingAvg));
    final approvedList = [...filtered].reversed.toList();

    return Scaffold(
      key: _scaffoldKey,
      backgroundColor: palette.backgroundGradient.first,
      drawer: _HomeDrawer(state: state, isDark: state.isDarkMode),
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
          child: RefreshIndicator(
            color: WheelixColors.accent,
            onRefresh: state.loadCatalog,
            child: ListView(
              padding: const EdgeInsets.fromLTRB(15, 10, 15, 128),
              children: [
                // Header
                SizedBox(
                  height: 60,
                  child: Stack(
                    alignment: Alignment.center,
                    children: [
                      Text(
                        'Home',
                        style: TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w700,
                          color: palette.text,
                        ),
                      ),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          GestureDetector(
                            onTap: () =>
                                _scaffoldKey.currentState?.openDrawer(),
                            child: ClipRRect(
                              borderRadius: BorderRadius.circular(22),
                              child: state.avatarUrl != null
                                  ? Image.network(
                                      state.avatarUrl!,
                                      width: 52,
                                      height: 52,
                                      fit: BoxFit.cover,
                                      errorBuilder: (_, _, _) => Image.asset(
                                        'assets/home/6.jpg',
                                        width: 52,
                                        height: 52,
                                        fit: BoxFit.cover,
                                      ),
                                    )
                                  : Image.asset(
                                      'assets/home/6.jpg',
                                      width: 52,
                                      height: 52,
                                      fit: BoxFit.cover,
                                    ),
                            ),
                          ),
                          Row(
                            children: [
                              GestureDetector(
                                onTap: () => Navigator.of(context).push(
                                  MaterialPageRoute(
                                    builder: (_) => const MapScreen(),
                                  ),
                                ),
                                child: Container(
                                  width: 40,
                                  height: 40,
                                  decoration: BoxDecoration(
                                    color: palette.surface,
                                    borderRadius: BorderRadius.circular(14),
                                    border: Border.all(color: palette.border),
                                  ),
                                  child: const Icon(
                                    Icons.map_outlined,
                                    size: 20,
                                    color: WheelixColors.accent,
                                  ),
                                ),
                              ),
                              const SizedBox(width: 10),
                              WheelixModeToggle(
                                isDark: state.isDarkMode,
                                palette: palette,
                                onToggle: state.toggleDarkMode,
                              ),
                            ],
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 18),

                // Location selector box
                GestureDetector(
                  onTap: () => _openLocationPicker(palette),
                  child: Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: palette.surface,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: palette.border),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.08),
                          blurRadius: 8,
                          offset: const Offset(0, 3),
                        ),
                      ],
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Filter location',
                              style: TextStyle(
                                fontSize: 12,
                                color: palette.muted,
                              ),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              _locationFilter,
                              style: const TextStyle(
                                fontSize: 14,
                                fontWeight: FontWeight.w600,
                                color: WheelixColors.accent,
                              ),
                            ),
                          ],
                        ),
                        const Icon(
                          Icons.keyboard_arrow_down_rounded,
                          color: WheelixColors.accent,
                          size: 22,
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 20),

                // Horizontal category tiles
                SizedBox(
                  height: 76,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: state.categories.length,
                    separatorBuilder: (_, _) => const SizedBox(width: 10),
                    itemBuilder: (context, index) {
                      final cat = state.categories[index];
                      return GestureDetector(
                        onTap: () => state.navigateToTab(1, categoryId: cat.id),
                        child: Container(
                          constraints: const BoxConstraints(minWidth: 84),
                          padding: const EdgeInsets.symmetric(horizontal: 12),
                          decoration: BoxDecoration(
                            color: palette.surface,
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(color: palette.border),
                          ),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Text(
                                cat.icon,
                                style: const TextStyle(fontSize: 22),
                              ),
                              const SizedBox(height: 4),
                              Text(
                                cat.name,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w600,
                                  color: palette.serviceText,
                                ),
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
                ),
                const SizedBox(height: 24),

                if (state.loadingCatalog)
                  const Padding(
                    padding: EdgeInsets.symmetric(vertical: 40),
                    child: Center(
                      child: CircularProgressIndicator(
                        color: WheelixColors.accent,
                      ),
                    ),
                  )
                else if (filtered.isEmpty)
                  Container(
                    padding: const EdgeInsets.all(24),
                    decoration: BoxDecoration(
                      color: palette.surface,
                      borderRadius: BorderRadius.circular(18),
                      border: Border.all(color: palette.border),
                    ),
                    child: Column(
                      children: [
                        const Icon(
                          Icons.storefront_outlined,
                          size: 38,
                          color: WheelixColors.accent,
                        ),
                        const SizedBox(height: 8),
                        Text(
                          'No approved shops in $_locationFilter',
                          style: TextStyle(
                            color: palette.text,
                            fontSize: 15,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          'Approved shops with active service items appear here.',
                          textAlign: TextAlign.center,
                          style: TextStyle(color: palette.muted, fontSize: 13),
                        ),
                      ],
                    ),
                  )
                else ...[
                  Text(
                    'Top Rated',
                    style: TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w700,
                      color: palette.text,
                    ),
                  ),
                  const SizedBox(height: 12),
                  SizedBox(
                    height: 232,
                    child: ListView.separated(
                      scrollDirection: Axis.horizontal,
                      itemCount: topRated.length,
                      separatorBuilder: (_, _) => const SizedBox(width: 16),
                      itemBuilder: (context, i) => _ShopCard(
                        shop: topRated[i],
                        palette: palette,
                        state: state,
                      ),
                    ),
                  ),
                  const SizedBox(height: 20),
                  Text(
                    'Approved Shops',
                    style: TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w700,
                      color: palette.text,
                    ),
                  ),
                  const SizedBox(height: 12),
                  SizedBox(
                    height: 232,
                    child: ListView.separated(
                      scrollDirection: Axis.horizontal,
                      itemCount: approvedList.length,
                      separatorBuilder: (_, _) => const SizedBox(width: 16),
                      itemBuilder: (context, i) => _ShopCard(
                        shop: approvedList[i],
                        palette: palette,
                        state: state,
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _ShopCard extends StatelessWidget {
  const _ShopCard({
    required this.shop,
    required this.palette,
    required this.state,
  });

  final ShopModel shop;
  final WheelixPalette palette;
  final AppState state;

  @override
  Widget build(BuildContext context) {
    final branch = shop.branches.isNotEmpty ? shop.branches.first : null;
    final branchId = branch?.id ?? shop.id;
    final location = branch?.address ?? branch?.name ?? 'Cairo, Egypt';
    final isFav = state.isFavorite(shop.id);

    return Container(
      width: 256,
      decoration: BoxDecoration(
        color: palette.surface,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: palette.border),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            height: 118,
            width: double.infinity,
            child: Stack(
              fit: StackFit.expand,
              children: [
                shop.logoUrl != null && shop.logoUrl!.startsWith('http')
                    ? Image.network(
                        shop.logoUrl!,
                        fit: BoxFit.cover,
                        errorBuilder: (_, _, _) =>
                            Image.asset(shop.imageAsset, fit: BoxFit.cover),
                      )
                    : Image.asset(shop.imageAsset, fit: BoxFit.cover),
                Positioned(
                  top: 10,
                  left: 10,
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color: WheelixColors.accent,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Text(
                      '${shop.services.length} services',
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 10,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                ),
                Positioned(
                  top: 10,
                  right: 10,
                  child: GestureDetector(
                    onTap: () => state.toggleFavorite(
                      FavoriteEntry(
                        branchId: branchId,
                        shopId: shop.id,
                        shopName: shop.name,
                        location: location,
                        rating: shop.ratingAvg,
                        imageAsset: shop.imageAsset,
                        imageUrl: shop.logoUrl,
                      ),
                    ),
                    child: Container(
                      width: 34,
                      height: 34,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: Colors.black.withValues(alpha: 0.35),
                      ),
                      child: Icon(
                        isFav ? Icons.favorite : Icons.favorite_border,
                        size: 19,
                        color: isFav ? WheelixColors.accent : Colors.white,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  shop.name,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                    color: palette.text,
                  ),
                ),
                const SizedBox(height: 3),
                Row(
                  children: [
                    Icon(
                      Icons.location_on_outlined,
                      size: 14,
                      color: palette.muted,
                    ),
                    const SizedBox(width: 4),
                    Expanded(
                      child: Text(
                        location,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(fontSize: 12, color: palette.muted),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Row(
                      children: [
                        const Icon(
                          Icons.star_rounded,
                          size: 15,
                          color: WheelixColors.star,
                        ),
                        const SizedBox(width: 4),
                        Text(
                          shop.ratingAvg.toStringAsFixed(1),
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: palette.text,
                          ),
                        ),
                      ],
                    ),
                    GestureDetector(
                      onTap: () => state.navigateToTab(
                        2,
                        shopId: shop.id,
                        branchId: branchId,
                      ),
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 14,
                          vertical: 6,
                        ),
                        decoration: BoxDecoration(
                          color: WheelixColors.accent,
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: const Text(
                          'View',
                          style: TextStyle(
                            color: Color(0xFFFFF8F2),
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                          ),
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
    );
  }
}

class _HomeDrawer extends StatelessWidget {
  const _HomeDrawer({required this.state, required this.isDark});

  final AppState state;
  final bool isDark;

  @override
  Widget build(BuildContext context) {
    return Drawer(
      width: MediaQuery.of(context).size.width * 0.72,
      backgroundColor: isDark
          ? WheelixColors.drawerDark
          : WheelixColors.drawerLight,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.horizontal(right: Radius.circular(28)),
      ),
      child: SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 26),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              ClipOval(
                child: Image.asset(
                  'assets/home/6.jpg',
                  width: 70,
                  height: 70,
                  fit: BoxFit.cover,
                ),
              ),
              const SizedBox(height: 12),
              Text(
                state.displayName,
                style: const TextStyle(
                  color: Colors.white,
                  fontWeight: FontWeight.w800,
                  fontSize: 20,
                ),
              ),
              const SizedBox(height: 28),
              _drawerTile(Icons.home_outlined, 'Home', () {
                Navigator.of(context).pop();
                state.navigateToTab(0);
              }),
              _drawerTile(Icons.shopping_cart_outlined, 'Orders', () {
                Navigator.of(context).pop();
                state.navigateToTab(3);
              }),
              _drawerTile(Icons.map_outlined, 'Shops Map', () {
                Navigator.of(context).pop();
                Navigator.of(
                  context,
                ).push(MaterialPageRoute(builder: (_) => const MapScreen()));
              }),
              _drawerTile(Icons.favorite_outline, 'Favorites', () {
                Navigator.of(context).pop();
                Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const FavoritesScreen()),
                );
              }),
              _drawerTile(Icons.person_outline, 'Profile', () {
                Navigator.of(context).pop();
                state.navigateToTab(4);
              }),
              _drawerTile(Icons.storefront_outlined, 'Shop Portal', () {
                Navigator.of(context).pop();
                Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const ShopLoginScreen()),
                );
              }),
              const Spacer(),
              _drawerTile(Icons.logout_rounded, 'Logout', () async {
                Navigator.of(context).pop();
                await state.signOut();
                if (!context.mounted) return;
                Navigator.of(context).pushAndRemoveUntil(
                  MaterialPageRoute(builder: (_) => const LoginScreen()),
                  (_) => false,
                );
              }),
            ],
          ),
        ),
      ),
    );
  }

  Widget _drawerTile(IconData icon, String label, VoidCallback onTap) {
    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 12),
        child: Row(
          children: [
            Icon(icon, color: Colors.white, size: 22),
            const SizedBox(width: 14),
            Text(
              label,
              style: const TextStyle(color: Colors.white, fontSize: 17),
            ),
          ],
        ),
      ),
    );
  }
}
