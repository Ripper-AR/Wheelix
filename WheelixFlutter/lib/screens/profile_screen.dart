import 'package:flutter/material.dart';

import '../state/app_state.dart';
import '../theme/wheelix_theme.dart';
import 'favorites_screen.dart';
import 'login_screen.dart';
import 'shop/shop_login_screen.dart';

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  static const _glowColors = [
    Color(0xFFE23744),
    Color(0xFF4C6EF5),
    Color(0xFF22B07D),
    Color(0xFFF2AF3A),
    Color(0xFF8B5CF6),
    Color(0xFF0EA5E9),
  ];

  Color _glowColor = const Color(0xFFE23744);
  bool _showGlowPalette = false;

  @override
  Widget build(BuildContext context) {
    final state = WheelixScope.of(context);
    final palette = WheelixPalette.of(state.isDarkMode);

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
        child: Stack(
          children: [
            const WheelixGlowBlob(),
            SafeArea(
              bottom: false,
              child: ListView(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 128),
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        'Profile',
                        style: TextStyle(
                          color: palette.text,
                          fontSize: 24,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      WheelixModeToggle(
                        isDark: state.isDarkMode,
                        palette: palette,
                        onToggle: state.toggleDarkMode,
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),

                  // Profile card with avatar glow + live stats
                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: palette.surface,
                      borderRadius: BorderRadius.circular(22),
                      border: Border.all(color: palette.border),
                    ),
                    child: Column(
                      children: [
                        Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.all(3),
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                border: Border.all(color: _glowColor, width: 2.5),
                                boxShadow: [
                                  BoxShadow(
                                    color: _glowColor.withValues(alpha: 0.4),
                                    blurRadius: 16,
                                  ),
                                ],
                              ),
                              child: ClipOval(
                                child: state.avatarUrl != null
                                    ? Image.network(
                                        state.avatarUrl!,
                                        width: 68,
                                        height: 68,
                                        fit: BoxFit.cover,
                                        errorBuilder: (_, _, _) => Image.asset(
                                          'assets/home/6.jpg',
                                          width: 68,
                                          height: 68,
                                          fit: BoxFit.cover,
                                        ),
                                      )
                                    : Image.asset(
                                        'assets/home/6.jpg',
                                        width: 68,
                                        height: 68,
                                        fit: BoxFit.cover,
                                      ),
                              ),
                            ),
                            const SizedBox(width: 14),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    state.displayName,
                                    style: TextStyle(
                                      color: palette.text,
                                      fontSize: 18,
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                  if (state.displayEmail.isNotEmpty)
                                    Text(
                                      state.displayEmail,
                                      style: TextStyle(
                                        color: palette.muted,
                                        fontSize: 13,
                                      ),
                                    ),
                                  const SizedBox(height: 6),
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                        horizontal: 10, vertical: 4),
                                    decoration: BoxDecoration(
                                      color: _glowColor,
                                      borderRadius: BorderRadius.circular(20),
                                    ),
                                    child: const Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Icon(Icons.star_rounded,
                                            size: 13, color: Colors.white),
                                        SizedBox(width: 4),
                                        Text(
                                          'Pro Member',
                                          style: TextStyle(
                                            color: Colors.white,
                                            fontSize: 11,
                                            fontWeight: FontWeight.w700,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 16),
                        Row(
                          children: [
                            _statBox('Orders', '${state.bookings.length}', palette),
                            const SizedBox(width: 10),
                            _statBox('Active', '${state.activeBookingsCount}', palette),
                            const SizedBox(width: 10),
                            _statBox('Saved', '${state.favorites.length}', palette),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 20),

                  Text(
                    'Account',
                    style: TextStyle(
                      color: palette.text,
                      fontSize: 15,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Container(
                    decoration: BoxDecoration(
                      color: palette.surface,
                      borderRadius: BorderRadius.circular(18),
                      border: Border.all(color: palette.border),
                    ),
                    child: Column(
                      children: [
                        _row(Icons.list_alt_rounded, 'My Orders', palette,
                            () => state.navigateToTab(3)),
                        _divider(palette),
                        _row(
                          Icons.favorite_outline,
                          'Favorites',
                          palette,
                          () => Navigator.of(context).push(
                            MaterialPageRoute(
                              builder: (_) => const FavoritesScreen(),
                            ),
                          ),
                        ),
                        _divider(palette),
                        _row(
                          Icons.color_lens_outlined,
                          'Border / Shadow Color',
                          palette,
                          () => setState(
                              () => _showGlowPalette = !_showGlowPalette),
                        ),
                        if (_showGlowPalette)
                          Padding(
                            padding: const EdgeInsets.fromLTRB(16, 0, 16, 14),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: _glowColors
                                  .map(
                                    (c) => GestureDetector(
                                      onTap: () => setState(() => _glowColor = c),
                                      child: Container(
                                        width: 34,
                                        height: 34,
                                        decoration: BoxDecoration(
                                          color: c,
                                          shape: BoxShape.circle,
                                          border: Border.all(
                                            color: c == _glowColor
                                                ? Colors.white
                                                : Colors.transparent,
                                            width: 2.5,
                                          ),
                                        ),
                                      ),
                                    ),
                                  )
                                  .toList(),
                            ),
                          ),
                        _divider(palette),
                        _row(
                          Icons.storefront_outlined,
                          'Switch to Shop Portal',
                          palette,
                          () => Navigator.of(context).push(
                            MaterialPageRoute(
                              builder: (_) => const ShopLoginScreen(),
                            ),
                          ),
                        ),
                        _divider(palette),
                        _row(
                          Icons.logout_rounded,
                          'Sign Out',
                          palette,
                          () async {
                            await state.signOut();
                            if (!context.mounted) return;
                            Navigator.of(context).pushAndRemoveUntil(
                              MaterialPageRoute(
                                  builder: (_) => const LoginScreen()),
                              (_) => false,
                            );
                          },
                          textColor: WheelixColors.ctaRed,
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _statBox(String label, String value, WheelixPalette palette) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 12),
        decoration: BoxDecoration(
          color: palette.surfaceAlt,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: palette.border),
        ),
        child: Column(
          children: [
            Text(
              label,
              style: TextStyle(color: palette.muted, fontSize: 12),
            ),
            const SizedBox(height: 2),
            Text(
              value,
              style: TextStyle(
                color: palette.text,
                fontSize: 18,
                fontWeight: FontWeight.w800,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _row(
    IconData icon,
    String label,
    WheelixPalette palette,
    VoidCallback onTap, {
    Color? textColor,
  }) {
    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 15),
        child: Row(
          children: [
            Icon(icon, size: 21, color: textColor ?? palette.accent),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                label,
                style: TextStyle(
                  color: textColor ?? palette.text,
                  fontSize: 14,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
            Icon(Icons.chevron_right_rounded, color: palette.muted),
          ],
        ),
      ),
    );
  }

  Widget _divider(WheelixPalette palette) =>
      Divider(height: 1, color: palette.border, indent: 16, endIndent: 16);
}
